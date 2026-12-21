/**
 * NPS — encerramento do ciclo de feedback.
 *
 * O processo inteiro vive aqui, em dados: segmentos, SLA, os sete tipos
 * de tratativa e os status finais de cada um. Espalhar isso pelas telas
 * faria a regra divergir da documentação na primeira mudança.
 *
 * **Não é Reclame Aqui.** A pesquisa é nossa, dentro do portal, e traz o
 * contato do cliente — é o que permite agir antes de virar cancelamento
 * ou reclamação pública.
 */

import { ehFalaDoCliente } from "@/lib/models/conversa";

export type NpsSegment =
  | "Detrator"
  | "Passivo"
  | "Promotor";

export interface SegmentRule {
  label: NpsSegment;
  min: number;
  max: number;
  /** Prazo do primeiro contato, em **horas úteis**. */
  slaHoursUteis: number;
  color: string;
  hint: string;
}

/**
 * Faixas e SLA de primeiro contato, como no guia.
 *
 * O prazo do Promotor é longo de propósito: ali o objetivo é aproveitar
 * o sentimento positivo, não socorrer ninguém.
 */
export const SEGMENTS: SegmentRule[] = [
  {
    label: "Detrator",
    min: 0,
    max: 6,
    slaHoursUteis: 24,
    color: "#EF4444",
    hint: "Risco de cancelamento e de falar mal no mercado. Socorrer primeiro.",
  },
  {
    label: "Passivo",
    min: 7,
    max: 8,
    slaHoursUteis: 48,
    color: "#F59E0B",
    hint: "Satisfeito sem entusiasmo — costuma ser onde mora a sugestão útil.",
  },
  {
    label: "Promotor",
    min: 9,
    max: 10,
    slaHoursUteis: 7 * 24,
    color: "#22C55E",
    hint: "Base para review pública, depoimento e indicação.",
  },
];

export function segmentOf(score: number): SegmentRule {
  return (
    SEGMENTS.find(
      (s) => score >= s.min && score <= s.max
    ) ?? SEGMENTS[0]
  );
}

/* ============================================================
   OS SETE TIPOS DE TRATATIVA
============================================================ */

export type NpsKind =
  | "Reclamação"
  | "Sugestão"
  | "Elogio"
  | "Engano"
  | "Erro no Sistema"
  | "Erro Processual"
  | "Falta de Retorno";

export const STATUS_NOVO = "Novo";
export const STATUS_EM_TRATATIVA = "Em tratativa";
export const STATUS_AGUARDANDO =
  "[Aguardando Resposta]";

/**
 * Promotor calado — nota 9 ou 10, sem uma palavra escrita.
 *
 * Entra na base (o NPS precisa dele para estar certo) mas não abre
 * ciclo: são ~790 respostas por mês vindas do Wootric, e abrir tratativa
 * individual para cada nota 10 muda enterraria os detratores no meio da
 * fila. O rótulo diz exatamente isso, em vez de fingir um encerramento
 * que ninguém trabalhou.
 */
export const STATUS_SEM_TRATATIVA =
  "[Encerrado] Sem tratativa";

export interface KindRule {
  label: NpsKind;
  emoji: string;
  color: string;
  /** O que fazer, resumido do guia. */
  acao: string;
  /** Status finais aceitos para este tipo. */
  finais: string[];
  /**
   * Exige o cliente confirmar que resolveu antes de encerrar como
   * resolvido. Sem isso o loop fica em `[Aguardando Resposta]`.
   */
  exigeConfirmacao: boolean;
  /** Prazo próprio, quando o guia define um diferente do segmento. */
  prazoProprioHoras?: number;
}

