/**
 * O topo do Meu dia diz a verdade, e bate com as outras telas?
 *
 *   npm run check:meu-dia
 *
 * **O pedido.** "A parte do meu dia acho que tem margem para melhorar."
 * O topo ganhou três blocos — o que pede ação agora, o que move a nota e
 * as conquistas de hoje. Este check prova duas coisas sem servidor:
 *
 * 1. **as conquistas** só aparecem com fato do dia de Brasília;
 * 2. **a fiação**: o aviso de avaliação e a projeção usam a mesma fila
 *    (a tela Pedir avaliação mostra 46, o Meu dia não pode dizer 37), e a
 *    nota sai de `scoreFrom`/`simulate`, sem conta própria.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import type { Case } from "../lib/models/case";
import type { NpsResponseView } from "../lib/models/nps";

import { getRange } from "../lib/services/reputation.service";
import { textoDoFimDoDia } from "../lib/models/fimDoDia";
import { cotaSugerida, cotasOferecidas, planoDeRecuperacao, ritmoDeHoje } from "../lib/models/recuperacao";
import { ateDoAdiamento, marcaValeHoje, opcoesDeAdiar, voltaDoAdiado } from "../lib/models/meuDia";
import { conquistasDaSemana, conquistasDoDia, inicioDaSemana, oQueMoveANota, placarDaSemana, textoDoResumoDaSemana } from "../lib/models/motivacaoDoDia";

const RAIZ = resolve(__dirname, "..");

let falhas = 0;

function conferir(titulo: string, obtido: unknown, esperado: unknown) {
  const ok = JSON.stringify(obtido) === JSON.stringify(esperado);
  if (!ok) falhas += 1;
  console.log(`  ${ok ? "ok   " : "FALHA"} ${titulo.padEnd(64)} ${JSON.stringify(obtido)?.slice(0, 44)}`);
  if (!ok) console.log(`        ${"esperado".padEnd(64)} ${JSON.stringify(esperado)?.slice(0, 44)}`);
}

const ler = (arquivo: string) => readFileSync(resolve(RAIZ, arquivo), "utf8");

/* 16/09/2026, 15h em Brasília. */
const AGORA = new Date("2026-09-16T18:00:00Z");

const caso = (c: Partial<Case>) => ({ source: "Reclame Aqui", protocol: "RA-1", ...c }) as Case;
const ciclo = (r: Partial<NpsResponseView>) => ({ id: "n1", score: 3, ...r }) as NpsResponseView;

console.log("\n  MEU DIA — o que move a nota e o que já deu certo\n");
console.log("— Conquistas —\n");

{
  const nada = conquistasDoDia({ casos: [], nps: [], prazosEstourados: 4, agora: AGORA });
  conferir("sem fato do dia, nenhuma conquista", nada, []);

  const semPrazo = conquistasDoDia({ casos: [], nps: [], prazosEstourados: 0, agora: AGORA });
  conferir("dia sem prazo estourado conta", semPrazo.map((c) => c.chave), ["sem-prazo-estourado"]);

  const avaliacoes = [
    caso({ evaluated: true, evaluatedAt: "2026-09-16T13:00:00Z", resolved: true, score: 8 }),
    caso({ evaluated: true, evaluatedAt: "2026-09-16T14:00:00Z", resolved: false, score: 3 }),
    /* 23h de ontem em Brasília = 02h de hoje em UTC: é de ontem. */
    caso({ evaluated: true, evaluatedAt: "2026-09-16T02:00:00Z", resolved: true, score: 10 }),
  ];
  const hoje = conquistasDoDia({ casos: avaliacoes, nps: [], prazosEstourados: 1, agora: AGORA });
  conferir(
    "avaliação positiva só a de hoje em Brasília, e não a ruim",
    hoje.filter((c) => c.chave === "avaliacao-positiva").map((c) => c.titulo),
    ["Avaliação positiva hoje"]
  );

  const detratores = [
    ciclo({ id: "a", score: 2, postContactAt: "2026-09-16T15:00:00Z", resolvedAfter: true }),
    ciclo({ id: "b", score: 5, postContactAt: "2026-09-16T15:00:00Z", moodAfter: 2 }),
    ciclo({ id: "c", score: 9, postContactAt: "2026-09-16T15:00:00Z", resolvedAfter: true }),
  ];
  const revertidos = conquistasDoDia({ casos: [], nps: detratores, prazosEstourados: 1, agora: AGORA });
  conferir(
    "detrator revertido: só nota ≤ 6 que voltou resolvida ou satisfeita",
    revertidos.map((c) => [c.chave, c.href]),
    [["detrator-revertido", "/nps/a"]]
  );
}

