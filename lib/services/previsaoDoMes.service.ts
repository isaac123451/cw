import type { PrismaClient } from "@prisma/client";

import {
  aplicarSituacoes,
  assuntosEmAlta,
  comoSeSaiu,
  conferirLeitura,
  contaDoMes,
  ehTipoDeSituacao,
  ESQUEMA_DA_LEITURA,
  limitarEfeito,
  ROTULO_DO_TIPO,
  type AssuntoEmAlta,
  type ContaDoMes,
  type EstadoDaSituacao,
  type OrigemDaSituacao,
  type PrevisaoComSituacoes,
  type SituacaoView,
} from "@/lib/models/previsaoDoMes";
import { diasNoMes, mesDe, somarMeses } from "@/lib/models/previsaoDeReclamacoes";
import { pedirEstruturado, temIA } from "@/lib/services/ia.service";
import { diaNaOperacao, hojeNaOperacao } from "@/lib/services/reputation.service";

/**
 * A previsão do mês com as situações (15/12/2026) — ver `lib/models/previsaoDoMes.ts`.
 *
 * A leitura da IA roda uma vez por dia (a rotina das 3h, ou a primeira
 * pessoa que abrir a Análise) e quando alguém pede "Ler de novo" ou
 * registra uma situação. Ler a tela não chama a IA.
 */

export interface PrevisaoDoMesView {
  conta: ContaDoMes;
  previsao: PrevisaoComSituacoes;
  situacoes: SituacaoView[];
  assuntos: AssuntoEmAlta[];
  resumo: string;
  fonte?: "ia" | "regra";
  lidaEm?: string;
  /** Ainda não houve leitura hoje: a tela pede uma, sem travar. */
  precisaLer: boolean;
  /** O número digitado no Plano para o mês, se houver — vence lá. */
  manual?: number | null;
  /** Como a previsão se saiu no mês passado, quando houve leituras. */
  mesPassado?: { mes: string; leituras: number; real: number; erroDaConta: number; erroComSituacoes: number } | null;
  /** O que a IA disse quando não conseguiu ler. */
  aviso?: string;
  /** ID do Reclame Aqui → id do caso aqui, para os IDs das situações abrirem a ficha. */
  fichas: Record<string, string>;
}

type Reclamacao = { id: string; idRa: string | null; dia: string; categoria: string; titulo: string; descricao: string; causa: string | null };

async function reclamacoesDoRa(prisma: PrismaClient): Promise<Reclamacao[]> {
  const linhas = await prisma.case.findMany({
    where: { channel: "RECLAME_AQUI" },
    select: { id: true, idRa: true, publishedAt: true, title: true, description: true, causaRaiz: true, category: { select: { name: true } } },
  });
  return linhas.map((c) => ({
    id: c.id,
    idRa: c.idRa,
    dia: diaNaOperacao(c.publishedAt),
    categoria: c.category?.name ?? "Sem categoria",
    titulo: c.title,
    descricao: c.description ?? "",
    causa: c.causaRaiz,
  }));
}

function paraView(s: {
  id: string; titulo: string; detalhe: string; tipo: string; efeito: number; inicio: string | null; origem: string; estado: string; casos: string[]; criadoPor: string | null;
}): SituacaoView {
  return {
    id: s.id,
    titulo: s.titulo,
    detalhe: s.detalhe,
    tipo: ehTipoDeSituacao(s.tipo) ? s.tipo : "pontual",
    efeito: s.efeito,
    inicio: s.inicio ?? undefined,
    origem: (["pessoa", "ia", "regra"].includes(s.origem) ? s.origem : "ia") as OrigemDaSituacao,
    estado: (["ativa", "confirmada", "descartada"].includes(s.estado) ? s.estado : "ativa") as EstadoDaSituacao,
    casos: s.casos,
    criadoPor: s.criadoPor ?? undefined,
  };
}