export const KINDS: KindRule[] = [
  {
    label: "Reclamação",
    emoji: "🔴",
    color: "#EF4444",
    acao: "Contatar dentro do SLA do segmento, registrar a causa raiz e confirmar com o cliente antes de encerrar.",
    finais: [
      "[Encerrado] Resolvido",
      "[Aguardando Resposta]",
      "[Encerrado] Sem Retorno",
    ],
    exigeConfirmacao: true,
  },
  {
    label: "Sugestão",
    emoji: "🟡",
    color: "#F59E0B",
    acao: "Contatar em até 48 h úteis, registrar, classificar e enviar link de acompanhamento.",
    finais: ["[Encerrado] Sugestão Registrada"],
    exigeConfirmacao: false,
    prazoProprioHoras: 48,
  },
  {
    label: "Elogio",
    emoji: "🟢",
    color: "#22C55E",
    acao: "Agradecer em até 72 h. Sendo Promotor, direcionar para review pública, depoimento e indicação.",
    finais: ["[Encerrado] Elogio"],
    exigeConfirmacao: false,
    prazoProprioHoras: 72,
  },
  {
    label: "Engano",
    emoji: "⚪",
    color: "#A1A1AA",
    acao: "Atualizar o registro para controle interno e agradecer, se couber.",
    finais: ["[Encerrado] Engano"],
    exigeConfirmacao: false,
  },
  {
    label: "Erro no Sistema",
    emoji: "🔵",
    color: "#3B82F6",
    acao: "Encaminhar ao time técnico com prioridade proporcional ao segmento, manter o cliente informado e reenviar a pergunta de satisfação após a correção.",
    finais: [
      "[Encerrado] Resolvido",
      "[Aguardando Resposta]",
      "[Encerrado] Sem Retorno",
    ],
    exigeConfirmacao: true,
  },
  {
    label: "Erro Processual",
    emoji: "⚪",
    color: "#8B5CF6",
    acao: "Identificar o processo que falhou, comunicar o time responsável e reverter com o cliente. Gera revisão de processo automaticamente.",
    finais: ["[Encerrado] Resolvido"],
    exigeConfirmacao: false,
  },
  {
    label: "Falta de Retorno",
    emoji: "⚪",
    color: "#71717A",
    acao: "Mínimo de 5 tentativas em até 7 dias (e-mail, telefone, WhatsApp), registrando cada uma.",
    finais: ["[Encerrado] Sem Retorno"],
    exigeConfirmacao: false,
  },
];

export function kindRule(kind?: string | null) {
  return KINDS.find((k) => k.label === kind);
}

/* ============================================================
   OS TIPOS COMO CADASTRO
============================================================ */

/**
 * Um tipo de tratativa, vindo do banco.
 *
 * `KINDS` acima continua existindo como **semente**: é o que a
 * aplicação usa antes de qualquer cadastro e no modo demonstração. A
 * tela lê daqui.
 */
export interface NpsKindOption {
  id: string;
  name: string;
  emoji: string;
  color: string;
  action: string;
  requiresConfirmation: boolean;
  requiresRootCause: boolean;
  opensProcessReview: boolean;
  ownDeadlineHours?: number;
  order: number;
  active: boolean;
}

/** Quais tipos exigem causa raiz, na versão fixa do guia. */
const EXIGEM_CAUSA = [
  "Reclamação",
  "Erro no Sistema",
  "Erro Processual",
];

/** Os sete do guia, no formato do cadastro. */
export const TIPOS_PADRAO: NpsKindOption[] = KINDS.map(
  (k, i) => ({
    id: `padrao-tipo-${i}`,
    name: k.label,
    emoji: k.emoji,
    color: k.color,
    action: k.acao,
    requiresConfirmation: k.exigeConfirmacao,
    requiresRootCause: EXIGEM_CAUSA.includes(k.label),
    opensProcessReview: k.label === "Erro Processual",
    ownDeadlineHours: k.prazoProprioHoras,
    order: i,
    active: true,
  })
);

export function tipoPorNome(
  tipos: NpsKindOption[],
  nome?: string | null
) {
  return tipos.find((t) => t.name === nome);
}

/** Todo status que a tela pode exibir, na ordem do fluxo. */
export const ALL_STATUS = [
  STATUS_NOVO,
  STATUS_EM_TRATATIVA,
  STATUS_AGUARDANDO,
  "[Encerrado] Resolvido",
  "[Encerrado] Sugestão Registrada",
  "[Encerrado] Elogio",
  "[Encerrado] Engano",
  "[Encerrado] Sem Retorno",
  STATUS_SEM_TRATATIVA,
];

export function isEncerrado(status: string) {
  return status.startsWith("[Encerrado]");
}

/**
 * O cliente respondeu ao nosso contato (26/10/2026) — "[NPS] N° Detratores
 * respondentes". Qualquer um destes: uma tentativa marcada "respondeu" (à
 * mão ou pela IA, lendo a conversa do WhatsApp), o "Falei com o cliente"
 * (pós-contato) ou o encerramento com retorno. Encerrar "Sem retorno" ou
 * "Sem tratativa" não conta.
 */
