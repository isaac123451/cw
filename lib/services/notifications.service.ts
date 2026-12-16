import { papelDaEtapa } from "@/lib/services/case.service";
import {
  Case,
  descreverFaltas,
  faltaNoCadastro,
  type FaltaNoCadastro,
} from "@/lib/models/case";
import { AgendaTask } from "@/lib/models/agenda";
import { CaseMovement } from "@/lib/models/movement";
import { GoogleEvent } from "@/lib/models/google";

import { hojeNaOperacao } from "@/lib/services/reputation.service";
import { lateMovements } from "@/lib/services/movement.service";
import { descreverMinutosUteis, minutosUteisEntre, type Expediente } from "@/lib/services/horasUteis";

/** Quantos minutos úteis sem leitura fazem o vigia "parado". */
/** Quantos minutos úteis sem buscar telefone no portal fazem os telefones do NPS "parados" (16/12/2026). */
export const TELEFONES_PARADOS_MIN = 120;
export const VIGIA_PARADO_MIN = 120;
import { caseHref, isOpen, isReclameAqui, isSocial, rotuloDoCaso, semRespostaPublica } from "@/lib/services/case.service";
import type { FrenteDaJanela } from "@/lib/models/janelas";
import type { NpsResponseView } from "@/lib/models/nps";
import type { SlaRule } from "@/lib/models/sla";
import { avisosDeAbertura } from "@/lib/models/aberturaDoAgente";
import { summarize } from "@/lib/services/nps.service";
import { slaStatus } from "@/lib/services/sla.service";
import { diaNaOperacao } from "@/lib/services/reputation.service";
import { pluralDe } from "@/lib/plural";
import { situacaoDaExtensao, type ExtensaoVista } from "@/lib/models/versaoDaExtensao";

export type NotificationTone =
  | "danger"
  | "warning"
  | "info";

export interface Notification {
  id: string;
  tone: NotificationTone;
  title: string;
  detail: string;
  href: string;
  /** Quantidade agrupada, quando o alerta resume vários itens. */
  count?: number;
  /** A frente, para o sino agrupar. */
  frente?: FrenteDoAviso;
  /** Quando o aviso aponta para um caso só: abre direto na mini-janela. */
  janela?: { frente: FrenteDaJanela; ref: string; titulo: string };
  /** E esse caso é do Reclame Aqui: a página pública e a área da empresa ao lado. */
  ra?: { protocol: string; raUrl?: string };
}

export type FrenteDoAviso = "reclame-aqui" | "redes" | "nps" | "google" | "agenda" | "operacao";

export const ROTULO_DA_FRENTE_DO_AVISO: Record<FrenteDoAviso, string> = {
  "reclame-aqui": "Reclame Aqui",
  redes: "Redes Sociais",
  nps: "NPS",
  google: "Google",
  agenda: "Agenda",
  operacao: "Operação",
};

/**
 * O que o sino passou a olhar além do Reclame Aqui e da agenda (Fase 11).
 *
 * Todos opcionais: a extensão chama sem eles e continua recebendo o que
 * recebia. Cada um usa a conta da própria tela — o sino não pode dizer
 * 160 atrasados no NPS enquanto a tela diz 158.
 */
export interface FontesDoSino {
  nps?: NpsResponseView[];
  avaliacoesGoogle?: { id: string; status: string; classificacao: string; respondidaEm?: string | null; autor?: string }[];
  regras?: SlaRule[];
  agora?: Date;
  /** Propostas de categoria da IA esperando decisão (só chega para administrador). */
  propostasDeCategoria?: number;
  /** A última leitura do vigia (o painel do portal), em ISO (05/11/2026). */
  vigiaLeuEm?: string | null;
  /** A última versão da extensão vista para a pessoa e a da plataforma (12/11/2026). */
  extensao?: { vista: ExtensaoVista | null; plataforma: string };
  /** Quem está na sessão (o nome), para "Caso novo para você" (13/11/2026). */
  eu?: string;
  /** Os telefones do NPS pelo portal: a última busca e quantas respostas esperam (16/12/2026). */
  telefonesNps?: { ultimaBusca: string | null; esperando: number; maisAntiga: string | null } | null;
}

export interface NotificationPrefs {
  semResposta: boolean;
  replica: boolean;
  naoResolvido: boolean;
  movimentacao: boolean;
  agenda: boolean;
  cadastroIncompleto: boolean;
}