console.log("\n— O que move a nota —\n");

conferir("sem reclamação, nada a projetar", oQueMoveANota([], AGORA), []);

{
  /* Dez respondidas e avaliadas, duas sem resposta, e uma nota 0 com moderação pedida. */
  /* Dentro da janela que o portal publica (meses fechados), qualquer que seja o dia em que o check rode. */
  const hojeIso = getRange("6m", "vigente").end;
  const base = (i: number, extra: Partial<Case>) =>
    caso({ id: `c${i}`, protocol: `RA-${i}`, createdAt: hojeIso, status: "Resolvido", respondida: true, evaluated: true, score: 8, resolved: true, wouldDoBusiness: true, ...extra });
  const casos = [
    ...Array.from({ length: 10 }, (_, i) => base(i, {})),
    base(10, { respondida: false, evaluated: false, status: "Não respondida" }),
    base(11, { respondida: false, evaluated: false, status: "Não respondida" }),
    base(12, { score: 0, resolved: false, wouldDoBusiness: false, moderacaoPedidaEm: hojeIso, moderacaoResultado: "pendente" }),
  ];
  const acoes = oQueMoveANota(casos);
  const mod = acoes.find((a) => a.chave === "moderacao");
  conferir("a moderação pendente entra, e sobe a nota se o portal aceitar", Boolean(mod && mod.notaDepois > mod.notaAntes && mod.efeito === "se o portal aceitar"), true);
  conferir("no máximo três ações", acoes.length <= 3, true);
  const ganhos = acoes.map((a) => a.notaDepois - a.notaAntes);
  conferir("a que mais mexe na nota vem primeiro", ganhos.every((g, i) => i === 0 || g <= ganhos[i - 1]), true);
  const semPeso = oQueMoveANota(casos.map((c) => (c.id === "c12" ? { ...c, score: 8, resolved: true, wouldDoBusiness: true } : c)));
  conferir("moderação que não mexe na nota fica de fora", semPeso.some((a) => a.chave === "moderacao" && a.notaDepois === a.notaAntes), false);
}

console.log("\n— A fiação —\n");