/** A previsão como está gravada — sem chamar a IA. */
export async function previsaoDoMes(prisma: PrismaClient, hoje = hojeNaOperacao()): Promise<PrevisaoDoMesView> {
  const mes = mesDe(hoje);
  const passado = somarMeses(mes, -1);
  const [reclamacoes, linhas, leituraDeHoje, ultima, meta, leiturasDoPassado] = await Promise.all([
    reclamacoesDoRa(prisma),
    prisma.situacaoDaPrevisao.findMany({ where: { mes }, orderBy: { criadoEm: "asc" } }),
    prisma.leituraDaPrevisao.findUnique({ where: { dia: hoje } }),
    prisma.leituraDaPrevisao.findFirst({ where: { mes }, orderBy: { dia: "desc" } }),
    prisma.metaDoReclameAqui.findUnique({ where: { mes }, select: { recebidasPrevistas: true } }),
    prisma.leituraDaPrevisao.findMany({ where: { mes: passado }, orderBy: { dia: "asc" } }),
  ]);
  const conta = contaDoMes(reclamacoes.map((r) => r.dia), hoje);
  const situacoes = linhas.map(paraView);
  const realDoPassado = reclamacoes.filter((r) => mesDe(r.dia) === passado).length;
  const saiu = comoSeSaiu(leiturasDoPassado, realDoPassado);
  const citados = new Set(situacoes.flatMap((s) => s.casos));
  const fichas = Object.fromEntries(reclamacoes.filter((r) => r.idRa && citados.has(r.idRa)).map((r) => [r.idRa!, r.id]));
  return {
    conta,
    previsao: aplicarSituacoes(conta, situacoes),
    situacoes,
    assuntos: assuntosEmAlta(reclamacoes.map((r) => ({ dia: r.dia, categoria: r.categoria, idRa: r.idRa })), hoje),
    resumo: ultima?.resumo ?? "",
    fonte: ultima ? (ultima.fonte === "ia" ? "ia" : "regra") : undefined,
    lidaEm: ultima?.lidaEm.toISOString(),
    precisaLer: !leituraDeHoje,
    manual: meta?.recebidasPrevistas ?? null,
    mesPassado: saiu ? { mes: passado, ...saiu } : null,
    fichas,
  };
}

/* ============================================================
   A LEITURA
============================================================ */

const SISTEMA = `Você lê o mês do Reclame Aqui da Cardápio Web (sistema de cardápio digital e pedidos para restaurantes; quem reclama são os donos dos estabelecimentos) e diz que SITUAÇÕES estão mexendo no número de reclamações.

Uma situação é uma CAUSA COMUM, não uma reclamação isolada: um reajuste de preço, uma instabilidade, uma mudança no produto, uma falha de integração, um feriado. Reclamações soltas, de assuntos diferentes, são o volume normal — não são situação.

Assunto crônico, que aparece todo mês (por exemplo, suporte demorado), já está dentro da conta: só vira situação se, neste mês, estiver claramente acima do normal dele (use a régua por categoria) ou se tiver uma causa nova e datada.

Para cada situação, distinga o tipo:
- "continua": a causa ainda está acontecendo e vai gerar mais reclamações até o fim do mês (efeito positivo);
- "pontual": aconteceu e já passou; as reclamações dela já chegaram (efeito 0);
- "resolvida": vinha gerando reclamação e foi resolvida; o resto do mês tende a vir abaixo (efeito negativo ou 0);
- "sazonal": época do ano (feriado, fim de ano) que muda o volume normal.

Regras do efeito (reclamações a mais ou a menos no RESTO do mês, além do que a conta já espera):
- Seja conservador. Medido nos últimos 18 meses: o ritmo do começo do mês, sozinho, NÃO prevê o resto. Só ponha efeito com causa clara e evidência (2 ou mais reclamações da mesma causa, ou detratores do NPS e avisos internos falando da mesma coisa).
- Com 15 a 25 reclamações por mês, um efeito de 1 a 4 já é grande. Nunca passe de 2 vezes o resto previsto.
- Situação registrada por uma pessoa vale como fato: use o que ela diz e não a repita como nova.
- Não sugira de novo o que a pessoa descartou.
- Detrator do NPS que reclama de algo é sinal de que aquilo pode chegar ao Reclame Aqui.

Cite nos "casos" só os IDs do Reclame Aqui da lista. Escreva em português simples, sem jargão. Se não houver situação, devolva a lista vazia e diga no resumo que o mês está no ritmo normal.`;

