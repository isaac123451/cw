import {
  Case,
  respondida,
  saiuDaNota,
} from "@/lib/models/case";

/**
 * O fuso da operação. A base inteira é brasileira, e o dia útil de quem
 * usa esta aplicação começa e termina aqui — não em UTC.
 */
const FUSO_DA_OPERACAO = "America/Sao_Paulo";

/**
 * `en-CA` é o atalho para `AAAA-MM-DD` sem montar a string à mão.
 *
 * Criado uma vez: `Intl.DateTimeFormat` é caro de instanciar, e esta
 * função é chamada em laço sobre centenas de casos.
 */
const FORMATO_DO_DIA = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO_DA_OPERACAO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/**
 * O dia de hoje na operação, em `AAAA-MM-DD`.
 *
 * **Isto já foi uma constante** — `REFERENCE_DATE = "2026-08-10"` — e o
 * motivo alegado era hidratação: `new Date()` no render faria servidor e
 * navegador calcularem períodos diferentes. O motivo era real, a solução
 * não: congelar a data não corrige a divergência, só a esconde atrás de
 * um erro pior. A aplicação inteira parou no dia 10 — prazo de SLA,
 * agenda, gráficos, alertas, "hoje" na extensão. Em 25/08 o painel ainda
 * dizia que faltavam quinze dias para vencer o que já tinha vencido.
 *
 * A divergência de hidratação vinha do **fuso**, não do relógio: um
 * servidor em UTC e um navegador em UTC−3 discordam sobre que dia é,
 * entre 21h e meia-noite. Fixando o fuso nos dois lados, os dois
 * calculam a mesma data de parede e a hidratação fecha. Sobra só a
 * virada de meia-noite no meio de um render — uma janela de
 * milissegundos que se corrige no próximo.
 *
 * É função, e não constante calculada na carga do módulo, de propósito:
 * um servidor de pé há três dias serviria a data de anteontem. Quem
 * recebe `today` por parâmetro deve usar `hojeNaOperacao()` como
 * **valor padrão** — que reavalia a cada chamada — e nunca guardar o
 * resultado num módulo.
 */
export function hojeNaOperacao(): string {
  return FORMATO_DO_DIA.format(new Date());
}

/**
 * Qualquer instante, no dia de parede da operacao.
 *
 * **Por que nao serve `toISOString().slice(0, 10)`.** Sao Paulo esta
 * tres horas atras de UTC: uma reclamacao registrada as 21h30 de uma
 * terca vira, em UTC, meia-noite e meia de quarta. Contar por UTC joga
 * esse caso para o dia seguinte, e num historico diario isso aparece
 * como reclamacao que entrou no dia errado — foi a divergencia entre a
 * reconstrucao automatica e a planilha que a operacao mantinha a mao.
 *
 * O mesmo formatador de `hojeNaOperacao`, para os dois nunca
 * discordarem sobre que dia e´ hoje.
 *
 * **Dia que ja e´ dia passa reto — e isto foi um defeito grave.** A
 * primeira versao convertia tudo, inclusive `"2026-09-08"`. Texto so
 * de data e´ lido pelo JavaScript como meia-noite **UTC**, que em Sao
 * Paulo e´ 21h da vespera — e a funcao devolvia `"2026-09-07"`. Como o
 * modelo de caso entrega as datas assim, as metricas diarias contaram
 * **toda** reclamacao, resposta e avaliacao um dia antes, e as do dia
 * 1o caiam no mes anterior. Gravado assim, todo dia, pela rotina.
 *
 * Medido em 10/09/2026: das 353 reclamacoes, **nenhuma** tem hora — as
 * 353 datas de publicacao, 334 de resposta e 215 de avaliacao estao
 * cravadas em 00:00:00Z. A "reclamacao das 21h30" do paragrafo acima
 * nao existe nessas colunas; ela existe no NPS, onde 98 de 1.398
 * respostas chegaram entre 21h e 23h59.
 *
 * Por isso duas entradas nao sao convertidas:
 *
 * - texto `AAAA-MM-DD` — ja e´ o dia, sem fuso nenhum;
 * - instante cravado em 00:00:00.000Z — e´ assim que uma coluna so de
 *   data volta do banco (`fromIsoDay`). Um instante real cair nesse
 *   milissegundo exato e´ uma chance em oitenta e seis milhoes por dia;
 *   no NPS, zero de 1.398.
 *
 * Todo o resto — hora de verdade — vira o dia de parede em Sao Paulo.
 * `npm run check:dia` prova as tres regras contra o banco.
 */
const SO_DATA = /^\d{4}-\d{2}-\d{2}$/;

export function diaNaOperacao(
  valor: Date | string
): string {

  if (typeof valor === "string" && SO_DATA.test(valor)) {
    return valor;
  }

  const d = valor instanceof Date ? valor : new Date(valor);

  if (Number.isNaN(d.getTime())) {
    return String(valor).slice(0, 10);
  }

  /* Coluna só de data, lida do banco: o dia UTC é o dia. */
  if (d.getTime() % 86_400_000 === 0) {
    return d.toISOString().slice(0, 10);
  }

  return FORMATO_DO_DIA.format(d);
}

export type PeriodKey =
  | "30d"
  | "3m"
  | "6m"
  | "12m"
  | "custom";

export const periodLabels: Record<PeriodKey, string> = {
  "30d": "30 dias",
  "3m": "3 meses",
  "6m": "6 meses",
  "12m": "12 meses",
  custom: "Personalizado",
};

/**
 * Só 6m e 12m são janelas oficiais do Reclame Aqui — são elas que
 * reproduzem a nota do painel. As demais servem para análise interna.
 */
export const OFFICIAL_PERIODS: PeriodKey[] = ["6m", "12m"];

export interface CustomRange {
  start: string;
  end: string;
}

/**
 * `vigente` = janela que o Reclame Aqui considera hoje (meses fechados).
 * `proximo` = a mesma janela deslocada um mês à frente, que passa a valer
 * quando o mês corrente fechar.
 */
export type PeriodMode = "vigente" | "proximo";

export const periodModeLabels: Record<PeriodMode, string> = {
  vigente: "Período vigente",
  proximo: "Próximo período",
};

const periodMonths: Record<PeriodKey, number> = {
  "30d": 1,
  "3m": 3,
  "6m": 6,
  "12m": 12,
  custom: 0,
};

/** Dias corridos de "30 dias" — não é janela de mês fechado. */
const ROLLING_DAYS = 30;

/*
  Em UTC, como `monthStart` e `monthEnd` logo abaixo.

  Era `new Date(\`${date}T00:00:00\`)` — sem o `Z` —, que monta a data
  no fuso de quem abre a tela. No Brasil dava certo por sorte: a
  meia-noite local vira 03:00Z do mesmo dia, e o corte de dez caracteres
  devolve o dia certo. Em qualquer navegador a leste de Greenwich a
  meia-noite local cai no dia anterior em UTC, e os períodos da nota
  andavam um dia para trás.
*/
function shift(date: string, days: number) {
  const base = new Date(`${date}T00:00:00Z`);
  base.setUTCDate(base.getUTCDate() + days);
  return base.toISOString().slice(0, 10);
}