{
  const modelo = ler("lib/models/motivacaoDoDia.ts");
  conferir("a nota sai de scoreFrom/simulate, sem conta própria", /scoreFrom\(simulate\(/.test(modelo), true);
  conferir(
    "a fila da projeção é a de todas as reclamações do RA",
    /filaDeAvaliacao\(casos\.filter\(\(c\) => c\.source === "Reclame Aqui"\), agora\)/.test(modelo),
    true
  );

  const abertura = ler("lib/models/aberturaDoAgente.ts");
  conferir(
    "o aviso de avaliação usa a mesma fila (não só as abertas)",
    /filaDeAvaliacao\(casos\.filter\(\(c\) => c\.source === "Reclame Aqui"\), agora\)/.test(abertura),
    true
  );
  conferir("sem notícia e crise levam o caso para a mini-janela", (abertura.match(/janela: \{\r?\n\s+frente/g) ?? []).length, 2);
  /* 1.91: cada aviso de lista traz quem está por trás do número. */
  /* 1.108: e quem espera resposta no WhatsApp. */
  conferir("prazo, sem notícia, avaliação, crise e WhatsApp trazem os itens", (abertura.match(/^ {6}itens: /gm) ?? []).length, 5);

  const pagina = ler("app/meu-dia/page.tsx");
  conferir("o Meu dia mostra o bloco no topo", /<AgoraNoMeuDia \/>/.test(pagina), true);

  const sino = ler("lib/services/notifications.service.ts");
  conferir("o sino conta o atraso das áreas pelo expediente configurado", sino.includes("lateMovements(movements, { expediente })"), true);
  conferir(
    "e quem chama o sino passa o expediente",
    /googleEvents,\s*expediente\s*[,)]/.test(ler("components/layout/NotificationsMenu.tsx")) && /workspace\.expediente\s*\)/.test(ler("app/api/extensao/resumo/route.ts")),
    true
  );

  const resumo = ler("app/api/extensao/resumo/route.ts");
  conferir("o popup da extensão usa as mesmas contas", /oQueMoveANota\(casos\)/.test(resumo) && /conquistasDoDia\(\{ casos,/.test(resumo), true);
  const popup = ler("extensao/popup/popup.js");
  /* Os nomes são do popup refeito em 30/12/2026: a nota com o que a move, e os avisos com o que já deu certo. */
  conferir("e desenha o que move a nota e as conquistas", /\bblocoDasNotas\(dados\)/.test(popup) && /moveANota\?\.\[0\]/.test(popup) && /\bblocoDosAvisos\(dados\)/.test(popup) && /conquistas\.map/.test(popup), true);

  const bloco = ler("components/rotina/AgoraNoMeuDia.tsx");
  conferir("todo aviso tem saída (Resolver, ou o plano abaixo)", /Resolver/.test(bloco) && /no plano abaixo/.test(bloco), true);
  conferir("todo bloco diz algo quando está vazio", (bloco.match(/length === 0 \?/g) ?? []).length, 3);
  /* 1.37: o placar do topo mostra sempre os números (zero incluso). Desde 1.90 a conta é por ciclo, e o texto diz isso (out/2026). */
  const placar = ler("components/rotina/PlacarDaSemana.tsx");
  conferir("o placar compara com o ciclo anterior, até zero", /igual ao ciclo anterior/.test(placar) && /que o ciclo anterior/.test(placar) && !/semana passada"/.test(placar), true);
  conferir("e está no Meu dia", ler("app/meu-dia/page.tsx").includes("<PlacarDaSemana dia={dia} />"), true);
}

console.log("\n— Conquistas da semana —\n");

{
  /* AGORA é quarta, 16/09: a semana começa na segunda, 14/09. */
  conferir("a semana começa na segunda", inicioDaSemana("2026-09-16"), "2026-09-14");
  conferir("domingo ainda é da semana que começou na segunda", inicioDaSemana("2026-09-20"), "2026-09-14");

  const vazia = conquistasDaSemana({ casos: [], nps: [], agora: AGORA });
  conferir("semana sem nada: nenhuma linha de zero", vazia.conquistas, []);

  const casos = [
    caso({ protocol: "RA-1", evaluated: true, evaluatedAt: "2026-09-15T13:00:00Z", score: 10, resolved: true }),
    caso({ protocol: "RA-2", evaluated: true, evaluatedAt: "2026-09-15T14:00:00Z", score: 2, resolved: false }),
    caso({ protocol: "RA-3", evaluated: true, evaluatedAt: "2026-09-10T14:00:00Z", score: 10, resolved: true }),
    caso({ protocol: "RA-4", createdAt: "2026-09-12T12:00:00Z", publicResponseAt: "2026-09-14T12:00:00Z" }),
    caso({ protocol: "RA-5", createdAt: "2026-09-10T12:00:00Z", publicResponseAt: "2026-09-16T12:00:00Z" }),
  ];
  const ciclos = [
    ciclo({ id: "a", firstContactAt: "2026-09-15T12:00:00Z", firstContactDueAt: "2026-09-16T12:00:00Z" }),
    ciclo({ id: "b", firstContactAt: "2026-09-15T12:00:00Z", firstContactDueAt: "2026-09-14T12:00:00Z" }),
    ciclo({ id: "c", score: 4, postContactAt: "2026-09-16T12:00:00Z", resolvedAfter: true, closedAt: "2026-09-16T13:00:00Z" }),
  ];
  const semana = conquistasDaSemana({ casos, nps: ciclos, agora: AGORA });
  const por = Object.fromEntries(semana.conquistas.map((c) => [c.chave, `${c.titulo} · ${c.detalhe}`]));

  conferir("só as avaliações da semana, e quantas foram positivas", por.avaliacoes, "1 avaliação positiva · de 2 avaliadas no Reclame Aqui");
  /* Pelo ciclo (15 a 21/09): a resposta de 14/09 é do ciclo anterior. */
  conferir("respondidas no ciclo, com a espera de verdade", por.respondidas, "1 reclamação respondida · esperou 6 dias desde a publicação");
  conferir("NPS no prazo pelo prazo do próprio ciclo", por["nps-no-prazo"], "1 primeiro contato do NPS no prazo · de 2 feitos no ciclo");
  conferir("detrator revertido na semana", por.revertidos, "1 detrator revertido · resolvidos ou satisfeitos depois do contato");
  conferir("ciclo encerrado na semana", por.encerrados, "1 ciclo de NPS encerrado · com a tratativa registrada");
  /* Fechado como "Sem Retorno" pela rotina, sem contato nem tentativa: não é conquista (out/2026 — eram 119 de 137). */
  const semContato = ciclo({ id: "d", status: "[Encerrado] Sem Retorno", closedAt: "2026-09-16T05:00:00Z" });
  const comSemContato = conquistasDaSemana({ casos, nps: [...ciclos, semContato], agora: AGORA });
  conferir("encerrado sem contato nenhum não conta como conquista", comSemContato.conquistas.find((c) => c.chave === "encerrados")?.titulo, "1 ciclo de NPS encerrado");

  /* O placar conta pela mesma régua, e a comparação é até o mesmo dia da semana passada. */
  const placar = placarDaSemana({ casos, nps: ciclos, agora: AGORA });
  conferir("o placar conta igual às conquistas", [placar.agora.avaliacoes, placar.agora.respondidas, placar.agora.npsNoPrazo, placar.agora.revertidos, placar.agora.encerrados], [1, 1, 1, 1, 1]);
  conferir("o placar é do ciclo de 15 a 21/09", placar.ciclo, "15 a 21/09");
  /* 23/09 é o 2º dia do ciclo 22–28: compara com 15 e 16/09. */
  const cicloSeguinte = placarDaSemana({ casos, nps: ciclos, agora: new Date(AGORA.getTime() + 7 * 86_400_000) });
  conferir("no ciclo seguinte, o anterior até o mesmo ponto vira a comparação", [cicloSeguinte.agora.respondidas, cicloSeguinte.antes.respondidas, cicloSeguinte.anteriorAte], [0, 1, "2026-09-16"]);
  const resumo = textoDoResumoDaSemana(cicloSeguinte, { sequencia: 3 });
  conferir("o resumo diz a queda com a conta", resumo.includes("0 reclamações respondidas (1 a menos que no ciclo anterior)"), true);
  /* 31/10 é o 3º dia do ciclo 29–31: compara com 22 a 24/10. */
  const fimDoMes = placarDaSemana({ casos: [], nps: [], agora: new Date("2026-10-31T18:00:00Z") });
  conferir("ciclo 29–31 compara com o 22–28 até o mesmo ponto", [fimDoMes.ciclo, fimDoMes.anteriorAte], ["29 a 31/10", "2026-10-24"]);
}

console.log("\n  Adiar para outro dia\n");
{
  /* Quinta, 24/09/2026: amanhã é sexta, dia útil. Sexta, 25/09: amanhã é sábado. */
  conferir("quinta: amanhã já é o próximo dia útil, uma opção só", opcoesDeAdiar("2026-09-24").map((o) => o.volta), ["2026-09-25"]);
  conferir("sexta: amanhã (sábado) e o próximo dia útil (segunda)", opcoesDeAdiar("2026-09-25").map((o) => o.volta), ["2026-09-26", "2026-09-28"]);
  conferir("a marca vale até a véspera da volta", ateDoAdiamento("2026-09-25", "2026-09-28"), "2026-09-27");
  conferir("hoje ou antes não é adiar", [ateDoAdiamento("2026-09-25", "2026-09-25"), ateDoAdiamento("2026-09-25", "2026-09-20")], [null, null]);
  conferir("até 90 dias; 91 não", [ateDoAdiamento("2026-09-25", "2026-12-24"), ateDoAdiamento("2026-09-25", "2026-12-25")], ["2026-12-23", null]);
  conferir("data inválida não passa (30/11 existe, 31/11 não)", [ateDoAdiamento("2026-09-25", "2026-11-31"), ateDoAdiamento("2026-09-25", "2026-11-30"), ateDoAdiamento("2026-09-25", "")], [null, "2026-11-29", null]);
  const marca = { dia: "2026-09-25", ate: ateDoAdiamento("2026-09-25", "2026-09-28") };
  conferir("adiado de sexta para segunda: some sexta, sábado e domingo", ["2026-09-25", "2026-09-26", "2026-09-27"].map((d) => marcaValeHoje(marca, d)), [true, true, true]);
  conferir("e volta sozinho na segunda", marcaValeHoje(marca, "2026-09-28"), false);
  conferir("a lista diz o dia da volta", voltaDoAdiado(marca), "2026-09-28");
}

console.log("\n  Plano de recuperação do acumulado\n");
{
  conferir("149 vencidos: a cota que zera em 5 dias úteis é 30", cotaSugerida(149), 30);
  conferir("12 vencidos: cota mínima de 5", cotaSugerida(12), 5);
  conferir("as cotas oferecidas, sem repetir", cotasOferecidas(149), [10, 20, 30, 50]);
  conferir("quinta 24/09, 149 a 30 por dia: zera na quarta 30/09", planoDeRecuperacao(149, 30, "2026-09-24"), { dias: 5, zeraEm: "2026-09-30" });
  conferir("começando no sábado, o 1º dia é a segunda", planoDeRecuperacao(30, 30, "2026-09-26"), { dias: 1, zeraEm: "2026-09-28" });
  conferir("sem cota, sem plano", planoDeRecuperacao(149, 0, "2026-09-24"), null);
  conferir("abriu com 149, está com 130: saíram 19, faltam 11", ritmoDeHoje(149, 130, 30), { saiu: 19, falta: 11, dandoConta: false });
  conferir("entrou mais do que saiu: saiu 0, nunca negativo", ritmoDeHoje(149, 152, 30), { saiu: 0, falta: 30, dandoConta: false });
  conferir("bateu a cota: dando conta", ritmoDeHoje(149, 118, 30).dandoConta, true);
}

console.log("\n  Fim do dia que se escreve sozinho\n");
{
  const marca = (id: string, item: string, tipo: "feito" | "dispensado" | "adiado", titulo: string, dia = "2026-09-24", ate: string | null = dia) =>
    ({ id, chave: "novos", item, tipo, dia, ate, titulo }) as never;
  const contagem = (total: number, atrasados: number) => ({ total, atrasados, porFrente: {}, resumo: "", itens: [], tirados: [] });
  const texto = textoDoFimDoDia({
    hoje: "2026-09-24",
    feito: { dia: "2026-09-24", contatos: 7, primeirosContatos: 3, respostasPublicas: 2, pedidosDeAvaliacao: 1, tentativasNps: 4, googleRespondidas: 0, atividadesFeitas: 5 },
    marcas: [
      marca("1", "nps:a", "feito", "Cliente A"),
      marca("2", "nps:a", "feito", "Cliente A"),
      marca("3", "ra:b", "dispensado", "Cliente B"),
      marca("4", "ra:c", "adiado", "Cliente C", "2026-09-24", "2026-09-27"),
      marca("5", "ra:d", "dispensado", "De ontem", "2026-09-23", null),
    ],
    atividades: [
      { id: "a1", titulo: "Novos casos", chave: "novos" },
      { id: "a2", titulo: "FUPs", chave: "fups" },
      { id: "a3", titulo: "Moderações", chave: "moderacoes" },
    ],
    contagens: { novos: contagem(4, 2), fups: contagem(3, 0), moderacoes: contagem(0, 0) } as never,
    plano: { blocos: [], naoCabe: [{ atividadeId: "a2" }] as never, minutosNecessarios: 0, minutosDisponiveis: 0, semTrabalho: [] },
    feitas: 5,
    total: 8,
  });
  conferir("feito conta os registros de hoje, sem repetir o 1º contato", texto.includes("*Feito:* 3 primeiros contatos, 3 outros contatos registrados, 2 respostas públicas no Reclame Aqui, 1 pedido de avaliação, 4 tentativas no NPS. Rotina: 5 de 8 atividades."), true);
  conferir("o mesmo item marcado duas vezes conta uma", texto.includes("1 feito por fora (Cliente A)"), true);
  conferir("tirado e adiado com o dia da volta", texto.includes("1 tirado como não se aplica (Cliente B); 1 adiado (Cliente C, volta em 28/09)"), true);
  conferir("marca de ontem não entra no fim de hoje", texto.includes("De ontem"), false);
  conferir("o que ficou, com o porquê", texto.includes("*Ficou para amanhã:* novos casos (4 — 2 fora do prazo); fups (3 — não coube no expediente)."), true);
}

console.log(
  falhas === 0
    ? "\n  O Meu dia conta pela mesma régua das outras telas.\n"
    : `\n  ${falhas} ponto(s) a corrigir.\n`
);

process.exit(falhas === 0 ? 0 : 1);