export function clienteRespondeu(item: {
  status: string;
  postContactAt?: string | Date | null;
  attempts?: { resultado?: string | null }[];
}) {
  if ((item.attempts ?? []).some((a) => a.resultado === "respondeu")) return true;
  if (item.postContactAt) return true;
  return isEncerrado(item.status) && !/sem retorno|sem tratativa/i.test(item.status);
}

/**
 * Quando o cliente respondeu ao nosso contato: a primeira tentativa marcada
 * "respondeu", senão o "Falei com o cliente", senão o encerramento com
 * retorno. `undefined` quando não respondeu. É a data que põe a resposta
 * num período — não a da pesquisa (26/10/2026: "o importante é a data que
 * foi realizado o contato").
 */
export function quandoRespondeu(item: {
  status: string;
  postContactAt?: string | null;
  closedAt?: string | null;
  attempts?: { resultado?: string | null; createdAt: string }[];
}): string | undefined {
  const tentativa = (item.attempts ?? [])
    .filter((a) => a.resultado === "respondeu")
    .map((a) => a.createdAt)
    .sort()[0];
  if (tentativa) return tentativa;
  if (item.postContactAt) return item.postContactAt;
  if (isEncerrado(item.status) && !/sem retorno|sem tratativa/i.test(item.status)) return item.closedAt ?? undefined;
  return undefined;
}

/**
 * As tentativas que a conversa mostra respondidas: as que estavam esperando
 * (ou já "sem retorno") e têm mensagem do cliente depois delas. Usado pela
 * IA do dia, que lê a conversa guardada do WhatsApp.
 */
/**
 * A nota que a ficha grava quando alguém desfaz "o cliente respondeu"
 * (21/12/2026). Com ela no ciclo, a IA do dia para de marcar "respondeu"
 * sozinha ali — a correção de quem atende vence a leitura da conversa.
 */
export const INICIO_DA_NOTA_DE_RESPONDEU_DESFEITO = "Desfez \"o cliente respondeu\"";

export function tentativasRespondidas(
  tentativas: { id: string; resultado: string; createdAt: Date }[],
  mensagens: { de: string; em: Date | null; texto?: string | null }[]
): string[] {
  /* Só fala de verdade: o robô do restaurante não é resposta do cliente (17/12/2026). */
  const doCliente = mensagens.filter((m) => m.de !== "nos" && m.em && ehFalaDoCliente({ de: "cliente", texto: m.texto })).map((m) => m.em!.getTime());
  if (!doCliente.length) return [];
  const ultima = Math.max(...doCliente);
  return tentativas
    .filter((t) => t.resultado !== "respondeu" && t.createdAt.getTime() <= ultima)
    .map((t) => t.id);
}

/**
 * Os degraus que dá para subir e descer sem checklist.
 *
 * O ciclo do NPS tem duas metades. Esta é a de andamento — trocar entre
 * elas é registro de onde a tratativa está, e não conclusão de nada.
 *
 * **Encerrar não entra.** Os status finais dependem do tipo e do
 * checklist do guia (`podeEncerrar`), e alguns exigem o cliente ter
 * confirmado. Um botão "avançar" que atravessasse essa fronteira
 * produziria encerramento sem lastro — que é o oposto do que o
 * indicador de resolução precisa medir.
 */
export const FLUXO_EM_ANDAMENTO = [
  STATUS_NOVO,
  STATUS_EM_TRATATIVA,
  STATUS_AGUARDANDO,
];

/* ============================================================
   AS ETAPAS COMO CADASTRO
============================================================ */

/**
 * Uma etapa do quadro de NPS, vinda do banco.
 *
 * O `final` é o que a pessoa marca na tela. O que o resto da aplicação
 * lê é o **prefixo do nome** — ver `PREFIXO_ENCERRADO` abaixo.
 */
export interface NpsStageOption {
  id: string;
  name: string;
  description?: string;
  color: string;
  order: number;
  active: boolean;
  final: boolean;
  /** Tipos que aceitam esta etapa como final. Vazio = todos. */
  kinds: string[];
}

/**
 * O prefixo **é** o mecanismo de encerramento.
 *
 * `isEncerrado()` é função pura sobre o texto do status, e é ela que
 * tira o ciclo da fila, carimba `closedAt` e alimenta o indicador de
 * resolução. Ela roda em lugares que não têm banco à mão: o cartão do
 * quadro, o filtro da tela, a fila da extensão.
 *
 * Fazer a etapa nova "dizer se encerra" por uma coluna do banco criaria
 * duas verdades — e a que perde é sempre a que não está no texto do
 * status já gravado em 789 respostas. Então a gravação **normaliza o
 * nome**: marcou "encerra o ciclo", o nome ganha o prefixo; desmarcou,
 * perde. Uma verdade só, e a antiga.
 */