/** Primeiro dia do mês, deslocado por `offset` meses. */
function monthStart(date: string, offset: number) {
  const [year, month] = date.split("-").map(Number);
  const d = new Date(Date.UTC(year, month - 1 + offset, 1));
  return d.toISOString().slice(0, 10);
}

/** Último dia do mês, deslocado por `offset` meses. */
function monthEnd(date: string, offset: number) {
  const [year, month] = date.split("-").map(Number);
  const d = new Date(Date.UTC(year, month + offset, 0));
  return d.toISOString().slice(0, 10);
}

export interface PeriodRange {
  start: string;
  end: string;
  previousStart: string;
  previousEnd: string;
  /** True quando a janela ainda não fechou (mês corrente incluído). */
  partial: boolean;
}

/**
 * O Reclame Aqui apura sobre meses completos. Em 05/08/2026 a janela de
 * 6 meses vigente é 01/02/2026 → 31/07/2026 (julho é o último mês
 * fechado); a próxima será 01/03/2026 → 31/08/2026.
 */
export function getRange(
  period: PeriodKey,
  mode: PeriodMode = "vigente",
  custom?: CustomRange
): PeriodRange {

  // Intervalo livre: a comparação é a janela de mesma duração
  // imediatamente anterior, para o delta continuar fazendo sentido.
  if (period === "custom") {

    // `||` e não `??`: o input de data devolve string vazia quando é
    // limpo, e "" passaria pelo `??` até virar Invalid Date no shift().
    const start = custom?.start || hojeNaOperacao();
    const end = custom?.end || hojeNaOperacao();

    const dias =
      Math.round(
        (Date.parse(`${end}T00:00:00Z`) -
          Date.parse(`${start}T00:00:00Z`)) /
          86400000
      ) + 1;

    const previousEnd = shift(start, -1);

    return {
      start,
      end,
      previousStart: shift(
        previousEnd,
        -Math.max(dias - 1, 0)
      ),
      previousEnd,
      partial: end >= hojeNaOperacao(),
    };
  }

  /**
   * "30 dias" é janela de dias corridos, terminando hoje — e não o mês
   * fechado anterior.
   *
   * Tratá-la como 1 mês fechado escondia o mês corrente inteiro: em
   * 10/08/2026 a tela mostrava 01/07–31/07 (15 reclamações, nota 8,6)
   * enquanto os 30 dias reais eram 12/07–10/08 (17 reclamações, nota
   * 7,4). Meses fechados são a regra de apuração do Reclame Aqui, que
   * vale para 6m e 12m; "30 dias" é leitura operacional interna, e aí o
   * que importa é o que aconteceu agora.
   */
  if (period === "30d") {

    const end = hojeNaOperacao();
    const start = shift(end, -(ROLLING_DAYS - 1));

    const previousEnd = shift(start, -1);

    return {
      start,
      end,
      previousStart: shift(
        previousEnd,
        -(ROLLING_DAYS - 1)
      ),
      previousEnd,
      partial: true,
    };
  }

  const months = periodMonths[period];

  // Janela vigente termina no último mês fechado; a próxima, no atual.
  const endOffset = mode === "vigente" ? -1 : 0;

  const end = monthEnd(hojeNaOperacao(), endOffset);

  const start = monthStart(
    hojeNaOperacao(),
    endOffset - months + 1
  );

  return {
    start,
    end,
    previousEnd: shift(start, -1),
    previousStart: monthStart(
      hojeNaOperacao(),
      endOffset - months * 2 + 1
    ),
    partial: mode === "proximo",
  };
}

/** Formata a janela como 01/02/2026 – 31/07/2026. */
export function formatRange(start: string, end: string) {
  const br = (iso: string) =>
    iso.split("-").reverse().join("/");

  return `${br(start)} – ${br(end)}`;
}

export function inRange(
  item: Case,
  start: string,
  end: string
) {
  return (
    item.createdAt >= start && item.createdAt <= end
  );
}

export interface ScoreBand {
  label: string;
  range: string;
  color: string;
  min: number;
}

/**
 * Faixas oficiais por nota. O RA1000 **não** é faixa: é um selo que
 * exige as quatro metas simultaneamente — por isso uma nota 8,4 pode
 * ficar só em "Ótimo" enquanto 8,5 alcança o selo.
 */
export const scoreBands: ScoreBand[] = [
  {
    label: "Não recomendada",
    range: "< 5",
    color: "#EF4444",
    min: 0,
  },
  {
    label: "Ruim",
    range: "5 – 5,9",
    color: "#F97316",
    min: 5,
  },
  {
    label: "Regular",
    range: "6 – 6,9",
    color: "#F59E0B",
    min: 6,
  },
  {
    label: "Bom",
    range: "7 – 7,9",
    color: "#3B82F6",
    min: 7,
  },
  {
    label: "Ótimo",
    range: "8 – 10",
    color: "#22C55E",
    min: 8,
  },
];

export const RA1000_BAND: ScoreBand = {
  label: "RA1000",
  range: "Selo",
  color: "#84CC16",
  min: 8,
};

export function bandOf(score: number): ScoreBand {
  return (
    [...scoreBands]
      .reverse()
      .find((band) => score >= band.min) ??
    scoreBands[0]
  );
}

/**
 * O selo pede, além das quatro metas, **50 avaliações ou mais** no
 * período — critério publicado pelo Reclame Aqui e que esta função não
 * conferia (achado na Fase 5, 13/09/2026). Cada aba de período (6 meses,
 * 12 meses) tem o seu selo: vale a janela que for passada aqui.
 */
export const RA1000_MINIMO_DE_AVALIACOES = 50;

/** O selo exige nota na faixa Ótimo, as quatro metas e o mínimo de avaliações. */
export function hasRA1000(
  summary: ReputationSummary
): boolean {
  return (
    summary.evaluated >= RA1000_MINIMO_DE_AVALIACOES &&
    summary.raScore >= 8 &&
    summary.responseIndex >= RA1000_TARGETS.resposta &&
    summary.consumerScore >= RA1000_TARGETS.consumidor &&
    summary.solutionIndex >= RA1000_TARGETS.solucao &&
    summary.wouldReturnIndex >=
      RA1000_TARGETS["novos-negocios"]
  );
}

/** Faixa exibida: troca por RA1000 quando o selo é alcançado. */
export function displayBand(
  summary: ReputationSummary
): ScoreBand {
  return hasRA1000(summary)
    ? RA1000_BAND
    : bandOf(summary.raScore);
}

export interface ReputationSummary {
  received: number;
  answered: number;
  unanswered: number;
  evaluated: number;
  resolved: number;
  wouldReturn: number;

  responseIndex: number;
  solutionIndex: number;
  consumerScore: number;
  wouldReturnIndex: number;
  evaluationRate: number;