export const defaultPrefs: NotificationPrefs = {
  semResposta: true,
  replica: true,
  naoResolvido: true,
  movimentacao: true,
  agenda: true,
  cadastroIncompleto: true,
};

export const prefLabels: Record<
  keyof NotificationPrefs,
  { label: string; hint: string }
> = {
  semResposta: {
    label: "Reclamações sem resposta",
    hint: "Avisa quando existem casos ainda não respondidos no portal — é o único item da nota que depende só de nós.",
  },
  replica: {
    label: "Réplicas do consumidor",
    hint: "Avisa quando o consumidor treplicou e a empresa precisa responder de novo.",
  },
  naoResolvido: {
    label: "Avaliações negativas",
    hint: "Avisa quando uma reclamação é avaliada como não resolvida.",
  },
  movimentacao: {
    label: "Movimentações atrasadas",
    hint: "Avisa quando uma área interna (ou o cliente) passou do prazo de retorno de um caso encaminhado.",
  },
  agenda: {
    label: "Atividades da agenda",
    hint: "Avisa sobre atividades vencidas e as que vencem hoje.",
  },
  cadastroIncompleto: {
    label: "Reclamações com dados do consumidor incompletos",
    hint: "Avisa quando uma reclamação do Reclame Aqui está sem nome, telefone ou e-mail, ou CPF/CNPJ — o caso das que o vigia traz da página pública, onde esses dados não aparecem.",
  },
};

/**
 * A assinatura de um aviso: muda quando o que ele diz muda.
 *
 * "Visto" vale para esta assinatura — ver "3 sem resposta" e marcar como
 * visto não esconde o "4 sem resposta" de amanhã.
 */
export function assinaturaDoAviso(n: Pick<Notification, "id" | "count" | "title">) {
  return `${n.id}:${n.count ?? ""}:${n.title}`;
}

/** Diferença em dias entre duas datas ISO. */
function daysBetween(from: string, to: string) {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) -
      Date.parse(`${from}T00:00:00Z`)) /
      86400000
  );
}

/**
 * Alertas derivados dos dados reais.
 *
 * Não existe tabela de notificação: o que importa para a operação já
 * está nos casos e na agenda, e inventar um feed paralelo só criaria
 * uma segunda verdade para manter sincronizada.
 */