export const PREFIXO_ENCERRADO = "[Encerrado] ";

/**
 * O nome que a etapa terá de fato, dado o que se marcou.
 *
 * Idempotente de propósito: gravar duas vezes não vira
 * "[Encerrado] [Encerrado] Resolvido".
 */
export function nomeDeEtapa(
  nome: string,
  final: boolean
) {

  const limpo = nome
    .trim()
    .replace(/^(\[Encerrado\]\s*)+/i, "")
    .trim();

  return final ? `${PREFIXO_ENCERRADO}${limpo}` : limpo;
}

/** O rótulo sem o prefixo — o que a tela mostra na coluna. */
export function rotuloDeEtapa(nome: string) {
  /* E os colchetes em volta do nome (04/11/2026): "[Aguardando Resposta]" é o cadastro; na tela, Aguardando Resposta. */
  return nome.replace(/^\[Encerrado\]\s*/i, "").trim().replace(/^\[(.*)\]$/, "$1");
}

const CORES_PADRAO: Record<string, string> = {
  [STATUS_NOVO]: "#DC2626",
  [STATUS_EM_TRATATIVA]: "#F9A11B",
  [STATUS_AGUARDANDO]: "#7B3FBF",
};

/**
 * Quem aceita cada final, na versão fixa do guia.
 *
 * Sai de `KINDS[].finais`, invertido: lá cada tipo lista seus finais,
 * aqui cada final lista seus tipos. A relação é a mesma; o lado que
 * guarda mudou porque é a **etapa** que se cria numa tela nova, e quem
 * a cria precisa dizer ali mesmo quem pode chegar nela — senão ela
 * nasce inalcançável.
 */
function tiposQueAceitam(status: string) {
  return KINDS.filter((k) =>
    k.finais.includes(status)
  ).map((k) => k.label as string);
}

/** As nove etapas do guia, no formato do cadastro. */
export const ETAPAS_PADRAO: NpsStageOption[] =
  ALL_STATUS.map((nome, i) => {

    const final = isEncerrado(nome);

    return {
      id: `padrao-etapa-${i}`,
      name: nome,
      color: CORES_PADRAO[nome] ?? "#71717A",
      order: i,
      active: true,
      final,

      /**
       * "[Encerrado] Sem tratativa" não é de tipo nenhum.
       *
       * É onde o promotor calado nasce — a importação o grava direto,
       * sem passar por classificação. Ficando com a lista vazia, ele
       * vale para todos, que é o que mantém a tela coerente com o que
       * a base já tem.
       */
      kinds: final ? tiposQueAceitam(nome) : [],
    };
  });

/** As etapas de andamento, na ordem — a escada que se sobe e desce. */
export function emAndamento(etapas: NpsStageOption[]) {
  return etapas
    .filter((e) => e.active && !e.final)
    .sort((a, b) => a.order - b.order);
}

/** As etapas finais que um tipo aceita. Sem tipo, todas as finais. */
export function finaisDoTipo(
  etapas: NpsStageOption[],
  tipo?: string | null
) {
  return etapas
    .filter(
      (e) =>
        e.active &&
        e.final &&
        (e.kinds.length === 0 ||
          (tipo ? e.kinds.includes(tipo) : true))
    )
    .sort((a, b) => a.order - b.order);
}

/* ============================================================
   CAUSA RAIZ
============================================================ */

export interface RootCauseOption {
  id: string;
  name: string;
  description?: string;
  order: number;
  active: boolean;
  /** A área que resolve e o prazo interno dela (Fase 27). */
  area?: string;
  prazoHoras?: number;
  /** As palavras que a sugestão pelo texto procura. */
  palavras?: string[];
}

/**
 * Os valores de partida.
 *
 * A lista virou cadastro (`NpsRootCause`) para a operação acrescentar
 * causa sem esperar deploy. Estes nomes continuam aqui como semente do
 * banco vazio e como resposta do modo demonstração — mas a tela lê do
 * cadastro, não daqui.
 *
 * Continua sendo **lista fechada**, e não texto livre: causa raiz existe
 * para ver tendência, e "cobrança"/"Cobrança"/"cobranca" viram três
 * problemas diferentes num campo aberto.
 */