  /** Tempo médio até a primeira resposta, em minutos. */
  responseMinutes: number;

  raScore: number;
  /**
   * A nota sem arredondar nada no caminho — "8,52897", como o HugMe
   * mostra. `raScore` é esta, com uma casa.
   */
  raScoreExato: number;

  /** Memória de cálculo da nota, para auditoria na tela. */
  breakdown: ScoreComponent[];

  /** Nenhum indicador tinha base suficiente para calcular a nota. */
  scoreUnavailable: boolean;

  /**
   * As avaliadas como o painel do portal mostra: com a desconsiderada
   * (03/11/2026 — o relatório dizia 143 e o portal 144 nos 12 meses).
   */
  avaliadasNoPortal: number;
}

export interface ScoreComponent {
  key:
    | "resposta"
    | "consumidor"
    | "solucao"
    | "novos-negocios";

  label: string;

  /** Valor do indicador na escala original (% ou nota 0–10). */
  value: number;

  unit: "%" | "nota";

  /** Meta pública do selo RA1000. */
  target: number;

  /** Peso nominal antes da renormalização. */
  weight: number;

  /** Peso efetivo aplicado (0 quando o indicador não tem base). */
  effectiveWeight: number;

  /** Quantos casos sustentam o indicador. */
  base: number;

  /** Contribuição em pontos na nota final. */
  contribution: number;
}

/**
 * Fórmula oficial do Reclame Aqui:
 *
 *   AR = ((IR × 2) + (MA × 10 × 3) + (IS × 3) + (IN × 2)) / 100
 *
 * Pesos 2/3/3/2 sobre 10. A média das avaliações (0–10) é multiplicada
 * por 10 para entrar na mesma escala dos índices percentuais.
 *
 * Conferido contra o painel do Hugme em duas janelas:
 *   6 meses  → 8,52897 → 8,5
 *   12 meses → 8,42553 → 8,4
 */
export const SCORE_WEIGHTS = {
  resposta: 0.2,
  consumidor: 0.3,
  solucao: 0.3,
  "novos-negocios": 0.2,
} as const;

export const RA1000_TARGETS = {
  resposta: 90,
  consumidor: 7,
  solucao: 90,
  "novos-negocios": 70,
} as const;

function pct(part: number, total: number) {
  return total === 0
    ? 0
    : Math.round((part / total) * 1000) / 10;
}

/**
 * Formata número no padrão pt-BR. Inteiros saem sem casas decimais
 * ("50"), quebrados usam vírgula ("64,3").
 */
export function ptBR(value: number, decimals = 1) {
  const fixed = Number.isInteger(value)
    ? String(value)
    : value.toFixed(decimals);

  return fixed.replace(".", ",");
}

/**
 * Contagens cruas que sustentam a nota. Separadas do cálculo para que a
 * calculadora possa somar cenários hipotéticos sem tocar na base real.
 */
export interface ReputationRaw {
  received: number;
  answered: number;
  /** Soma dos tempos de resposta em minutos, para a média. */
  responseMinutesSum: number;
  responseSamples: number;
  evaluated: number;
  /** Soma das notas recebidas, usada para recalcular a média. */
  scoreSum: number;
  resolved: number;
  wouldReturn: number;
  /** Avaliadas com a nota desconsiderada: o portal mostra entre as avaliadas, mas fora dos índices. */
  desconsideradas?: number;
}

/**
 * "45min", "6h", "12 dias" — e "3 dias e 20 horas", "8 horas", "45
 * minutos" — em minutos.
 *
 * **O texto composto é o que o próprio modelo grava.** O tempo sai do
 * banco por `formatElapsed`, que escreve "3 dias e 20 horas"; esta
 * leitura só aceitava os três formatos curtos, e devolvia `null` para
 * todo o resto. Medido na auditoria de 13/09/2026: na janela de seis
 * meses, **11 de 100** tempos entravam na média — só os de dia
 * inteiro, que são os das reclamações antigas importadas sem hora e
 * respondidas tarde. O "17 dias e 14 horas" do painel era a média de
 * onze casos; com os cem, 15 dias e 20 horas, e mediana de 7 dias.
 */
export function parseElapsed(
  value?: string
): number | null {

  if (!value || value === "-" || value === "—") return null;

  const minutes = value.match(/^(\d+)\s*min$/);
  if (minutes) return Number(minutes[1]);

  const hours = value.match(/^(\d+)\s*h$/);
  if (hours) return Number(hours[1]) * 60;

  const days = value.match(/^(\d+)\s*dias?$/);
  if (days) return Number(days[1]) * 1440;

  const texto = value.toLowerCase();
  const d = texto.match(/(\d+)\s*dias?\b/);
  const h = texto.match(/(\d+)\s*(?:h|horas?)\b/);
  const m = texto.match(/(\d+)\s*min/);

  if (!d && !h && !m) return null;

  return (d ? Number(d[1]) * 1440 : 0) + (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0);
}

/**
 * Quanto a reclamação esperou pela resposta pública, em minutos (30/12/2026).
 *
 * O tempo gravado vem do portal, e as reclamações que chegam pela extensão não o
 * trazem: só o dia da resposta. Contando só o gravado, a janela de junho a novembro
 * enxergava 43 de 113 e dizia 6 dias; o portal mostrava 16 dias e 19 horas. Com a
 * diferença entre os dias no lugar do que falta, a conta dá 16,7 dias. Onde existem
 * os dois (329 reclamações), eles diferem em 0,18 dia em média.
 */
export function minutosAteResponder(
  item: Pick<Case, "responseTime" | "publicResponseAt" | "createdAt">
): number | null {
  const gravado = parseElapsed(item.responseTime);
  if (gravado !== null) return gravado;
  if (!item.publicResponseAt) return null;
  const dias = Math.round(
    (Date.parse(`${diaNaOperacao(item.publicResponseAt)}T00:00:00Z`) -
      Date.parse(`${item.createdAt.slice(0, 10)}T00:00:00Z`)) /
      86_400_000
  );
  /* No mesmo dia conta como um minuto: respondida, e na primeira faixa. */
  return Number.isFinite(dias) && dias >= 0 ? Math.max(dias * 1440, 1) : null;
}

/** Minutos → "19 dias e 17 horas", como o painel do Reclame Aqui. */
export function formatElapsed(minutes: number) {

  if (minutes <= 0) return "—";

  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);

  if (days === 0) {
    return hours === 0
      ? `${Math.round(minutes)} minutos`
      : `${hours} ${hours === 1 ? "hora" : "horas"}`;
  }

  const parteDias = `${days} ${
    days === 1 ? "dia" : "dias"
  }`;

  return hours === 0
    ? parteDias
    : `${parteDias} e ${hours} ${
        hours === 1 ? "hora" : "horas"
      }`;
}

/**
 * Avaliação que entra no cálculo da nota.
 *
 * A marcada como desconsiderada fica de fora — é o que o próprio
 * Reclame Aqui faz com as avaliações que invalida, e contá-la faria a
 * nota daqui divergir do painel. O caso segue visível na tela, com a
 * nota e o aviso: sai do cálculo, não da vista.
 */