export function buildNotifications(
  cases: Case[],
  tasks: AgendaTask[],
  prefs: NotificationPrefs = defaultPrefs,
  owner?: string,
  movements: CaseMovement[] = [],
  googleEvents: GoogleEvent[] = [],
  /**
   * O expediente configurado em Processos e SLA. Sem ele, o atraso das
   * áreas era contado pelo padrão (08h–18h) e não pelo horário da
   * operação: um retorno que vence às 18h num expediente até 17h aparecia
   * em dia.
   */
  expediente?: Expediente,
  fontes: FontesDoSino = {}
): Notification[] {

  const list: Notification[] = [];

  const hoje = hojeNaOperacao();

  if (prefs.semResposta) {

    /* Aberta e sem resposta pública — a conta do menu, do Meu dia e da extensão (out/2026). Era só a coluna "Novo". */
    const semResposta = cases.filter(
      semRespostaPublica
    );

    if (semResposta.length > 0) {

      // O mais antigo é o que mais pesa: define a urgência do alerta.
      const antigo = [...semResposta].sort((a, b) =>
        a.createdAt.localeCompare(b.createdAt)
      )[0];

      const dias = daysBetween(antigo.createdAt, hoje);

      list.push({
        id: "sem-resposta",
        tone: dias > 5 ? "danger" : "warning",
        title: `${semResposta.length} ${pluralDe(semResposta.length, "reclamação", "reclamações")} sem resposta`,
        detail:
          dias > 0
            ? `A mais antiga está parada há ${dias} ${pluralDe(dias, "dia", "dias")}.`
            : "Registradas hoje, ainda sem resposta pública.",
        href: "/reclame-aqui?situacao=sem-resposta",
        count: semResposta.length,
      });
    }
  }

  if (prefs.replica) {

    const replicas = cases.filter(
      (item) => item.status === "Aguardando nossa réplica"
    );

    if (replicas.length > 0) {
      list.push({
        id: "replica",
        tone: "danger",
        title: `${replicas.length} ${pluralDe(replicas.length, "réplica", "réplicas")} aguardando resposta`,
        detail:
          "O consumidor respondeu e espera um retorno da empresa.",
        href: "/reclame-aqui",
        count: replicas.length,
      });
    }
  }

  if (prefs.naoResolvido) {

    const naoResolvidas = cases.filter(
      (item) =>
        papelDaEtapa(item.status) === "Não resolvido" &&
        daysBetween(item.createdAt, hoje) <= 30
    );

    if (naoResolvidas.length > 0) {
      list.push({
        id: "nao-resolvido",
        tone: "warning",
        title: `${naoResolvidas.length} ${pluralDe(naoResolvidas.length, "avaliação", "avaliações")} ${pluralDe(naoResolvidas.length, "negativa", "negativas")} no último mês`,
        detail:
          "Reclamações avaliadas como não resolvidas derrubam o índice de solução.",
        href: "/reclame-aqui/analytics",
        count: naoResolvidas.length,
      });
    }
  }

  if (prefs.movimentacao) {

    const atrasadas = lateMovements(movements, { expediente });

    if (atrasadas.length > 0) {

      // O destino que mais segura casos é a informação acionável:
      // define com quem cobrar primeiro.
      const porDestino = new Map<string, number>();

      for (const { movement } of atrasadas) {
        porDestino.set(
          movement.destination,
          (porDestino.get(movement.destination) ?? 0) + 1
        );
      }

      const pior = [...porDestino.entries()].sort(
        (a, b) => b[1] - a[1]
      )[0];

      list.push({
        id: "movimentacao-atrasada",
        tone: "danger",
        title: `${atrasadas.length} ${pluralDe(atrasadas.length, "movimentação", "movimentações")} fora do prazo`,
        detail: `Casos parados aguardando retorno — ${pior[1]} com ${pior[0]}.`,
        href: "/processos",
        count: atrasadas.length,
      });
    }
  }

  if (prefs.agenda) {

    const minhas = owner
      ? tasks.filter((item) => item.owner === owner)
      : tasks;

    const vencidas = minhas.filter(
      (item) => !item.done && item.dueDate < hoje
    );

    const paraHoje = minhas.filter(
      (item) => !item.done && item.dueDate === hoje
    );

    if (vencidas.length > 0) {
      list.push({
        id: "agenda-vencida",
        tone: "danger",
        title: `${vencidas.length} ${pluralDe(vencidas.length, "atividade", "atividades")} ${pluralDe(vencidas.length, "vencida", "vencidas")}`,
        detail: owner
          ? "Atribuídas a você e ainda não concluídas."
          : "Ainda não concluídas na agenda da operação.",
        href: "/agenda",
        count: vencidas.length,
      });
    }

    if (paraHoje.length > 0) {
      list.push({
        id: "agenda-hoje",
        tone: "info",
        title: `${paraHoje.length} ${pluralDe(paraHoje.length, "atividade", "atividades")} para hoje`,
        detail: "Programadas para a data de hoje.",
        href: "/agenda",
        count: paraHoje.length,
      });
    }

    /**
     * Compromissos do Google de hoje.
     *
     * Entram junto das atividades por escolha: para quem abre o sino, o
     * dia é um só — separar em duas listas obrigaria a olhar dois
     * lugares para saber o que vem pela frente.
     *
     * Usa o dia real do navegador, não `hojeNaOperacao()`: o evento vem
     * da agenda de verdade, e comparar com a data fixa da operação
     * esconderia tudo.
     */
    /*
      O dia de Brasília. `new Date().toISOString()` virava o dia às 21h:
      à noite, o sino dizia "nenhum compromisso hoje" olhando os de
      amanhã.
    */
    const hojeReal = hojeNaOperacao();

    const eventosHoje = googleEvents.filter(
      (item) => item.date === hojeReal
    );

    if (eventosHoje.length > 0) {

      const comHora = eventosHoje.find(
        (item) => !item.allDay
      );

      list.push({
        id: "google-hoje",
        tone: "info",
        title: `${eventosHoje.length} ${pluralDe(eventosHoje.length, "compromisso", "compromissos")} hoje na sua agenda`,
        detail: comHora
          ? `O próximo é "${comHora.title}", às ${comHora.time}.`
          : eventosHoje[0].title,
        href: "/agenda",
        count: eventosHoje.length,
      });
    }
  }

  /**
   * Reclamações que entraram sem o consumidor.
   *
   * O vigia lê a página pública do portal, onde nome, contato e
   * documento não aparecem. Sem este aviso elas ficariam no quadro com
   * "Não informado" até alguém esbarrar — e ninguém consegue responder
   * a quem não sabe quem é.
   *
   * Só as em aberto: completar uma reclamação já avaliada não muda o
   * que se faz com ela.
   */
  if (prefs.cadastroIncompleto) {

    /* Só o Reclame Aqui (07/10/2026): o aviso fala de reclamações e leva ao quadro do RA — com as Redes ele dizia 5 e o quadro, 4. */
    const incompletas = cases.filter(
      (item) => isOpen(item) && isReclameAqui(item) && faltaNoCadastro(item).length > 0
    );

    if (incompletas.length > 0) {

      /* A falta mais comum é a que o detalhe cita. */
      const vezes = new Map<FaltaNoCadastro, number>();

      for (const item of incompletas) {
        for (const falta of faltaNoCadastro(item)) {
          vezes.set(falta, (vezes.get(falta) ?? 0) + 1);
        }
      }

      const faltas = [...vezes.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([falta]) => falta);

      list.push({
        id: "cadastro-incompleto",
        tone: "warning",
        title: `${incompletas.length} ${pluralDe(incompletas.length, "reclamação", "reclamações")} com dados do consumidor incompletos`,
        detail: `Falta ${descreverFaltas(faltas)}. Use "Completar" no quadro.`,
        href: "/reclame-aqui",
        count: incompletas.length,
      });
    }
  }

  /* ---------- as outras frentes ---------- */

  const agora = fontes.agora ?? new Date();

  if (fontes.nps) {
    const resumo = summarize(fontes.nps, agora);
    if (resumo.estourados > 0) {
      list.push({
        id: "nps-fora-do-prazo",
        tone: "danger",
        title: `${resumo.estourados} ${pluralDe(resumo.estourados, "ciclo", "ciclos")} do NPS com o 1º contato fora do prazo`,
        detail: "Detratores e passivos esperando o primeiro contato além do prazo do segmento.",
        href: "/nps",
        count: resumo.estourados,
        frente: "nps",
      });
    }
    const hojeOp = diaNaOperacao(agora);
    const detratoresDeHoje = fontes.nps.filter((r) => r.score <= 6 && !r.firstContactAt && !r.closedAt && diaNaOperacao(r.respondedAt) === hojeOp);
    if (detratoresDeHoje.length > 0) {
      const primeiro = detratoresDeHoje[0];
      const nome = primeiro.customerName?.trim() || primeiro.customer;
      list.push({
        id: "nps-detratores-hoje",
        tone: "warning",
        title: `${detratoresDeHoje.length} ${pluralDe(detratoresDeHoje.length, "detrator", "detratores")} ${pluralDe(detratoresDeHoje.length, "novo", "novos")} hoje`,
        detail: detratoresDeHoje.length === 1 ? `${nome} deu nota ${primeiro.score} e ainda não teve contato.` : "Responderam hoje e ainda não tiveram contato.",
        href: detratoresDeHoje.length === 1 ? `/nps/${primeiro.id}` : "/nps",
        count: detratoresDeHoje.length,
        frente: "nps",
        janela: detratoresDeHoje.length === 1 ? { frente: "nps", ref: primeiro.id, titulo: `NPS ${primeiro.score} · ${nome}` } : undefined,
      });
    }
  }

  if (fontes.avaliacoesGoogle) {
    const negativas = fontes.avaliacoesGoogle.filter((a) => a.status === "aberta" && a.classificacao === "negativa" && !a.respondidaEm);
    if (negativas.length > 0) {
      list.push({
        id: "google-negativas",
        tone: "warning",
        title: `${negativas.length} ${pluralDe(negativas.length, "avaliação", "avaliações")} ${pluralDe(negativas.length, "negativa", "negativas")} no Google sem resposta`,
        detail: "A resposta pública é para quem avaliou e para quem vai ler antes de decidir.",
        href: "/google",
        count: negativas.length,
        frente: "google",
        janela: negativas.length === 1 ? { frente: "google", ref: negativas[0].id, titulo: `Google · ${negativas[0].autor ?? "avaliação"}` } : undefined,
      });
    }
  }

  /*
    As propostas da IA para a categoria (03/11/2026): ficavam esperando
    sem ninguém lembrar delas — 137 em novembro. Informativo: não vira
    pop-up, só fica no sino até serem decididas.
  */
  /*
    O vigia parado (05/11/2026, Fase B): mais de 2 horas úteis sem ler o
    portal. O título não muda com as horas — senão o aviso voltaria a cada
    minuto como novo; as horas vão no detalhe.
  */
  if (fontes.vigiaLeuEm) {
    const parado = minutosUteisEntre(new Date(fontes.vigiaLeuEm), agora, expediente);
    if (parado > VIGIA_PARADO_MIN) {
      list.push({
        id: "vigia-parado",
        tone: "warning",
        title: "O vigia do Reclame Aqui está parado",
        detail: `Sem ler o portal há ${descreverMinutosUteis(parado, expediente)} úteis. Ele lê a cada 30 minutos com o Chrome aberto e a extensão conectada. Se o portal pediu verificação, abra uma página da Cardápio Web no Reclame Aqui e use Enviar ao CW.`,
        href: "/reclame-aqui",
        frente: "reclame-aqui",
      });
    }
  }

  /*
    Os telefones do NPS parados (16/12/2026): a aba do portal da Cardápio Web
    busca o telefone de cada resposta nova pela extensão. Em 15/12 a busca
    parou às 15:26 e ninguém soube por um dia. Avisa quando a última busca
    passou de 2 horas úteis e há resposta esperando há mais de 1 hora útil
    (uma resposta das 22h não acende o sino de madrugada). Título fixo; as
    horas e a quantidade vão no detalhe.
  */
  const tel = fontes.telefonesNps;
  if (tel?.ultimaBusca && tel.maisAntiga && tel.esperando > 0) {
    const parado = minutosUteisEntre(new Date(tel.ultimaBusca), agora, expediente);
    const espera = minutosUteisEntre(new Date(tel.maisAntiga), agora, expediente);
    if (parado > TELEFONES_PARADOS_MIN && espera > 60) {
      const quando = new Date(tel.ultimaBusca).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).replace(",", "");
      list.push({
        id: "telefones-nps-parados",
        tone: "warning",
        title: "Os telefones do NPS pararam de chegar",
        detail: `Última busca no portal em ${quando}; ${tel.esperando} ${tel.esperando === 1 ? "resposta esperando" : "respostas esperando"} telefone. Em chrome://extensions, clique em recarregar na extensão do CW e dê F5 na aba do portal da Cardápio Web (portal.cardapioweb.com) — se não houver aba do portal aberta, abra uma.`,
        href: "/nps",
        frente: "nps",
      });
    }
  }

  /*
    A extensão atrás da plataforma (12/11/2026, 1.1.74): é a que ninguém
    recarregou no Chrome. O título fica igual entre versões, para o aviso
    não voltar como novo a cada entrega; as versões vão no detalhe.
  */
  if (fontes.extensao && situacaoDaExtensao(fontes.extensao.vista, fontes.extensao.plataforma) === "desatualizada") {
    list.push({
      id: "extensao-desatualizada",
      tone: "warning",
      title: "A sua extensão está desatualizada",
      detail: `Está na ${fontes.extensao.vista!.versao}; a plataforma está na ${fontes.extensao.plataforma}. Em chrome://extensions, clique em recarregar na extensão do CW, em cada perfil do Chrome em que ela estiver.`,
      href: "/primeiro-acesso?aba=onde-fica#ext-whatsapp",
    });
  }

  /*
    "Caso novo para você" (13/11/2026): "uma notificação diferente de que um
    caso caiu também é importante", com "um breve resumo". Cada caso que
    chegou nas últimas 48 horas com você de responsável, ainda sem o 1º
    contato, vira um aviso próprio — um por caso, para abrir pop-up quando
    chega. O resumo: quem, o quê, a prioridade e quando chegou.
  */
  if (fontes.eu) {
    const limite = agora.getTime() - 48 * 3_600_000;
    const novosParaMim = cases.filter(
      (c) => c.owner === fontes.eu && isOpen(c) && !c.primeiroContatoEm && Date.parse(c.recebidaEm ?? c.createdAt) >= limite
    );
    for (const c of novosParaMim.slice(0, 5)) {
      const social = isSocial(c);
      list.push({
        id: `caso-novo-${c.protocol}`,
        tone: c.priority === "Urgente" || c.priority === "Alta" ? "warning" : "info",
        title: `Caso novo para você · ${rotuloDoCaso(c)}`,
        detail: [
          `${c.customer || "Cliente"}: ${c.title}`,
          [social ? "Redes" : "Reclame Aqui", c.priority ? `prioridade ${c.priority.toLowerCase()}` : "", c.category && c.category !== "—" ? c.category : ""].filter(Boolean).join(" · "),
        ].join(" — "),
        href: caseHref(c),
        frente: social ? "redes" : "reclame-aqui",
        janela: { frente: social ? "redes" : "reclame-aqui", ref: c.id, titulo: `${rotuloDoCaso(c)} · ${c.customer}` },
      });
    }
  }

  if (fontes.propostasDeCategoria && fontes.propostasDeCategoria > 0) {
    const n = fontes.propostasDeCategoria;
    list.push({
      id: "categorias-propostas",
      tone: "info",
      title: `${n} ${pluralDe(n, "categoria proposta", "categorias propostas")} pela IA`,
      detail: "Esperando você aceitar ou recusar. A categoria certa é o que separa as causas no plano de ação.",
      href: "/reclame-aqui/categorias",
      count: n,
      frente: "reclame-aqui",
    });
  }

  if (fontes.regras) {
    const redesAtrasadas = cases.filter((c) => isSocial(c) && isOpen(c) && slaStatus(c, fontes.regras!, { agora, expediente }).situation === "estourado");
    if (redesAtrasadas.length > 0) {
      list.push({
        id: "redes-fora-do-prazo",
        tone: "danger",
        title: `${redesAtrasadas.length} ${pluralDe(redesAtrasadas.length, "atendimento", "atendimentos")} das Redes fora do prazo`,
        detail: "O 1º contato das Redes é em 4 horas úteis.",
        href: "/redes-sociais",
        count: redesAtrasadas.length,
        frente: "redes",
        janela: redesAtrasadas.length === 1 ? { frente: "redes", ref: redesAtrasadas[0].id, titulo: `${redesAtrasadas[0].protocol} · ${redesAtrasadas[0].customer}` } : undefined,
      });
    }

    /* Crise e sem notícia: as mesmas leituras do Assistente e do Meu dia. */
    for (const aviso of avisosDeAbertura({ casos: cases, regras: fontes.regras, nps: fontes.nps, expediente, agora })) {
      if (aviso.chave !== "crise" && aviso.chave !== "sem-noticia") continue;
      list.push({
        id: aviso.chave === "crise" ? "crise" : "sem-noticia",
        tone: aviso.tom === "perigo" ? "danger" : "warning",
        title: aviso.titulo,
        detail: aviso.detalhe,
        href: aviso.href,
        count: aviso.quantidade,
        frente: aviso.janela?.frente === "redes" ? "redes" : "reclame-aqui",
        janela: aviso.janela,
      });
    }
  }

  /* A frente dos avisos de antes, pelo id. */
  const FRENTE_POR_ID: Record<string, FrenteDoAviso> = {
    "sem-resposta": "reclame-aqui",
    replica: "reclame-aqui",
    "nao-resolvido": "reclame-aqui",
    "cadastro-incompleto": "reclame-aqui",
    "movimentacao-atrasada": "operacao",
    "agenda-vencida": "agenda",
    "agenda-hoje": "agenda",
    "google-hoje": "agenda",
  };
  for (const item of list) {
    item.frente ??= FRENTE_POR_ID[item.id] ?? "operacao";
    if (item.janela?.frente === "reclame-aqui") {
      const caso = cases.find((c) => c.id === item.janela!.ref);
      if (caso) item.ra = { protocol: caso.protocol, raUrl: caso.raUrl };
    }
  }

  const ordem: Record<NotificationTone, number> = {
    danger: 0,
    warning: 1,
    info: 2,
  };

  return list.sort(
    (a, b) => ordem[a.tone] - ordem[b.tone]
  );
}