const PALAVRAS_DE_AVISO = /(instabil|fora do ar|lentid|caiu|queda|incidente|bug|erro geral|reajuste|aumento|pre[cç]o|cobran|atualiza[cç][aã]o|vers[aã]o nova|mudan[cç]a|integra[cç][aã]o|ifood|impress|whatsapp|pix|campanha|feriado)/i;

function corte(t: string, n: number) {
  const limpo = t.replace(/\s+/g, " ").trim();
  return limpo.length > n ? `${limpo.slice(0, n)}…` : limpo;
}

/**
 * Lê o mês: a conta, as reclamações, o NPS e os avisos do Slack, e as
 * situações registradas — e grava as situações da IA e a leitura do dia.
 * Sem IA no ar, grava a leitura só pelos números (fonte "regra").
 */
export async function lerSituacoesDoMes(prisma: PrismaClient, hoje = hojeNaOperacao(), opcoes: { gravar?: boolean } = {}): Promise<PrevisaoDoMesView> {
  const mes = mesDe(hoje);
  const inicioDoMes = new Date(`${mes}-01T03:00:00Z`);
  const tresMesesAntes = new Date(`${somarMeses(mes, -3)}-01T03:00:00Z`);

  const [reclamacoes, gravadas, detratores, slack] = await Promise.all([
    reclamacoesDoRa(prisma),
    prisma.situacaoDaPrevisao.findMany({ where: { mes } }),
    prisma.npsResponse.findMany({ where: { score: { lte: 6 }, respondedAt: { gte: tresMesesAntes } }, select: { score: true, comment: true, respondedAt: true } }),
    prisma.mensagemDoSlack.findMany({ where: { quando: { gte: inicioDoMes } }, select: { texto: true, quando: true }, orderBy: { quando: "desc" }, take: 400 }),
  ]);

  const conta = contaDoMes(reclamacoes.map((r) => r.dia), hoje);
  const doMes = reclamacoes.filter((r) => mesDe(r.dia) === mes && r.dia <= hoje).sort((a, b) => a.dia.localeCompare(b.dia));
  const idsDoMes = new Set(doMes.map((r) => r.idRa).filter((x): x is string => Boolean(x)));
  const assuntos = assuntosEmAlta(reclamacoes.map((r) => ({ dia: r.dia, categoria: r.categoria, idRa: r.idRa })), hoje);

  const daPessoa = gravadas.filter((s) => s.origem === "pessoa" && s.estado !== "descartada");
  const descartadas = gravadas.filter((s) => s.estado === "descartada");
  const confirmadasDaIa = gravadas.filter((s) => s.origem !== "pessoa" && s.estado === "confirmada");

  let resumo = "";
  let fonte: "ia" | "regra" = "regra";
  let modelo: string | undefined;
  let aviso: string | undefined;
  let novas: { titulo: string; detalhe: string; tipo: string; efeito: number; inicio?: string; casos: string[]; origem: string }[] = [];

  if (temIA()) {
    const detratoresDoMes = detratores.filter((d) => d.respondedAt >= inicioDoMes);
    const porMesNps = [1, 2, 3].map((i) => {
      const m = somarMeses(mes, -i);
      return { mes: m, n: detratores.filter((d) => mesDe(diaNaOperacao(d.respondedAt)) === m).length };
    });
    const diasPassados = Number(hoje.slice(8, 10));
    const ritmo = conta.ateHoje > conta.esperadoAteHoje + 2 ? "acima do ritmo normal" : conta.ateHoje < conta.esperadoAteHoje - 2 ? "abaixo do ritmo normal" : "no ritmo normal";
    const seisAntes = somarMeses(mes, -6);
    const contagem = new Map<string, { mes: number; antes: number }>();
    for (const r of reclamacoes) {
      const m = mesDe(r.dia);
      const x = contagem.get(r.categoria) ?? { mes: 0, antes: 0 };
      if (m === mes && r.dia <= hoje) x.mes += 1;
      else if (m >= seisAntes && m < mes) x.antes += 1;
      contagem.set(r.categoria, x);
    }
    const regua = [...contagem.entries()].filter(([, x]) => x.mes > 0).sort((a, b) => b[1].mes - a[1].mes).map(([c, x]) => `${c} ${x.mes} · ${(x.antes / 6).toFixed(1).replace(".", ",")}`).join("; ") || "nenhuma";
    const avisos = slack.filter((m) => PALAVRAS_DE_AVISO.test(m.texto)).slice(0, 25);

    const prompt = [
      `Hoje: ${hoje} (dia ${diasPassados} de ${diasNoMes(mes)}).`,
      `CONTA (só pelos números): chegaram ${conta.ateHoje} até hoje; no ritmo normal já deveriam ter chegado cerca de ${conta.esperadoAteHoje} — o mês está ${ritmo}. A previsão do mês é ${conta.conta} (entre ${conta.min} e ${conta.max}); faltam ${conta.restoPrevisto} no resto do mês. Média dos últimos 6 meses: ${conta.mediaRecente} por mês. Use estes números como estão; não refaça a conta.`,
      "",
      `RECLAMAÇÕES DO MÊS (${doMes.length}):`,
      ...doMes.map((r) => `- ID ${r.idRa ?? "sem ID"} · ${r.dia} · ${r.categoria}${r.causa ? ` · causa: ${r.causa}` : ""} · "${corte(r.titulo, 90)}" — ${corte(r.descricao, 260)}`),
      "",
      `RÉGUA POR CATEGORIA (no mês até hoje · média por mês nos 6 meses anteriores): ${regua}`,
      assuntos.length ? `ASSUNTOS ACIMA DO NORMAL: ${assuntos.map((a) => `${a.categoria} (${a.noMes} no mês; média ${a.mediaMensal}/mês)`).join("; ")}` : "ASSUNTOS ACIMA DO NORMAL: nenhum.",
      "",
      `DETRATORES DO NPS NO MÊS: ${detratoresDoMes.length} (meses anteriores: ${porMesNps.map((p) => `${p.mes}: ${p.n}`).join(", ")}). Comentários:`,
      ...detratoresDoMes.filter((d) => d.comment.trim()).slice(0, 30).map((d) => `- nota ${d.score} · ${diaNaOperacao(d.respondedAt)}: ${corte(d.comment, 200)}`),
      "",
      avisos.length ? "AVISOS INTERNOS DO MÊS (Slack, só os que falam de incidente, preço ou mudança):" : "AVISOS INTERNOS DO MÊS: nenhum.",
      ...avisos.map((m) => `- ${diaNaOperacao(m.quando)}: ${corte(m.texto, 200)}`),
      "",
      daPessoa.length ? "SITUAÇÕES REGISTRADAS PELA EQUIPE (fatos):" : "SITUAÇÕES REGISTRADAS PELA EQUIPE: nenhuma.",
      ...daPessoa.map((s) => `- ${s.titulo} (${ROTULO_DO_TIPO[ehTipoDeSituacao(s.tipo) ? s.tipo : "pontual"]}, efeito ${s.efeito}${s.inicio ? `, desde ${s.inicio}` : ""}): ${s.detalhe}`),
      ...confirmadasDaIa.map((s) => `- ${s.titulo} (confirmada pela equipe, efeito ${s.efeito}): ${s.detalhe}`),
      descartadas.length ? `DESCARTADAS PELA EQUIPE (não sugerir de novo): ${descartadas.map((s) => s.titulo).join("; ")}` : "",
    ].join("\n");

    const resposta = await pedirEstruturado({ sistema: SISTEMA, prompt, esquema: ESQUEMA_DA_LEITURA as unknown as Record<string, unknown> });
    if (resposta.dados) {
      const lida = conferirLeitura(resposta.dados, conta, idsDoMes);
      const jaTem = new Set([...daPessoa, ...confirmadasDaIa, ...descartadas].map((s) => s.titulo.toLowerCase()));
      novas = lida.situacoes.filter((s) => !jaTem.has(s.titulo.toLowerCase())).map((s) => ({ ...s, origem: "ia" }));
      resumo = lida.resumo;
      fonte = "ia";
      modelo = resposta.modelo;
    } else {
      aviso = resposta.erro ?? "A IA não respondeu.";
    }
  }

  if (fonte === "regra") {
    /* Sem IA: os assuntos acima do normal viram situação para olhar, sem mexer no número. */
    novas = assuntos
      .filter((a) => !gravadas.some((s) => s.titulo.toLowerCase() === `${a.categoria} acima do normal`.toLowerCase() && s.estado === "descartada"))
      .map((a) => ({
        titulo: `${a.categoria} acima do normal`,
        detalhe: `${a.noMes} no mês, contra ${a.mediaMensal} por mês nos últimos 6. Sem a IA, não dá para dizer se a causa continua — o número não muda.`,
        tipo: "pontual",
        efeito: 0,
        casos: a.casos,
        origem: "regra",
      }));
    resumo = conta.ateHoje <= Math.round((conta.conta * conta.diasPassados) / conta.dias) + 2 ? "O mês está no ritmo normal pelos números." : "O mês começou acima do esperado; pelos números, isso sozinho não muda o resto do mês.";
  }

  if (opcoes.gravar === false) {
    /* Prévia (o check): a leitura sem tocar no banco. */
    const view = await previsaoDoMes(prisma, hoje);
    const mantidas = view.situacoes.filter((s) => !(s.origem !== "pessoa" && s.estado === "ativa"));
    const situacoes = [...mantidas, ...novas.map((s, i) => ({ id: `previa-${i}`, titulo: s.titulo, detalhe: s.detalhe, tipo: s.tipo as SituacaoView["tipo"], efeito: limitarEfeito(s.efeito, conta), inicio: s.inicio, origem: s.origem as SituacaoView["origem"], estado: "ativa" as const, casos: s.casos }))];
    return { ...view, situacoes, previsao: aplicarSituacoes(conta, situacoes), resumo, fonte, aviso };
  }

  await prisma.$transaction([
    /* As da IA e da regra que ninguém tocou são trocadas pela leitura nova. */
    prisma.situacaoDaPrevisao.deleteMany({ where: { mes, origem: { in: ["ia", "regra"] }, estado: "ativa" } }),
    prisma.situacaoDaPrevisao.createMany({
      data: novas.map((s) => ({ mes, titulo: s.titulo, detalhe: s.detalhe, tipo: s.tipo, efeito: limitarEfeito(s.efeito, conta), inicio: s.inicio ?? null, origem: s.origem, casos: s.casos })),
    }),
  ]);

  const linhas = await prisma.situacaoDaPrevisao.findMany({ where: { mes }, orderBy: { criadoEm: "asc" } });
  const previsao = aplicarSituacoes(conta, linhas.map(paraView));
  await prisma.leituraDaPrevisao.upsert({
    where: { dia: hoje },
    create: { dia: hoje, mes, ateHoje: conta.ateHoje, conta: conta.conta, comSituacoes: previsao.total, resumo, fonte, modelo: modelo ?? null },
    update: { ateHoje: conta.ateHoje, conta: conta.conta, comSituacoes: previsao.total, resumo, fonte, modelo: modelo ?? null, lidaEm: new Date() },
  });

  const view = await previsaoDoMes(prisma, hoje);
  return { ...view, aviso };
}

/**
 * Depois de a pessoa mexer numa situação: a previsão do dia é regravada
 * com o número novo (sem chamar a IA), para o fim do mês medir o que a
 * tela mostrou.
 */
export async function regravarLeituraDoDia(prisma: PrismaClient, hoje = hojeNaOperacao()) {
  const view = await previsaoDoMes(prisma, hoje);
  /* Só atualiza a de hoje: sem leitura ainda, a IA lê quando a tela pedir. */
  await prisma.leituraDaPrevisao.updateMany({
    where: { dia: hoje },
    data: { ateHoje: view.conta.ateHoje, conta: view.conta.conta, comSituacoes: view.previsao.total },
  });
  return view;
}