function contaParaNota(item: Case) {
  return Boolean(item.evaluated) && !item.scoreDisregarded;
}

export function getRawCounts(
  todos: Case[]
): ReputationRaw {

  /* Moderação aceita ou desativada no portal: o portal não conta (03/11/2026). */
  const cases = todos.filter((item) => !saiuDaNota(item));

  const evaluatedCases = cases.filter(contaParaNota);

  const tempos = cases
    .map(minutosAteResponder)
    .filter((value): value is number => value !== null);

  return {
    received: cases.length,

    responseMinutesSum: tempos.reduce(
      (sum, value) => sum + value,
      0
    ),

    responseSamples: tempos.length,

    answered: cases.filter(
      (item) => respondida(item)
    ).length,

    evaluated: evaluatedCases.length,

    scoreSum: evaluatedCases.reduce(
      (sum, item) => sum + (item.score ?? 0),
      0
    ),

    resolved: evaluatedCases.filter(
      (item) => item.resolved
    ).length,

    wouldReturn: evaluatedCases.filter(
      (item) => item.wouldDoBusiness
    ).length,

    desconsideradas: cases.filter((item) => item.evaluated && item.scoreDisregarded).length,
  };
}

export function getReputation(
  cases: Case[]
): ReputationSummary {
  return scoreFrom(getRawCounts(cases));
}

/** Calcula a nota e a memória de cálculo a partir das contagens. */
export function scoreFrom(
  raw: ReputationRaw
): ReputationSummary {

  const {
    received,
    answered,
    evaluated,
    scoreSum,
    resolved,
    wouldReturn,
  } = raw;

  /**
   * A média das avaliações, presa na escala 0–10.
   *
   * O corte existe como última linha, e não porque o cálculo acima
   * erre: ele protege contra dado de entrada que viole a escala — uma
   * importação que grave nota 12, um `scoreSum` somado com avaliação
   * que não deveria contar. Sem ele, um número desses atravessa a
   * ponderação inteira e sai como nota de reputação acima de 10, que a
   * tela exibe com a mesma naturalidade das notas verdadeiras.
   *
   * Quem produz o número tem de garanti-lo; quem o exibe não pode
   * confiar que garantiu.
   */
  const consumerScore =
    evaluated === 0
      ? 0
      : Math.min(
          Math.round((scoreSum / evaluated) * 100) / 100,
          10
        );

  const responseIndex = pct(answered, received);
  const solutionIndex = pct(resolved, evaluated);
  const wouldReturnIndex = pct(wouldReturn, evaluated);

  /**
   * Cada indicador declara a base que o sustenta. Indicador sem base
   * (ex.: nenhuma avaliação ainda) é excluído do cálculo em vez de
   * entrar como zero — senão a nota afundaria por falta de dado, e não
   * por desempenho ruim.
   */
  const parts: Omit<
    ScoreComponent,
    "effectiveWeight" | "contribution"
  >[] = [
    {
      key: "resposta",
      label: "Índice de resposta",
      value: responseIndex,
      unit: "%",
      target: RA1000_TARGETS.resposta,
      weight: SCORE_WEIGHTS.resposta,
      base: received,
    },
    {
      key: "consumidor",
      label: "Nota do consumidor",
      value: consumerScore,
      unit: "nota",
      target: RA1000_TARGETS.consumidor,
      weight: SCORE_WEIGHTS.consumidor,
      base: evaluated,
    },
    {
      key: "solucao",
      label: "Índice de solução",
      value: solutionIndex,
      unit: "%",
      target: RA1000_TARGETS.solucao,
      weight: SCORE_WEIGHTS.solucao,
      base: evaluated,
    },
    {
      key: "novos-negocios",
      label: "Voltariam a fazer negócio",
      value: wouldReturnIndex,
      unit: "%",
      target: RA1000_TARGETS["novos-negocios"],
      weight: SCORE_WEIGHTS["novos-negocios"],
      base: evaluated,
    },
  ];

  const withBase = parts.filter((item) => item.base > 0);

  const totalWeight = withBase.reduce(
    (sum, item) => sum + item.weight,
    0
  );

  /** Soma sem arredondamento intermediário — só o total é truncado. */
  let exactTotal = 0;

  const breakdown: ScoreComponent[] = parts.map((item) => {

    const effectiveWeight =
      item.base === 0 || totalWeight === 0
        ? 0
        : item.weight / totalWeight;

    // Tudo normalizado para a escala 0–10 antes de ponderar.
    const normalized =
      item.unit === "%" ? item.value / 10 : item.value;

    const exact = normalized * effectiveWeight;

    exactTotal += exact;

    return {
      ...item,
      effectiveWeight,
      contribution: Math.round(exact * 100) / 100,
    };
  });

  /*
    A nota exata sai das contagens, e não dos índices já arredondados
    para a tela (93,1% e 8,67): arredondar no meio desloca a quinta casa
    — e, na fronteira, a primeira. É a conta do HugMe.
  */
  const semArredondar: Record<ScoreComponent["key"], number> = {
    resposta: received === 0 ? 0 : (answered / received) * 10,
    consumidor: evaluated === 0 ? 0 : Math.min(scoreSum / evaluated, 10),
    solucao: evaluated === 0 ? 0 : (resolved / evaluated) * 10,
    "novos-negocios": evaluated === 0 ? 0 : (wouldReturn / evaluated) * 10,
  };
  const raScoreExato = breakdown.reduce((soma, item) => soma + semArredondar[item.key] * item.effectiveWeight, 0);
  const raScore = withBase.length === 0 ? Math.round(exactTotal * 10) / 10 : Math.round(raScoreExato * 10) / 10;

  return {
    received,
    answered,
    unanswered: received - answered,
    evaluated,
    resolved,
    wouldReturn,

    responseIndex,
    solutionIndex,
    consumerScore,
    wouldReturnIndex,
    evaluationRate: pct(evaluated, received),

    responseMinutes:
      raw.responseSamples === 0
        ? 0
        : Math.round(
            raw.responseMinutesSum / raw.responseSamples
          ),

    raScore,
    raScoreExato,
    breakdown,
    scoreUnavailable: withBase.length === 0,
    avaliadasNoPortal: evaluated + (raw.desconsideradas ?? 0),
  };
}

/* ============================================================
   CALCULADORA DE REPUTAÇÃO
============================================================ */

/**
 * Uma avaliação do Reclame Aqui é sempre uma unidade com três respostas:
 * a nota (0–10), se o consumidor voltaria a fazer negócio e se considera
 * o caso resolvido. O cenário reproduz as três — derivar tudo da nota
 * amarraria indicadores que, na prática, andam separados.
 */
export interface SimulationInput {
  /**
   * Reclamações que **já estão na base** sem resposta e passam a ser
   * respondidas. Não altera o total recebido — só move de "sem resposta"
   * para "respondida". Responder todas as pendentes leva o índice de
   * resposta a 100%.
   */
  answerPending: number;

