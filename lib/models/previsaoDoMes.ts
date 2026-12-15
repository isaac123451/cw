import { diasNoMes, mesDe, preverReclamacoes, somarMeses, type MesISO } from "@/lib/models/previsaoDeReclamacoes";

/**
 * A previsão do mês do Reclame Aqui, com as situações do mês (15/12/2026).
 *
 * O pedido: "cria pra mim uma previsão e adiciona na parte de análise no
 * reclame aqui … quero que este dado se atualize com base em situações do
 * mês e a IA consiga distinguir e entender isso."
 *
 * **O que os números sozinhos dizem — medido antes de escrever.** Contra os
 * 18 meses fechados até nov/2026, em 11 pontos de cada mês (dia 3 ao 28):
 *
 *   - "o que já chegou + o resto no ritmo da previsão" errou 3,1 por mês;
 *   - "o ritmo do próprio mês até hoje" errou 5,1 — e 13,6 no dia 3;
 *   - toda mistura entre os dois (encolhimento de k = 2 a 30 dias, ritmo
 *     dos últimos 7 dias) ficou entre os dois, nunca melhor que a primeira;
 *   - o mês começar acima do esperado quase não diz nada do resto
 *     (correlação 0,15), e o mesmo assunto repetido na semana também não
 *     (0,07); dezembro e janeiro não têm padrão de estação (dez/24 subiu,
 *     dez/25 caiu).
 *
 * Com 15 a 25 reclamações por mês, o ritmo do mês é ruído. Por isso a
 * conta continua a de sempre (`preverReclamacoes`), e o que move a
 * previsão é o **porquê**: uma situação com causa — um reajuste, uma
 * instabilidade que ainda não acabou, uma mudança que já foi resolvida.
 * Cada situação tem um tipo e um efeito em reclamações no resto do mês,
 * e cada uma pode ser vista, corrigida ou descartada na tela. A leitura de
 * cada dia fica guardada, para o fim do mês mostrar se as situações
 * ajudaram ou atrapalharam a previsão.
 */

export type TipoDeSituacao = "continua" | "pontual" | "resolvida" | "sazonal";

export const TIPOS_DE_SITUACAO: { tipo: TipoDeSituacao; rotulo: string; explicacao: string }[] = [
  { tipo: "continua", rotulo: "Ainda acontecendo", explicacao: "A causa segue ativa: deve trazer mais reclamações até o fim do mês." },
  { tipo: "pontual", rotulo: "Pontual", explicacao: "Já passou: as reclamações dela já chegaram, o resto do mês segue normal." },
  { tipo: "resolvida", rotulo: "Resolvida", explicacao: "Uma causa que vinha gerando reclamação acabou: o resto do mês tende a vir abaixo." },
  { tipo: "sazonal", rotulo: "Época do ano", explicacao: "Feriado, fim de ano, data de movimento: muda o volume normal do período." },
];

export const ROTULO_DO_TIPO: Record<TipoDeSituacao, string> = Object.fromEntries(TIPOS_DE_SITUACAO.map((t) => [t.tipo, t.rotulo])) as Record<TipoDeSituacao, string>;

export function ehTipoDeSituacao(x: unknown): x is TipoDeSituacao {
  return typeof x === "string" && TIPOS_DE_SITUACAO.some((t) => t.tipo === x);
}

export type OrigemDaSituacao = "pessoa" | "ia" | "regra";
export type EstadoDaSituacao = "ativa" | "confirmada" | "descartada";

export interface SituacaoView {
  id: string;
  titulo: string;
  detalhe: string;
  tipo: TipoDeSituacao;
  /** Reclamações a mais (positivo) ou a menos (negativo) no resto do mês. */
  efeito: number;
  inicio?: string;
  origem: OrigemDaSituacao;
  estado: EstadoDaSituacao;
  /** IDs do Reclame Aqui que a sustentam. */
  casos: string[];
  criadoPor?: string;
}

export interface ContaDoMes {
  mes: MesISO;
  hoje: string;
  dias: number;
  diasPassados: number;
  ateHoje: number;
  /** A previsão só pelos números (a mesma do Plano, sem o número digitado). */
  conta: number;
  min: number;
  max: number;
  /** O que a conta espera para os dias que faltam. */
  restoPrevisto: number;
  /** Média dos últimos 6 meses fechados, para dar escala. */
  mediaRecente: number;
  /** Quantas já deveriam ter chegado até hoje, no ritmo normal da conta. */
  esperadoAteHoje: number;
}

/**
 * A conta do mês corrente pelas datas das reclamações (dia de parede, AAAA-MM-DD).
 * É exatamente a do Plano (`preverReclamacoes`), sem o número digitado.
 */