export const ROOT_CAUSES = [
  "Bug",
  "Cobrança",
  "Atendimento",
  "Expectativa não atendida",
  "Logística",
  "Implantação",
  "Usabilidade",
  "Preço",
  "Outro",
];

/* ============================================================
   RÉGUA DE HUMOR — O DEPOIS
============================================================ */

/**
 * Como o cliente ficou **depois** do contato.
 *
 * A nota do NPS é de antes: mede o estado em que a pessoa respondeu a
 * pesquisa, e não pode ser reescrita — é ela que compõe o indicador.
 * Sobrescrevê-la depois de uma ligação bem-sucedida maquiaria o NPS.
 *
 * A régua mede outra coisa: se o atendimento moveu a agulha. Um
 * Detrator que continua nota 3 mas sai da conversa em 4 na régua é uma
 * recuperação; um que sai em 1 é um cancelamento a caminho. É a
 * diferença entre saber *que* o cliente estava insatisfeito e saber se
 * a operação conseguiu fazer alguma coisa a respeito.
 */
export interface MoodStep {
  value: number;
  emoji: string;
  label: string;
  color: string;
  hint: string;
}

export const MOODS: MoodStep[] = [
  {
    value: 1,
    emoji: "😡",
    label: "Irritado",
    color: "#DC2626",
    hint: "Saiu do contato pior do que entrou. Escalar.",
  },
  {
    value: 2,
    emoji: "🙁",
    label: "Insatisfeito",
    color: "#F97316",
    hint: "Ouviu, mas não comprou a solução.",
  },
  {
    value: 3,
    emoji: "😐",
    label: "Neutro",
    color: "#A1A1AA",
    hint: "Resolveu sem encantar. Não vira defensor.",
  },
  {
    value: 4,
    emoji: "🙂",
    label: "Satisfeito",
    color: "#22C55E",
    hint: "Recuperado. Vale pedir a reavaliação.",
  },
  {
    value: 5,
    emoji: "🤩",
    label: "Encantado",
    color: "#7B3FBF",
    hint: "Virou promotor no contato — pedir review e indicação.",
  },
];

export function moodOf(value?: number | null) {
  return MOODS.find((m) => m.value === value);
}

/* ============================================================
   REGRAS DE PRAZO E ABANDONO
============================================================ */

/** Tentativas mínimas antes de encerrar por falta de retorno. */
export const TENTATIVAS_MINIMAS = 3;

/**
 * "Falta de Retorno" pede mais: "mínimo de 5 tentativas de contato em
 * até 7 dias (e-mail, telefone, WhatsApp)". A Reclamação fica nas 3 do
 * guia. O texto do tipo no cadastro é da operação; a regra mora aqui.
 */
export const TENTATIVAS_FALTA_DE_RETORNO = 5;

export function tentativasMinimas(kind?: string | null) {
  return kind === "Falta de Retorno" ? TENTATIVAS_FALTA_DE_RETORNO : TENTATIVAS_MINIMAS;
}

/** Janela para as três tentativas. */
export const JANELA_TENTATIVAS_DIAS = 7;

/** Sem qualquer resposta do cliente, encerra sozinho. */
export const ABANDONO_DIAS = 30;

/**
 * Como chamar o cliente na tela.
 *
 * O nome quando alguém o escreveu; o identificador do Wootric quando
 * não. **Nunca inventa**: transformar "deliciasdatoca9" em "Delicias Da
 * Toca" produziria um nome plausível e falso numa tela onde alguém vai
 * ligar para a pessoa e chamá-la por ele.
 */
export function nomeDoCliente(item: {
  customerName?: string;
  customer: string;
}) {
  return item.customerName?.trim() || item.customer;
}

/** O identificador só aparece como legenda quando há nome de verdade. */
export function temNomeProprio(item: {
  customerName?: string;
}) {
  return Boolean(item.customerName?.trim());
}

export interface NpsResponseView {
  id: string;
  score: number;
  comment: string;
  respondedAt: string;

  /** O handle do Wootric — o pedaço do e-mail antes do @. */
  customer: string;

  /**
   * O nome do cliente, quando alguém o escreveu.
   *
   * Separado de `customer` porque são coisas diferentes: aquele é
   * identificador vindo do Wootric, este é nome de gente. Confundir os
   * dois é o que fazia a tela chamar o cliente de "esphirrasdeliveryjp".
   */
  customerName?: string;

  email?: string;
  phone?: string;
  company?: string;
  establishmentId?: string;