  /** Reclamações **novas** que já nascem respondidas. */
  addAnswered: number;

  /** Reclamações **novas** que ficarão sem resposta. */
  addUnanswered: number;

  /** Quantidade de novas avaliações por nota (0 a 10). */
  ratings: Record<number, number>;

  /**
   * Quantas das novas avaliações contam como resolvidas.
   * `null` acompanha as notas (≥ 7); um número fixa o valor à mão.
   */
  resolved: number | null;

  /** Mesma regra do `resolved`, para "voltaria a fazer negócio". */
  wouldReturn: number | null;

  /** Reclamações moderadas/excluídas pelo portal, uma a uma. */
  removed: RemovedComplaint[];
}

/**
 * Reclamação retirada da base, descrita pelo que ela carregava.
 *
 * Contar só "quantas foram removidas" não serve: uma reclamação leva
 * embora a resposta, a avaliação, a nota e os dois indicadores. Remover
 * uma nota 1 tem que melhorar a nota do consumidor — que é justamente o
 * motivo de pedir moderação —, e um contador simples não sabe fazer
 * isso.
 */
export interface RemovedComplaint {
  id: string;
  answered: boolean;
  evaluated: boolean;
  /** Só vale quando `evaluated`. */
  score: number;
  resolved: boolean;
  wouldReturn: boolean;
}

export function emptyRemoval(id: string): RemovedComplaint {
  return {
    id,
    answered: true,
    evaluated: true,
    score: 1,
    resolved: false,
    wouldReturn: false,
  };
}

export const emptySimulation: SimulationInput = {
  answerPending: 0,
  addAnswered: 0,
  addUnanswered: 0,
  ratings: {},
  resolved: null,
  wouldReturn: null,
  removed: [],
};

/** Quantas reclamações da base ainda não têm resposta pública. */
export function pendingAnswers(base: ReputationRaw) {
  return Math.max(base.received - base.answered, 0);
}

/**
 * Quantas reclamações do período ainda podem receber avaliação.
 *
 * **Uma avaliação pertence a uma reclamação.** Não existe avaliação
 * solta no Reclame Aqui: o consumidor avalia o atendimento de um caso
 * que ele abriu. Logo o número de avaliadas nunca passa o de recebidas,
 * e o que dá para conquistar num período é, no máximo, o que ainda está
 * sem avaliação.
 *
 * Sem esse teto a calculadora aceitava 200 avaliações nota 10 sobre 129
 * reclamações e prometia nota 9,5 — medido na base real em 23/08. Era o
 * pior tipo de erro que uma calculadora pode ter: ela não travava nem
 * avisava, respondia com um número redondo e convincente para um plano
 * que não tem como acontecer.
 */
export function pendingEvaluations(base: ReputationRaw) {
  return Math.max(base.received - base.evaluated, 0);
}

export function totalRatings(
  ratings: Record<number, number>
) {
  return Object.values(ratings).reduce(
    (sum, value) => sum + (value || 0),
    0
  );
}

/**
 * Nota a partir da qual o consumidor entra como promotor. Serve de
 * palpite inicial para "resolvidas" e "voltariam" quando o cenário não
 * define os dois à mão.
 */
export const PROMOTER_SCORE = 7;

export function positiveRatings(
  ratings: Record<number, number>
) {
  return Object.entries(ratings).reduce(
    (sum, [nota, qtd]) =>
      sum +
      (Number(nota) >= PROMOTER_SCORE ? qtd || 0 : 0),
    0
  );
}

/**
 * Resolve os dois indicadores do cenário: o valor definido à mão, ou o
 * palpite pelas notas. Nunca passa do total de avaliações — mais
 * resolvidas do que avaliações jogaria o índice acima de 100%.
 */
export function resolveIndicators(
  input: SimulationInput
) {

  const total = totalRatings(input.ratings);
  const positivas = positiveRatings(input.ratings);

  const limitar = (valor: number | null) =>
    Math.min(Math.max(valor ?? positivas, 0), total);

  return {
    total,
    resolved: limitar(input.resolved),
    wouldReturn: limitar(input.wouldReturn),
  };
}

/**
 * Aplica um cenário hipotético sobre as contagens reais.
 * Diferente da calculadora do Hugme, funciona sobre qualquer janela —
 * inclusive a do próximo período, ainda não fechada.
 */
/**
 * Nenhum campo do cenário aceita número negativo.
 *
 * "Menos vinte avaliações nota 3" não quer dizer nada — e produzia
 * resultado pior do que um erro: as vinte saíam de `evaluated` mas
 * sessenta pontos saíam de `scoreSum`, e a média do consumidor subia
 * para **18,97**, entregando uma nota final de 12,7 numa escala que vai
 * até 10.
 *
 * A tela já travava dois dos campos em zero; `answerPending`,
 * `addAnswered' e `addUnanswered` passavam direto, e `min={0}` no
 * HTML é dica de validação, não trava — digitar "-50" grava -50. A
 * defesa fica aqui porque este é o ponto por onde todo mundo passa.
 */
function saneia(input: SimulationInput): SimulationInput {

  const naoNegativo = (valor: number) =>
    Number.isFinite(valor) ? Math.max(valor, 0) : 0;

  const ratings: Record<number, number> = {};

  for (const [nota, qtd] of Object.entries(
    input.ratings
  )) {
    ratings[Number(nota)] = naoNegativo(qtd || 0);
  }

  return {
    ...input,
    answerPending: naoNegativo(input.answerPending),
    addAnswered: naoNegativo(input.addAnswered),
    addUnanswered: naoNegativo(input.addUnanswered),
    ratings,
    resolved:
      input.resolved === null
        ? null
        : naoNegativo(input.resolved),
    wouldReturn:
      input.wouldReturn === null
        ? null
        : naoNegativo(input.wouldReturn),
  };
}