export function contaDoMes(diasDasReclamacoes: string[], hoje: string): ContaDoMes {
  const p = preverReclamacoes(diasDasReclamacoes.map((createdAt) => ({ createdAt }) as never), hoje, 1);
  const atual = p.proximos[0];
  const ultimos6 = p.historico.slice(-6);
  const mediaRecente = ultimos6.length ? Math.round((ultimos6.reduce((s, h) => s + h.recebidas, 0) / ultimos6.length) * 10) / 10 : 0;
  return {
    mes: p.atual.mes,
    hoje,
    dias: p.atual.dias,
    diasPassados: p.atual.diasPassados,
    ateHoje: p.atual.ateHoje,
    conta: p.atual.previsto,
    min: atual.min,
    max: atual.max,
    restoPrevisto: Math.max(0, p.atual.previsto - p.atual.ateHoje),
    mediaRecente,
    /* O ritmo normal do mês é a previsão de partida (sem o que já chegou), espalhada pelos dias. */
    esperadoAteHoje: Math.round((p.atual.base * p.atual.diasPassados) / p.atual.dias),
  };
}

/**
 * O limite do efeito de uma situação: no máximo o dobro do resto previsto
 * para cima (um incidente grande), e nunca tirar mais do que o resto para
 * baixo — o que já chegou não desaparece.
 */
export function limitarEfeito(efeito: number, conta: Pick<ContaDoMes, "restoPrevisto" | "mediaRecente">): number {
  const teto = Math.max(2, Math.round(conta.restoPrevisto * 2), Math.round(conta.mediaRecente));
  const e = Math.round(Number.isFinite(efeito) ? efeito : 0);
  return Math.max(-conta.restoPrevisto, Math.min(teto, e));
}

/** Só as situações que valem: as descartadas ficam fora da conta. */
export function situacoesQueContam(situacoes: SituacaoView[]) {
  return situacoes.filter((s) => s.estado !== "descartada");
}

export interface PrevisaoComSituacoes {
  /** A conta mais o efeito das situações, nunca abaixo do que já chegou. */
  total: number;
  min: number;
  max: number;
  efeito: number;
}

export function aplicarSituacoes(conta: ContaDoMes, situacoes: SituacaoView[]): PrevisaoComSituacoes {
  const efeito = situacoesQueContam(situacoes).reduce((s, x) => s + limitarEfeito(x.efeito, conta), 0);
  /* A soma também tem limite: muitas situações pequenas não zeram o resto do mês. */
  const efeitoTotal = Math.max(-conta.restoPrevisto, efeito);
  const total = Math.max(conta.ateHoje, conta.conta + efeitoTotal);
  return {
    total,
    min: Math.max(conta.ateHoje, conta.min + efeitoTotal),
    max: Math.max(conta.ateHoje, conta.max + efeitoTotal),
    efeito: total - conta.conta,
  };
}

/* ============================================================
   SEM IA: os assuntos acima do normal
============================================================ */

export interface AssuntoEmAlta {
  categoria: string;
  noMes: number;
  /** Média por mês nos 6 meses fechados antes deste. */
  mediaMensal: number;
  casos: string[];
}

/**
 * As categorias que já passaram do normal no mês — o que a leitura sem IA
 * mostra, e o que a IA recebe como ponto de partida. Não mexe no número
 * (o teste mostrou que o assunto repetido sozinho não prevê o resto do
 * mês): é sinal para a pessoa olhar.
 */
export function assuntosEmAlta(
  reclamacoes: { dia: string; categoria: string; idRa?: string | null }[],
  hoje: string
): AssuntoEmAlta[] {
  const mes = mesDe(hoje);
  const desde = somarMeses(mes, -6);
  const doMes = new Map<string, { n: number; casos: string[] }>();
  const antes = new Map<string, number>();
  for (const r of reclamacoes) {
    const m = mesDe(r.dia);
    if (m === mes && r.dia <= hoje) {
      const x = doMes.get(r.categoria) ?? { n: 0, casos: [] };
      x.n += 1;
      if (r.idRa) x.casos.push(r.idRa);
      doMes.set(r.categoria, x);
    } else if (m >= desde && m < mes) {
      antes.set(r.categoria, (antes.get(r.categoria) ?? 0) + 1);
    }
  }
  const fracao = Number(hoje.slice(8, 10)) / diasNoMes(mes);
  return [...doMes.entries()]
    .map(([categoria, x]) => ({ categoria, noMes: x.n, mediaMensal: Math.round(((antes.get(categoria) ?? 0) / 6) * 10) / 10, casos: x.casos }))
    .filter((a) => a.noMes >= 3 && a.noMes >= 2 * Math.max(0.5, a.mediaMensal * fracao))
    .sort((a, b) => b.noMes - a.noMes);
}

/* ============================================================
   O QUE A IA DEVOLVE
============================================================ */