  kind?: string;
  rootCause?: string;
  status: string;
  owner?: string;

  firstContactDueAt: string;
  firstContactAt?: string;
  confirmedAt?: string;
  closedAt?: string;
  outcome?: string;

  reviewAsked: boolean;
  testimonialAsked: boolean;
  referralAsked: boolean;

  /**
   * O resultado das três ações do promotor.
   *
   * Pedir é metade; o guia mede o que voltou — "Nº de indicações" e
   * "Nº de avaliações no Google". Vazio é "ainda não se sabe", e não
   * "não": o promotor que ainda não publicou não é um promotor que
   * recusou.
   */
  reviewFeita?: boolean;
  aceitaCase?: boolean;
  indicacoes?: number;

  /** A avaliação do Google que este promotor publicou, quando ligada. */
  avaliacaoGoogle?: { estrelas: number; publicadaEm: string };

  /** "Manual" ou "Wootric". */
  source: string;
  externalId?: string;

  /**
   * O id da conta, como o Wootric manda — o mesmo `externalId` do
   * cadastro de estabelecimentos. É por ele que a resposta encontra o
   * restaurante quando ninguém fez o vínculo à mão.
   */
  externalCompanyId?: string;

  /**
   * O cliente falou em cancelar — a conta precisa de retenção.
   *
   * O mesmo campo da reclamação. No NPS o aviso chega antes: um
   * detrator escreve "vou cancelar" na pesquisa semanas antes de
   * qualquer reclamação pública, e a frase ficava presa no comentário.
   */
  churnRisk: boolean;

  /** Pós-contato: ver MOODS acima. */
  moodAfter?: number;
  resolvedAfter?: boolean;
  postContactNote?: string;
  postContactAt?: string;
  postContactBy?: string;

  attempts: NpsAttemptView[];

  /**
   * As anotações escritas no painel do **Wootric**.
   *
   * Texto puro, sem autor e sem data: é tudo que a API devolve. Vêm
   * na mesma chamada que busca as respostas, então lê-las não custa
   * requisição — e sem elas a ficha dizia "nenhuma tentativa
   * registrada" sobre um ciclo em que alguém já tinha ligado.
   *
   * Reescritas a cada importação: a origem é o Wootric.
   */
  wootricNotes: string[];

  /** As anotações escritas aqui, com autor e data. */
  notes: NpsNoteView[];

  /** O encerramento devolvido ao Wootric: a nota, a conclusão e o que foi recusado. */
  wootricNotaEm?: string;
  wootricConcluidoEm?: string;
  wootricErro?: string;
}

export interface NpsNoteView {
  id: string;
  body: string;
  actor: string;
  createdAt: string;
}

export interface NpsAttemptView {
  id: string;
  channel: string;
  note: string;
  actor: string;
  createdAt: string;
  /**
   * "aguardando" nas primeiras 2 horas (ver ESPERA_DO_RETORNO_MIN) e
   * "sem-resposta" depois de marcada. Ausente é "sem-resposta": as de
   * antes da regra já eram "tentei, sem sucesso".
   */
  resultado?: "aguardando" | "sem-resposta" | "respondeu";
}

export const CHANNELS = [
  "E-mail",
  "Telefone",
  "WhatsApp",
];

/**
 * O que costuma acontecer numa tentativa, por canal — os atalhos do
 * "O que aconteceu" (out/2026).
 *
 * A descrição é obrigatória porque é ela que sustenta o encerramento
 * por falta de retorno. Mas, sem atalho, das 118 tentativas gravadas
 * até 06/10, 33 diziam só "." e 72 "não tive retorno" ou "tentativa de
 * contato feita" — o campo virou pedágio. Um clique agora registra o
 * fato de verdade (caixa postal, número errado, mensagem não entregue).
 */
export const OCORRENCIAS_DA_TENTATIVA: Record<string, string[]> = {
  "E-mail": ["E-mail enviado, sem resposta", "E-mail voltou — endereço inválido"],
  Telefone: ["Não atendeu", "Caixa postal", "Número errado ou inexistente", "Pediu para ligar mais tarde"],
  WhatsApp: ["Mensagem enviada, sem resposta", "Visualizou e não respondeu", "Mensagem não entregue", "Número sem WhatsApp"],
};

/** Tem ao menos uma letra ou um número — "." e "-" não descrevem nada. */
export function temConteudo(texto: string | null | undefined) {
  return /[\p{L}\p{N}]/u.test(texto ?? "");
}