export function simulate(
  base: ReputationRaw,
  entrada: SimulationInput
): ReputationRaw {

  const input = saneia(entrada);

  const novasAvaliacoes = totalRatings(input.ratings);

  const somaNotas = Object.entries(input.ratings).reduce(
    (sum, [nota, qtd]) =>
      sum + Number(nota) * (qtd || 0),
    0
  );

  const indicadores = resolveIndicators(input);

  // Cada remoção leva embora tudo o que aquela reclamação sustentava.
  const removidas = input.removed.slice(
    0,
    base.received
  );

  const conta = (
    filtro: (item: RemovedComplaint) => boolean
  ) => removidas.filter(filtro).length;

  const removidasAvaliadas = removidas.filter(
    (item) => item.evaluated
  );

  const notasRemovidas = removidasAvaliadas.reduce(
    (sum, item) => sum + item.score,
    0
  );

  // Não dá para responder mais do que o que está pendente.
  const respondidasAgora = Math.min(
    Math.max(input.answerPending, 0),
    pendingAnswers(base)
  );

  /** Nenhuma contagem pode ficar negativa se o cenário exagerar. */
  const naoNegativo = (valor: number) =>
    Math.max(valor, 0);

  const received = naoNegativo(
    base.received +
      input.addAnswered +
      input.addUnanswered -
      removidas.length
  );

  /**
   * O teto corta a avaliação inteira — contagem **e** nota.
   *
   * Uma primeira versão limitou só `evaluated` e deixou `scoreSum`
   * passar inteiro. Foi pior do que o defeito original: com 200 notas
   * 10 sobre 129 reclamações, o denominador parava em 129 e o
   * numerador seguia até 2.610, dando média 20,2 e **nota final 12,9**
   * numa escala que vai até 10. O bug estava na tela, não no teste — a
   * conferência olhava só a contagem, e por isso passou.
   *
   * O corte mantém a proporção entre as notas digitadas. É o que a
   * pessoa quis dizer: quem pede 200 avaliações nota 10 e só tem 51
   * vagas está pedindo 51 avaliações nota 10, não 51 avaliações de
   * nota qualquer.
   */
  const avaliadasDaBase = naoNegativo(
    base.evaluated - removidasAvaliadas.length
  );

  /** Quantas avaliações novas ainda cabem no cenário. */
  const espaco = naoNegativo(
    received - avaliadasDaBase
  );

  const aceitas = Math.min(novasAvaliacoes, espaco);

  /**
   * A soma acompanha o corte pelo mesmo fator, preservando a média do
   * que foi digitado. Cortar por nota — as mais altas primeiro, ou as
   * mais baixas — mudaria a média e responderia outra pergunta.
   */
  const fatorDoCorte =
    novasAvaliacoes === 0
      ? 1
      : aceitas / novasAvaliacoes;

  const somaAceita = somaNotas * fatorDoCorte;

  const evaluated = avaliadasDaBase + aceitas;

  return {
    received,

    // O cenário não altera o tempo de resposta já apurado.
    responseMinutesSum: base.responseMinutesSum,
    responseSamples: base.responseSamples,

    answered: Math.min(
      naoNegativo(
        base.answered +
          respondidasAgora +
          input.addAnswered -
          conta((item) => item.answered)
      ),
      received
    ),

    evaluated,

    /**
     * A soma das notas tem teto, e o teto é `10 × avaliações`.
     *
     * Sem ele o cenário produzia **nota 10,1** — fora da escala que a
     * própria tela declara. O caminho: remover avaliações tira uma
     * unidade do denominador, mas só tira do numerador a nota que
     * aquela avaliação tinha. Quando a avaliação removida não carrega
     * nota que conte (nota desconsiderada, avaliação sem pontuação
     * gravada), o denominador encolhe e o numerador não — e a média
     * sobe acima do máximo possível.
     *
     * `naoNegativo` já cuidava do outro lado. Este é o mesmo cuidado no
     * extremo de cima: nenhuma avaliação vale mais de 10, então a soma
     * de N avaliações não pode passar de 10N. O corte mantém o cenário
     * dentro do que o Reclame Aqui consegue devolver.
     */
    scoreSum: Math.min(
      naoNegativo(
        base.scoreSum + somaAceita - notasRemovidas
      ),
      evaluated * 10
    ),

    /**
     * Os dois indicadores derivados encolhem pelo mesmo fator.
     *
     * Sem isto, pedir 251 avaliações nota 10 num teto de 51 rendia 251
     * "resolvidas" — que o `Math.min` abaixo depois grudava no total,
     * levando o índice de solução a 100% e a nota a 9,5 em vez de 9,1.
     * O excedente descartado continuava mexendo na nota por uma porta
     * lateral, e a diferença de 0,4 é grande num número que vai de 0 a
     * 10.
     */
    resolved: Math.min(
      naoNegativo(
        base.resolved +
          indicadores.resolved * fatorDoCorte -
          conta(
            (item) => item.evaluated && item.resolved
          )
      ),
      evaluated
    ),

    wouldReturn: Math.min(
      naoNegativo(
        base.wouldReturn +
          indicadores.wouldReturn * fatorDoCorte -
          conta(
            (item) =>
              item.evaluated && item.wouldReturn
          )
      ),
      evaluated
    ),
  };
}

export interface SimulationTarget {
  band: ScoreBand;
  /** Avaliações nota 10, resolvidas e favoráveis, para bater a meta. */
  needed: number;
  reachable: boolean;
  projected: number;
  /** A mesma nota projetada, sem o arredondamento de uma casa do portal. */
  projectedExato: number;
  /**
   * Por que não dá, quando não dá.
   *
   * "Não alcançável" sem motivo manda a pessoa adivinhar. São duas
   * situações diferentes e com saída diferente: ou acabaram as
   * reclamações sem avaliação do período (`sem-avaliacoes`), e aí só o
   * tempo traz mais; ou há espaço de sobra e mesmo com tudo nota 10 a
   * nota não chega (`teto-da-nota`), e aí o caminho é o índice de
   * resposta.
   */
  reason?: "sem-avaliacoes" | "teto-da-nota";
  /** Quantas avaliações ainda cabem no período. */
  ceiling?: number;
}

/**
 * Quantas avaliações positivas faltam para alcançar a faixa desejada.
 * Busca incremental — o peso de cada avaliação muda conforme a base
 * cresce, então não há fórmula fechada.
 */
export function evaluationsToReach(
  base: ReputationRaw,
  target: ScoreBand,
  /** RA1000 exige também as quatro metas, não só a nota. */
  requireSeal = false,
  limit = 2000
): SimulationTarget {

  const reached = (raw: ReputationRaw) => {
    const summary = scoreFrom(raw);

    return requireSeal
      ? hasRA1000(summary)
      : summary.raScore >= target.min;
  };

  if (reached(base)) {
    return {
      band: target,
      needed: 0,
      reachable: true,
      projected: scoreFrom(base).raScore,
      projectedExato: scoreFrom(base).raScoreExato,
    };
  }

  /**
   * A busca para onde acabam as reclamações sem avaliação.
   *
   * Antes ela subia até 2000 sem olhar para a base, e devolvia um
   * número que `simulate` — depois do teto — não consegue reproduzir.
   * Os dois caminhos existem na mesma tela: a pessoa lê "faltam N" de
   * um e digita N no outro. Discordarem é a tela mentindo para si
   * mesma.
   */
  const teto = pendingEvaluations(base);

  const maximo = Math.min(limit, teto);

  let raw = base;

  for (let n = 1; n <= maximo; n++) {

    // Avaliação ideal: nota 10, resolvida e favorável.
    raw = {
      ...raw,
      evaluated: raw.evaluated + 1,
      scoreSum: raw.scoreSum + 10,
      resolved: raw.resolved + 1,
      wouldReturn: raw.wouldReturn + 1,
    };

    if (reached(raw)) {
      return {
        band: target,
        needed: n,
        reachable: true,
        projected: scoreFrom(raw).raScore,
        projectedExato: scoreFrom(raw).raScoreExato,
        ceiling: teto,
      };
    }
  }

  return {
    band: target,
    needed: maximo,
    reachable: false,
    projected: scoreFrom(raw).raScore,
    projectedExato: scoreFrom(raw).raScoreExato,
    reason:
      teto <= limit ? "sem-avaliacoes" : "teto-da-nota",
    ceiling: teto,
  };
}