export const ESQUEMA_DA_LEITURA = {
  type: "object",
  properties: {
    resumo: { type: "string", description: "Uma ou duas frases, em português simples, sobre o mês: o que está puxando as reclamações e o que esperar até o fim." },
    situacoes: {
      type: "array",
      items: {
        type: "object",
        properties: {
          titulo: { type: "string", description: "Curto, até 60 caracteres. Ex.: 'Reajuste de preço sem aviso'." },
          detalhe: { type: "string", description: "Por que é uma situação e por que este tipo e este efeito. Até 240 caracteres." },
          tipo: { type: "string", enum: ["continua", "pontual", "resolvida", "sazonal"] },
          efeito: { type: "integer", description: "Reclamações a mais (positivo) ou a menos (negativo) no RESTO do mês, além do que a conta já espera. 0 quando não muda nada." },
          inicio: { type: "string", description: "Dia em que começou, AAAA-MM-DD, se der para saber. Vazio se não." },
          casos: { type: "array", items: { type: "string" }, description: "Os IDs do Reclame Aqui que sustentam a situação." },
          nps: { type: "integer", description: "Quantos comentários de detratores do NPS do mês falam da mesma causa. 0 se nenhum." },
        },
        required: ["titulo", "detalhe", "tipo", "efeito", "casos"],
      },
    },
  },
  required: ["resumo", "situacoes"],
} as const;

export interface SituacaoLida {
  titulo: string;
  detalhe: string;
  tipo: TipoDeSituacao;
  efeito: number;
  inicio?: string;
  casos: string[];
}

/**
 * O que a IA devolveu, conferido: tipo da lista, efeito dentro do limite,
 * só IDs que existem no mês e situação pontual sem efeito para cima (o que
 * já passou não traz reclamação nova — é a distinção que o pedido quer).
 */
export function conferirLeitura(
  dados: Record<string, unknown> | undefined,
  conta: ContaDoMes,
  idsDoMes: Set<string>
): { resumo: string; situacoes: SituacaoLida[] } {
  const resumo = typeof dados?.resumo === "string" ? dados.resumo.trim().slice(0, 400) : "";
  const brutas = Array.isArray(dados?.situacoes) ? (dados!.situacoes as Record<string, unknown>[]) : [];
  const situacoes: SituacaoLida[] = [];
  for (const b of brutas.slice(0, 6)) {
    const titulo = typeof b.titulo === "string" ? b.titulo.trim().slice(0, 80) : "";
    if (!titulo || !ehTipoDeSituacao(b.tipo)) continue;
    const casos = Array.isArray(b.casos) ? [...new Set(b.casos.map((x) => String(x).replace(/\D/g, "")).filter((x) => idsDoMes.has(x)))] : [];
    let efeito = limitarEfeito(Number(b.efeito), conta);
    if (b.tipo === "pontual") efeito = Math.min(0, efeito);
    if (b.tipo === "resolvida") efeito = Math.min(0, efeito);
    if (b.tipo === "continua") efeito = Math.max(0, efeito);
    /*
      Efeito para cima só com evidência: 2 reclamações da mesma causa, ou 2
      detratores do NPS falando dela. Com menos, a situação fica na tela para
      a pessoa olhar, mas não mexe no número — o teste dos 18 meses mostrou
      que um caso solto não prevê o resto do mês.
    */
    const nps = Math.max(0, Math.round(Number(b.nps) || 0));
    if (efeito > 0 && casos.length < 2 && nps < 2) efeito = 0;
    const inicio = typeof b.inicio === "string" && /^\d{4}-\d{2}-\d{2}$/.test(b.inicio) ? b.inicio : undefined;
    situacoes.push({ titulo, detalhe: typeof b.detalhe === "string" ? b.detalhe.trim().slice(0, 300) : "", tipo: b.tipo, efeito, inicio, casos });
  }
  return { resumo, situacoes };
}

/* ============================================================
   COMO A PREVISÃO SE SAIU
============================================================ */

export interface LeituraDoDia {
  dia: string;
  ateHoje: number;
  conta: number;
  comSituacoes: number;
}

/**
 * No mês fechado, o erro médio das leituras de cada dia: só a conta contra
 * a conta com as situações. É o que diz se as situações valem a pena.
 */
export function comoSeSaiu(leituras: LeituraDoDia[], real: number) {
  if (leituras.length === 0) return null;
  const media = (xs: number[]) => Math.round((xs.reduce((s, x) => s + x, 0) / xs.length) * 10) / 10;
  return {
    leituras: leituras.length,
    real,
    erroDaConta: media(leituras.map((l) => Math.abs(l.conta - real))),
    erroComSituacoes: media(leituras.map((l) => Math.abs(l.comSituacoes - real))),
  };
}