export interface RankingRow {
  label: string;
  value: number;
  percent: number;
  /** Variação percentual contra o período anterior. `null` = sem base. */
  variation: number | null;
}

export function getRanking(
  current: Case[],
  previous: Case[],
  field: "category" | "subcategory"
): RankingRow[] {

  const count = (list: Case[]) => {
    const map = new Map<string, number>();

    for (const item of list) {
      const key =
        (item[field] ?? "").trim() ||
        "Não informado";

      map.set(key, (map.get(key) ?? 0) + 1);
    }

    return map;
  };

  const now = count(current);
  const before = count(previous);

  const total = current.length;

  return [...now.entries()]
    .map(([label, value]) => {

      const past = before.get(label) ?? 0;

      return {
        label,
        value,
        percent: pct(value, total),
        variation:
          past === 0
            ? null
            : Math.round(
                ((value - past) / past) * 100
              ),
      };
    })
    .sort((a, b) => b.value - a.value);
}

export interface RatingBucket {
  label: string;
  value: number;
  percent: number;
  color: string;
}

export function getRatingDistribution(
  cases: Case[]
): RatingBucket[] {

  const evaluated = cases.filter(
    (item) => item.evaluated
  );

  const buckets = [
    { label: "0-2", min: 0, max: 2, color: "#EF4444" },
    { label: "3-4", min: 3, max: 4, color: "#F97316" },
    { label: "5-6", min: 5, max: 6, color: "#F59E0B" },
    { label: "7-8", min: 7, max: 8, color: "#22C55E" },
    { label: "9-10", min: 9, max: 10, color: "#16A34A" },
  ];

  return buckets.map((bucket) => {

    const value = evaluated.filter((item) => {
      const score = item.score ?? 0;
      return (
        score >= bucket.min && score <= bucket.max
      );
    }).length;

    return {
      label: bucket.label,
      value,
      percent: pct(value, evaluated.length),
      color: bucket.color,
    };
  });
}

export interface MonthlyReputation {
  label: string;
  received: number;
  score: number;
}

/** O dia da avaliação; sem data (3 da carga antiga), o da reclamação. */
export function diaDaAvaliacao(item: Case) {
  return item.evaluatedAt ? diaNaOperacao(item.evaluatedAt) : item.createdAt;
}

/**
 * **A** conta da nota de um mês — a única (1.121).
 *
 * "Os cálculos da nota do RA de cada mês estão inconsistentes" (01/10/2026):
 * eram quatro contas — o Índice com as reclamações do mês, os Gráficos e o
 * Analytics com a avaliação no mês em que foi feita, mas cada um recortando
 * as avaliações de um jeito (o Analytics só via as de reclamações abertas
 * dentro do período). O mesmo mês saía com números diferentes conforme a
 * tela. Agora todas chamam esta:
 *
 * - **recebidas, respondidas e o tempo de resposta**: das reclamações
 *   abertas no mês ("das que chegaram, quantas respondi");
 * - **nota do consumidor, solução e voltaria**: das avaliações das
 *   reclamações **abertas no mês**, mesmo avaliadas depois (21/10/2026: "recebi
 *   uma reclamação não resolvida, está contabilizando para o mês da avaliação e
 *   não pro mês que a reclamação foi criada"). É a regra do portal; a de
 *   06/10, pela data da avaliação, caiu.
 *
 * `limites` recorta o mês quando o período começa ou termina no meio dele
 * ("30 dias", personalizado).
 */
export function contasDoMes(
  casos: Case[],
  mes: string,
  limites?: { inicio: string; fim: string }
): ReputationRaw {
  const dentro = (dia: string) => dia.slice(0, 7) === mes && (!limites || (dia >= limites.inicio && dia <= limites.fim));
  return getRawCounts(casos.filter((item) => dentro(item.createdAt)));
}

/**
 * A conta de um período que **não** é a janela oficial (out/2026).
 *
 * O pedido do Isaac: "existem meses que está contando outros para a nota
 * daquele mês em específico, precisa somente ter as avaliações daquele
 * mês". A Análise, num período de 30 dias, num trimestre ou num intervalo
 * escolhido, contava as reclamações abertas nele **com as avaliações que
 * vieram depois** — em abril/2026 eram 20 avaliações, 12 delas feitas em
 * outros meses, e a nota saía 8,4 onde as avaliações de abril davam 6,9.
 *
 * Aqui é a mesma regra de `contasDoMes`, para qualquer intervalo: tudo
 * das reclamações abertas no período, com a avaliação de cada uma, mesmo
 * feita depois (21/10/2026 — a regra de 06/10, pela data da avaliação, caiu).
 *
 * A janela oficial de 6 e 12 meses continua pela outra conta (as
 * reclamações abertas nela, com a avaliação de cada uma) — é a do portal,
 * provada contra o painel oficial. Ver `reputacaoDoPeriodo`.
 */
export function contasDoPeriodo(
  casos: Case[],
  inicio: string,
  fim: string
): ReputationRaw {
  const dentro = (dia: string) => dia >= inicio && dia <= fim;
  return getRawCounts(casos.filter((item) => dentro(item.createdAt)));
}

/** 6 e 12 meses são as janelas que o portal publica; o resto é acompanhamento. */
export function ehJanelaOficial(period: PeriodKey) {
  return period === "6m" || period === "12m";
}

/**
 * A nota de um período: as reclamações abertas nele, com a avaliação de
 * cada uma — a janela oficial e qualquer outro período, pela mesma regra.
 */
export function reputacaoDoPeriodo(
  casos: Case[],
  period: PeriodKey,
  inicio: string,
  fim: string
): ReputationSummary {
  if (ehJanelaOficial(period)) {
    return getReputation(casos.filter((item) => item.createdAt >= inicio && item.createdAt <= fim));
  }
  return scoreFrom(contasDoPeriodo(casos, inicio, fim));
}

/** Os meses de `inicio` a `fim`, "AAAA-MM". */
export function mesesEntre(inicio: string, fim: string): string[] {
  const meses: string[] = [];
  let [a, m] = inicio.split("-").map(Number);
  const ultimo = fim.slice(0, 7);
  while (meses.length < 240) {
    const chave = `${a}-${String(m).padStart(2, "0")}`;
    if (chave > ultimo) break;
    meses.push(chave);
    m += 1;
    if (m > 12) {
      m = 1;
      a += 1;
    }
  }
  return meses;
}

/**
 * A nota de cada mês (a conta de `contasDoMes`), do mais antigo ao mais novo.
 *
 * Sem `limites`, todos os meses que tiveram reclamação aberta ou avaliação
 * feita; com eles, os meses do período, recortados nas pontas.
 */
export function getReputationTrend(
  cases: Case[],
  limites?: { inicio: string; fim: string }
): MonthlyReputation[] {

  const meses = limites
    ? mesesEntre(limites.inicio, limites.fim)
    : [...new Set(cases.map((item) => item.createdAt.slice(0, 7)))].sort();

  const names = [
    "jan",
    "fev",
    "mar",
    "abr",
    "mai",
    "jun",
    "jul",
    "ago",
    "set",
    "out",
    "nov",
    "dez",
  ];

  return meses
    .map((month) => ({ month, raw: contasDoMes(cases, month, limites) }))
    /* Mês sem nada (nem reclamação, nem avaliação) não é ponto. */
    .filter(({ raw }) => raw.received > 0 || raw.evaluated > 0)
    .map(({ month, raw }) => ({
      label: `${
        names[Number(month.slice(5, 7)) - 1]
      }/${month.slice(2, 4)}`,
      received: raw.received,
      score: scoreFrom(raw).raScore,
    }));
}

export interface BacklogAlert {
  count: number;
  label: string;
  hint: string;
  tone: "danger" | "warning" | "info";
}

/**
 * `aberta` vem de quem chama (`isOpen`, em case.service — que importa
 * daqui, e importar de volta faria um ciclo). As duas primeiras contas são
 * urgência operacional: reclamação fechada sem resposta não pede ação, e
 * contada aqui fazia o Analytics discordar do Dashboard (07/10/2026).
 */
export function getBacklog(
  cases: Case[],
  aberta: (item: Case) => boolean = () => true
): BacklogAlert[] {

  const unanswered = cases.filter(
    (item) => aberta(item) && !respondida(item)
  ).length;

  const stale = cases.filter((item) => {
    if (!aberta(item) || respondida(item))
      return false;

    return item.createdAt < shift(hojeNaOperacao(), -7);
  }).length;

  const awaitingRating = cases.filter(
    (item) =>
      respondida(item) &&
      !item.evaluated
  ).length;

  return [
    {
      count: unanswered,
      label: "sem resposta",
      hint: "Ação imediata",
      tone: "danger",
    },
    {
      count: stale,
      label: "com mais de 7 dias",
      hint: "Risco de SLA",
      tone: "warning",
    },
    {
      count: awaitingRating,
      label: "aguardando avaliação",
      hint: "Impacto na nota",
      tone: "info",
    },
  ];
}

/**
 * Preto ou branco sobre uma cor, pelo que se lê melhor.
 *
 * As faixas da nota são cores de sinalização — vermelho para o pior,
 * verde-limão para o selo — e a etiqueta escrevia sempre em branco. Nas
 * duas faixas claras isso dava **1,98:1**: "RA1000" em branco sobre
 * limão é quase invisível, e sempre foi, nos dois temas. Não era defeito
 * do escuro; era defeito que o escuro fez aparecer numa auditoria.
 *
 * O corte é a luminância relativa da WCAG. Acima de 0,45 a cor é clara o
 * bastante para pedir texto escuro; abaixo, texto claro. É o mesmo
 * cálculo que decide contraste, aplicado uma vez em vez de escolhido a
 * olho para cada cor.
 */
export function textoSobre(cor: string) {

  const hex = cor.replace("#", "");

  const canal = (i: number) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928
      ? v / 12.92
      : Math.pow((v + 0.055) / 1.055, 2.4);
  };

  const luminancia =
    0.2126 * canal(0) +
    0.7152 * canal(2) +
    0.0722 * canal(4);

  return luminancia > 0.45 ? "#18181B" : "#FFFFFF";
}

/**
 * O caminho até uma nota **específica** — não uma faixa.
 *
 * `evaluationsToReach` responde por faixa: "Ótimo" quer dizer 8,0, e a
 * pessoa que quer 9,0 fica sem resposta. O Isaac pediu a pergunta
 * exata: "quantas avaliações ou respostas de reclamações preciso para
 * alcançar nota de reputação 9.0".
 *
 * E são **duas** alavancas, não uma. Responder as pendentes move o
 * índice de resposta, que tem peso 2 na fórmula e é o item mais barato
 * de mexer — não depende de o consumidor voltar. Avaliar move a nota
 * média (peso 3), o índice de solução (peso 3) e o de novo negócio
 * (peso 2), mas depende de alguém avaliar.
 *
 * Por isso a resposta vem em três partes:
 *
 *  - `soRespondendo` — a nota que sai de responder tudo que está
 *    pendente, sem nenhuma avaliação nova. É o que dá para fazer hoje,
 *    sozinho.
 *  - `avaliacoesDepoisDeResponder` — quantas avaliações nota 10 faltam
 *    **depois** disso.
 *  - `avaliacoesSemResponder` — quantas faltariam sem mexer nas
 *    pendentes, para mostrar o preço de não responder.
 *
 * Ver `evaluationsToReach` para o teto: não dá para pedir mais
 * avaliações do que há reclamações sem avaliação no período.
 */
export interface CaminhoParaNota {
  alvo: number;
  atual: number;
  /** A nota de hoje sem arredondar — a que o índice dá de fato. */
  atualExato: number;

  /** Já está lá — nada a fazer. */
  jaAlcancada: boolean;

  pendentes: number;
  soRespondendo: number;
  soRespondendoExato: number;

  /** Responder tudo já basta? */
  respondendoBasta: boolean;

  avaliacoesDepoisDeResponder: SimulationTarget;
  avaliacoesSemResponder: SimulationTarget;
}

export function caminhoParaNota(
  base: ReputationRaw,
  alvo: number
): CaminhoParaNota {

  const atual = scoreFrom(base).raScore;
  const atualExato = scoreFrom(base).raScoreExato;

  const pendentes = pendingAnswers(base);

  /** A faixa sintética que representa a nota pedida. */
  const faixa: ScoreBand = {
    label: `Nota ${ptBR(alvo)}`,
    range: `≥ ${ptBR(alvo)}`,
    color: "#7C3AED",
    min: alvo,
  };

  const respondendoTudo = simulate(base, {
    ...cenarioVazio(),
    answerPending: pendentes,
  });

  const soRespondendo = scoreFrom(respondendoTudo).raScore;
  const soRespondendoExato = scoreFrom(respondendoTudo).raScoreExato;

  return {
    alvo,
    atual,
    atualExato,
    soRespondendoExato,
    jaAlcancada: atual >= alvo,
    pendentes,
    soRespondendo,
    respondendoBasta: soRespondendo >= alvo,

    avaliacoesDepoisDeResponder: evaluationsToReach(
      respondendoTudo,
      faixa
    ),

    avaliacoesSemResponder: evaluationsToReach(
      base,
      faixa
    ),
  };
}

/** Cenário sem nenhuma mudança — a base para simular uma coisa só. */
function cenarioVazio(): SimulationInput {
  return {
    answerPending: 0,
    addAnswered: 0,
    addUnanswered: 0,
    ratings: {},
    resolved: null,
    wouldReturn: null,
    removed: [],
  };
}
