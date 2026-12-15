
import {
  gravarDia,
  medirDia,
} from "@/lib/services/metricas.service";

import { getApiCases } from "@/lib/api/source";
import { hojeNaOperacao } from "@/lib/services/reputation.service";

import { revalidateTag } from "next/cache";

import { Prisma, PrismaClient } from "@prisma/client";

import { checkCronToken } from "@/lib/api/auth";
import { WORKSPACE_TAG } from "@/lib/actions/tags";
import { getPrisma } from "@/lib/prisma";

import { digitosDoDocumento } from "@/lib/models/establishment";

import {
  isEncerrado,
  NpsResponseView,
} from "@/lib/models/nps";
import { deveEncerrarSemRetorno } from "@/lib/services/nps.service";
import { devolverEncerramentoAoWootric, pendentesNoWootric } from "@/lib/services/wootric.escrita";

import { movementStatus } from "@/lib/services/movement.service";
import { lerExpediente } from "@/lib/services/operacao.service";
import { deliverWebhook } from "@/lib/services/webhook.service";

import { limparDesafiosVelhos } from "@/lib/auth/two-factor";
import { limparTentativasVelhas } from "@/lib/auth/throttle";

import { importarDoWootric } from "@/lib/services/wootric.import";
import { temWootric } from "@/lib/services/wootric.service";
import { abrirReincidenciasComDono } from "@/lib/services/reincidencia.service";
import { sincronizarTagsAutomaticas } from "@/lib/services/tagsAutomaticas.service";
import { classificarAvaliacoes } from "@/lib/services/classeDaAvaliacao.service";
import { aprenderComAsAvaliacoes } from "@/lib/services/aprendizados.service";
import { guardarBackupDoDia } from "@/lib/services/backup.service";
import { enviarRelatorioDoCiclo } from "@/lib/services/relatorioAutomatico.service";
import { lerSituacoesDoMes } from "@/lib/services/previsaoDoMes.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Tempo máximo por rodada.
 *
 * A rotina toca três coisas e cada uma pode ir à rede. Sessenta segundos
 * é o teto do plano gratuito da Vercel; o corte por lote abaixo é o que
 * garante que ela termine bem antes disso.
 */
export const maxDuration = 60;

/**
 * A rotina agendada.
 *
 * Três coisas dependiam de existir alguém rodando sem ninguém com a tela
 * aberta — e as três estavam quebradas do mesmo jeito, cada uma por um
 * motivo diferente de parecer que funcionava:
 *
 * 1. **O encerramento automático do NPS.** A regra dos 30 dias sem
 *    resposta existia, mas só era avaliada quando alguém abria o `/nps`.
 *    Numa semana sem ninguém abrir a tela, o indicador de resolução
 *    contava como aberto o que já tinha morrido de velho.
 *
 * 2. **`movimentacao.atrasada`.** O evento não existia porque atraso não
 *    é gravação: os outros dois webhooks nascem de alguém salvar um
 *    caso, este nasce do relógio passar. Sem rotina não havia de onde
 *    dispará-lo.
 *
 * 3. **O reenvio de webhook que falhou.** A entrega registrava a falha e
 *    parava ali. Quem recebe estava fora do ar por dez minutos perdia o
 *    evento para sempre, e o log dizia "falhou" como se isso fosse um
 *    desfecho.
 *
 * **É idempotente.** Roda de novo sem repetir trabalho: o encerramento
 * olha só o que ainda está aberto, o aviso de atraso carimba
 * `lateNotifiedAt`, e o reenvio apaga o corpo guardado ao acertar. Isso
 * importa porque cron falha e é reexecutado — e um alerta que se repete
 * toda madrugada é um alerta que se aprende a ignorar.
 *
 * Protegida por `CRON_SECRET` (o que a Vercel manda) ou pelo `API_TOKEN`,
 * que é o que permite disparar à mão para conferir:
 *
 * ```bash
 * curl -H "Authorization: Bearer $API_TOKEN" https://.../api/cron
 * ```
 */

/** Teto por rodada, para a requisição terminar dentro do relógio. */
const LOTE = 50;

/** Falha mais velha que isto não é reenviada: o evento já não descreve nada. */
const REENVIO_MAXIMO_HORAS = 24;

/** Quantas vezes uma mesma mensagem é tentada, no total. */
const TENTATIVAS_MAXIMAS = 5;

export async function GET(request: Request) {

  const barrado = checkCronToken(request);

  if (barrado) return barrado;

  const prisma = getPrisma();

  if (!prisma) {
    return Response.json(
      { erro: "Sem banco configurado." },
      { status: 503 }
    );
  }

  const inicio = Date.now();

  /**
   * Toda etapa protegida — não só as que lembraram de se proteger.
   *
   * As oito rodavam num `Promise.all`, e só três tinham `try/catch`
   * próprio. Os comentários de cada uma diziam "nunca derruba o cron",
   * e isso valia para essas três: se o encerramento do NPS, o aviso de
   * movimentação, o reenvio de webhook, o vínculo por CNPJ ou a faxina
   * de códigos lançassem, o `Promise.all` rejeitava, a rota devolvia 500
   * sem dizer o que tinha rodado, e a limpeza de cache do fim não
   * acontecia. Achado na revisão de 10/09/2026.
   *
   * Recebe a função, e não a promessa, para pegar também o que lança
   * antes do primeiro `await`.
   */
  const falhas: string[] = [];

  async function protegida<T>(
    nome: string,
    etapa: () => Promise<T>
  ): Promise<T | { erro: string }> {
    try {
      return await etapa();
    } catch (erro) {
      console.error(`[cron] etapa "${nome}" falhou`, erro);
      falhas.push(nome);
      return {
        erro: erro instanceof Error ? erro.message : String(erro),
      };
    }
  }

  const [
    nps,
    movimentacoes,
    reenvios,
    vinculos,
    desafios,
    tentativas,
    wootric,
    metricasDeHoje,
    reincidencias,
    tagsAutomaticas,
    avaliacoes,
    aprenderAvaliacoes,
    backup,
    relatorio,
    previsaoDoMes,
  ] = await Promise.all([
    /*
      Depois de encerrar, o Wootric: o que fechou agora e o que a ficha
      não conseguiu mandar antes. Em sequência, e não em paralelo — as
      duas etapas lado a lado mandariam a mesma nota duas vezes.
    */
    protegida("nps", async () => ({
      ...(await encerrarNpsAbandonado(prisma)),
      wootric: await devolverPendentesAoWootric(prisma),
    })),
    protegida("movimentacoes", () =>
      avisarMovimentacoesAtrasadas(prisma)
    ),
    protegida("reenvios", () => reenviarWebhooksFalhados(prisma)),
    protegida("vinculos", () => vincularPorCnpj(prisma)),
    /**
     * Faxina dos códigos de verificação vencidos.
     *
     * É dado de acesso — hash de código de login. Não deve ficar por
     * perto mais do que precisa, e sem faxina a tabela só cresce
     * guardando o que ninguém mais vai usar.
     */
    protegida("desafios", () => limparDesafiosVelhos()),

    /* Senhas erradas de mais de quinze minutos: não contam mais para nada. */
    protegida("tentativas", () => limparTentativasVelhas()),

    /**
     * Traz o que respondeu o NPS desde ontem.
     *
     * O Isaac descreveu o sintoma: "aparentemente não está salvando e
     * tem que ficar sempre importando do wootric. outro ponto, tem que
     * ter algo para atualizar os casos e chegarem os que chegaram
     * recentemente".
     *
     * O botão de importar sempre existiu e sempre funcionou — o que
     * não existia era alguém apertando. A rotina diária fazia quatro
     * tarefas e nenhuma delas era esta, então uma resposta nova só
     * aparecia quando alguém lembrava de abrir a tela e clicar. Entre
     * um clique e outro, a base ficava velha em silêncio.
     *
     * Sem argumento, a importação parte da última resposta gravada e
     * pega uma hora antes dela — a sobreposição é de propósito: a chave
     * é o `externalId` do Wootric, então reimportar atualiza em vez de
     * duplicar, e uma hora a mais é barato contra o risco de um buraco
     * na janela.
     */
    protegida("wootric", () => importarNpsRecente(prisma)),

    /**
     * O retrato de hoje, gravado hoje.
     *
     * A nota do Reclame Aqui e´ sempre calculada sobre a janela vigente
     * de seis meses: ela responde "como estamos agora", nao "como
     * estavamos em 12 de agosto". Perguntar depois qual era a nota
     * naquele dia da a resposta errada, porque a janela andou.
     *
     * A planilha que a operacao mantinha a mao resolvia isso anotando o
     * numero do dia, no dia. Esta linha e´ essa planilha.
     */
    protegida("metricasDeHoje", () => medirHoje(prisma)),

    /**
     * A causa que passa do limite vira item em Projetos (Fase 27).
     *
     * Três registros da mesma causa em 30 dias, somando as frentes, e a
     * causa com área dona no catálogo: o item nasce com a área como
     * responsável. Uma vez por causa e por mês — a marca `origem` segura
     * o segundo, então rodar de novo não duplica.
     */
    protegida("reincidencias", () => abrirReincidenciasComDono(prisma, new Date())),

    /* As tags que a IA põe e tira, com o motivo no histórico (21/10/2026). */
    protegida("tags", async () => {
      const r = await sincronizarTagsAutomaticas(prisma, { aplicar: true });
      return { aplicadas: r.aplicadas };
    }),

    /* A IA marca a avaliação positiva ou negativa onde a nota não basta (21/10/2026). */
    protegida("avaliacoes", () => classificarAvaliacoes(prisma)),

    /* O que separa a avaliação boa da ruim vira aprendizado — uma vez por dia (22/10/2026). */
    protegida("aprender-avaliacoes", () => aprenderComAsAvaliacoes(prisma)),

    /* A cópia do dia fora do banco (1.99) — liga com SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY. */
    protegida("backup", () => guardarBackupDoDia(prisma)),

    /* O relatório do ciclo que acabou, para quem está cadastrado (1.105). */
    protegida("relatorio", () => enviarRelatorioDoCiclo(prisma)),

    /* A previsão do mês do Reclame Aqui com as situações, lida pela IA uma vez por dia (15/12/2026). */
    protegida("previsao-do-mes", async () => {
      const r = await lerSituacoesDoMes(prisma);
      return { previsto: r.previsao.total, pelosNumeros: r.conta.conta, situacoes: r.situacoes.length, fonte: r.fonte, aviso: r.aviso };
    }),
  ]);

  /**
   * A etiqueta é invalidada uma vez, no fim.
   *
   * As três tarefas mexem em dados que a carga do workspace serve, e
   * invalidar dentro de cada uma faria três recargas em cascata para o
   * primeiro que abrisse a tela depois.
   */
  /* Quanto uma etapa mexeu — zero para a que falhou. */
  const contou = (resultado: unknown, campo: string) => {
    const valor = (resultado as Record<string, unknown> | null)?.[
      campo
    ];
    return typeof valor === "number" ? valor : 0;
  };

  if (
    contou(nps, "encerrados") > 0 ||
    contou(movimentacoes, "avisadas") > 0 ||
    contou(vinculos, "vinculados") > 0 ||
    contou(wootric, "novas") > 0 ||
    contou(wootric, "atualizadas") > 0 ||
    ((reincidencias as { criados?: string[] }).criados?.length ?? 0) > 0
  ) {
    revalidateTag(WORKSPACE_TAG, "max");
  }

  /*
    O relatório vai inteiro mesmo quando algo falhou, e a falha aparece.

    500 quando alguma etapa caiu: é o que a Vercel lê para marcar a
    execução como falha nos logs do cron. O corpo continua dizendo o
    que cada uma das outras fez — antes, uma falha apagava tudo.
  */
  return Response.json(
    {
      ok: falhas.length === 0,
      falhas,
      duracaoMs: Date.now() - inicio,
      nps,
      movimentacoes,
      reenvios,
      vinculos,
      desafiosApagados: desafios,
      tentativasApagadas: tentativas,
      wootric,
      metricasDeHoje,
      reincidencias,
      tags: tagsAutomaticas,
      avaliacoes,
      aprenderAvaliacoes,
      backup,
      relatorio,
      previsaoDoMes,
    },
    { status: falhas.length === 0 ? 200 : 500 }
  );
}

/* ============================================================
   0. NPS RECENTE DO WOOTRIC
============================================================ */

/**
 * A importação incremental, com as bordas que uma rotina precisa.
 *
 * Três cuidados que a tela não precisa ter e a rotina precisa:
 *
 *  1. **Nunca derruba o cron.** Wootric fora do ar, credencial trocada,
 *     limite de chamadas — nenhum desses pode impedir que as outras
 *     quatro tarefas rodem. O erro vira número na resposta, não exceção.
 *
 *  2. **Uma rodada só.** A tela fatia janelas grandes em várias
 *     chamadas porque uma pessoa está olhando e pode continuar. Aqui
 *     não há quem continue, e a função serverless tem relógio: uma
 *     rodada por dia dá conta do movimento diário (~26 respostas), e o
 *     que sobrar entra amanhã.
 *
 *  3. **Silencia quando não está configurado.** Sem as credenciais, a
 *     resposta diz "desligado" em vez de "erro" — porque não é erro:
 *     é uma integração que este ambiente não tem.
 */
async function importarNpsRecente(
  prisma: PrismaClient
) {

  if (!temWootric()) {
    return { ligado: false as const };
  }

  try {

    const r = await importarDoWootric(prisma);

    return {
      ligado: true as const,
      novas: r.novas,
      atualizadas: r.atualizadas,
      lidas: r.lidas,
      parcial: Boolean(r.parcial),
      erro: r.erro,
    };

  } catch (e) {

    return {
      ligado: true as const,
      novas: 0,
      atualizadas: 0,
      lidas: 0,
      erro:
        e instanceof Error
          ? e.message
          : "falha ao falar com o Wootric",
    };
  }
}

/**
 * Vercel Cron chama por GET; o POST existe para quem preferir agendar de
 * fora (um scheduler próprio, um `curl` no cron do sistema).
 */
export const POST = GET;

/* ============================================================
   1. NPS ABANDONADO
============================================================ */

/**
 * Encerra por falta de retorno o que a regra do guia já autoriza.
 *
 * A decisão de encerrar é a mesma de `deveEncerrarSemRetorno`, usada
 * pela tela — de propósito: duas cópias dessa regra fariam a tela e a
 * rotina discordarem sobre o mesmo ciclo, e a operação descobriria isso
 * na forma de um registro que fecha sozinho e reabre no dia seguinte.
 */
/**
 * Os encerramentos que ainda não chegaram ao Wootric — os automáticos
 * desta rodada e os que a ficha não conseguiu mandar. Vinte por rodada:
 * cada um são duas chamadas, e o teto de lá é de cem por minuto.
 */
async function devolverPendentesAoWootric(
  prisma: NonNullable<ReturnType<typeof getPrisma>>
) {
  const ids = await pendentesNoWootric(prisma, 20);
  const estados: Record<string, number> = {};
  for (const id of ids) {
    const r = await devolverEncerramentoAoWootric(prisma, id, "rotina automática");
    estados[r.estado] = (estados[r.estado] ?? 0) + 1;
  }
  return { tentados: ids.length, ...estados };
}

async function encerrarNpsAbandonado(
  prisma: NonNullable<ReturnType<typeof getPrisma>>
) {

  const abertos = await prisma.npsResponse.findMany({
    where: { closedAt: null },
    /*
      O mais antigo primeiro (out/2026). Sem ordem, com mais de 500 abertos
      o lote podia nunca chegar aos velhos — e o teto de 50 por noite escolhia
      ao acaso entre os elegíveis.
    */
    orderBy: { respondedAt: "asc" },
    include: {
      attempts: {
        /* O resultado junto: a tentativa aguardando retorno não conta para encerrar. */
        select: { createdAt: true, resultado: true },
        orderBy: { createdAt: "asc" },
      },
    },
    take: 500,
  });

  const alvos = abertos
    .map((linha) => ({
      id: linha.id,
      vista: {
        status: linha.status,
        /* Sem o tipo, a Falta de Retorno fechava com 3 tentativas — o guia pede 5. */
        kind: linha.kind ?? undefined,
        postContactAt: linha.postContactAt?.toISOString(),
        respondedAt: linha.respondedAt.toISOString(),
        confirmedAt:
          linha.confirmedAt?.toISOString(),
        attempts: linha.attempts.map((a) => ({
          createdAt: a.createdAt.toISOString(),
          resultado: a.resultado,
        })),
      } as NpsResponseView,
    }))
    .filter(({ vista }) => !isEncerrado(vista.status))
    .map(({ id, vista }) => ({
      id,
      veredito: deveEncerrarSemRetorno(vista),
    }))
    .filter(({ veredito }) => veredito.deve)
    .slice(0, LOTE);

  if (alvos.length === 0) {
    return { avaliados: abertos.length, encerrados: 0 };
  }

  const agora = new Date();

  await prisma.npsResponse.updateMany({
    where: { id: { in: alvos.map((a) => a.id) } },
    data: {
      status: "[Encerrado] Sem Retorno",
      outcome: "[Encerrado] Sem Retorno",
      closedAt: agora,
    },
  });

  return {
    avaliados: abertos.length,
    encerrados: alvos.length,
    motivos: alvos
      .slice(0, 5)
      .map((a) => a.veredito.motivo),
  };
}

/* ============================================================
   2. MOVIMENTAÇÃO ATRASADA
============================================================ */

/**
 * Avisa uma vez por movimentação que estourou o prazo.
 *
 * O carimbo `lateNotifiedAt` é o que separa "avisar" de "cobrar todo
 * dia". Ele é gravado **mesmo sem webhook configurado** — assim ligar a
 * integração amanhã não dispara um lote de avisos sobre atrasos velhos,
 * que é a primeira impressão errada que a integração poderia dar.
 */
async function avisarMovimentacoesAtrasadas(
  prisma: NonNullable<ReturnType<typeof getPrisma>>
) {

  const pendentes = await prisma.caseMovement.findMany({
    where: { returnedAt: null, lateNotifiedAt: null },
    include: {
      case: {
        select: {
          protocol: true,
          title: true,
          status: true,
          customer: true,
          companyName: true,
        },
      },
    },
    orderBy: { startedAt: "asc" },
    take: 200,
  });

  const expediente = await lerExpediente(prisma);

  const atrasadas = pendentes
    .filter((item) => {

      /* O instante do acionamento: o prazo das áreas é em horas úteis. */
      const estado = movementStatus(
        {
          id: item.id,
          caseId: item.caseId,
          destination: item.destination,
          reason: item.reason,
          actor: item.actor,
          startedAt: item.startedAt.toISOString(),
          dueHours: item.dueHours,
          returnedAt: undefined,
          outcome: undefined,
        },
        { expediente }
      );

      return estado.situation === "estourado";
    })
    .slice(0, LOTE);

  if (atrasadas.length === 0) {
    return { pendentes: pendentes.length, avisadas: 0 };
  }

  const webhook = await prisma.webhookConfig.findFirst({
    where: {
      active: true,
      events: { has: "movimentacao.atrasada" },
    },
  });

  let entregues = 0;

  for (const item of atrasadas) {

    if (webhook) {

      const entregue = await deliverWebhook(
        prisma,
        webhook,
        "movimentacao.atrasada",
        {
          protocolo: item.case.protocol,
          titulo: item.case.title,
          statusDoCaso: item.case.status,
          cliente: item.case.customer,
          empresa: item.case.companyName,
          destino: item.destination,
          motivo: item.reason,
          encaminhadoPor: item.actor,
          encaminhadoEm: item.startedAt.toISOString(),
          prazoHoras: item.dueHours,
        },
        item.case.protocol
      );

      if (entregue) entregues += 1;
    }

    await prisma.caseMovement.update({
      where: { id: item.id },
      data: { lateNotifiedAt: new Date() },
    });
  }

  return {
    pendentes: pendentes.length,
    avisadas: atrasadas.length,
    entregues,
    comWebhook: Boolean(webhook),
  };
}

/* ============================================================
   3. REENVIO DE WEBHOOK
============================================================ */

/**
 * Tenta de novo o que falhou, com o **mesmo corpo**.
 *
 * Remontar a mensagem a partir do caso entregaria um retrato diferente
 * do que a primeira tentativa prometeu — e quem recebe não teria como
 * notar. Por isso a entrega guarda o corpo quando falha, e só quando
 * falha.
 *
 * Falha com mais de um dia não é reenviada: o evento já não descreve o
 * que está acontecendo, e entregá-lo agora é pior do que não entregar.
 */
async function reenviarWebhooksFalhados(
  prisma: NonNullable<ReturnType<typeof getPrisma>>
) {

  const desde = new Date(
    Date.now() - REENVIO_MAXIMO_HORAS * 3600000
  );

  /**
   * `payload` não nulo é a marca de "há o que reenviar".
   *
   * O Prisma exige `Prisma.DbNull` para comparar coluna `Json` com
   * nulo — `{ not: null }` não passa no tipo, e é justamente a
   * distinção entre "JSON nulo" e "coluna vazia" que ele quer que se
   * declare.
   */
  const falhadas = await prisma.webhookDelivery.findMany({
    where: {
      ok: false,
      payload: { not: Prisma.DbNull },
      attempts: { lt: TENTATIVAS_MAXIMAS },
      createdAt: { gte: desde },
    },
    include: { webhook: true },
    orderBy: { createdAt: "asc" },
    take: LOTE,
  });

  let entregues = 0;

  for (const tentativa of falhadas) {

    if (!tentativa.webhook.active) continue;

    const entregue = await deliverWebhook(
      prisma,
      tentativa.webhook,
      tentativa.event,
      null,
      tentativa.caseProtocol ?? undefined,
      String(tentativa.payload),
      tentativa.attempts + 1
    );

    if (entregue) entregues += 1;

    /**
     * A tentativa anterior sai do histórico.
     *
     * Sem isto ela seria reenviada de novo na próxima rodada — a nova
     * linha registra o desfecho, e duas linhas com o mesmo corpo
     * pendente fariam a fila crescer sozinha.
     */
    await prisma.webhookDelivery.delete({
      where: { id: tentativa.id },
    });
  }

  return {
    pendentes: falhadas.length,
    entregues,
  };
}

/* ============================================================
   4. VÍNCULO CLIENTE ↔ ESTABELECIMENTO
============================================================ */

/**
 * Liga reclamações a estabelecimentos pelo CNPJ.
 *
 * A extensão grava o CNPJ do RA Forms em toda reclamação que captura,
 * mesmo quando o restaurante ainda não está cadastrado aqui. Sem esta
 * varredura, essas reclamações ficariam órfãs para sempre: o vínculo é
 * tentado na hora de gravar o caso, e o caso não é gravado de novo só
 * porque alguém cadastrou o estabelecimento depois.
 *
 * É o mesmo desenho das outras três tarefas — **idempotente**. Só entram
 * casos com CNPJ e sem vínculo, então rodar de novo em seguida vincula
 * zero. E é o que torna a ordem indiferente: cadastrar o estabelecimento
 * antes ou depois de capturar a reclamação dá no mesmo, com no máximo
 * um ciclo de atraso.
 *
 * Não desfaz vínculo. Um caso que já aponta para um estabelecimento
 * ficou assim por decisão de alguém na tela, ou por um CNPJ que batia na
 * época; reescrever isso aqui seria o cron discordando de uma pessoa sem
 * dizer nada.
 */
async function vincularPorCnpj(prisma: PrismaClient) {

  const cadastros = await prisma.establishment.findMany({
    where: { document: { not: null } },
    select: { id: true, document: true },
  });

  if (cadastros.length === 0) {
    return { vinculados: 0, semCadastro: 0 };
  }

  /**
   * O mapa é por dígitos porque o cadastro é preenchido à mão.
   *
   * A máscara não é obrigatória, e a base tem `12.345.678/0001-90` e
   * `12345678000190` para restaurantes diferentes. Comparar texto com
   * texto deixaria metade dos vínculos sem casar, sem sinal de erro.
   */
  const porDocumento = new Map<string, string>();

  for (const row of cadastros) {

    const digitos = digitosDoDocumento(row.document);

    if (digitos) porDocumento.set(digitos, row.id);
  }

  const orfaos = await prisma.case.findMany({
    where: {
      document: { not: null },
      establishmentId: null,

      /**
       * Desvincular na mão dura. Sem esta linha, a varredura religaria
       * pelo CNPJ na madrugada seguinte, e o botão de desvincular
       * pareceria não funcionar.
       */
      establishmentManual: false,
    },
    select: { id: true, document: true },
  });

  let vinculados = 0;
  let semCadastro = 0;

  for (const caso of orfaos) {

    const alvo = porDocumento.get(caso.document ?? "");

    if (!alvo) {
      semCadastro += 1;
      continue;
    }

    await prisma.case.update({
      where: { id: caso.id },
      data: { establishmentId: alvo },
    });

    vinculados += 1;
  }

  return { vinculados, semCadastro };
}


/* ============================================================
   O RETRATO DIARIO
============================================================ */

/**
 * Mede e grava o dia de hoje.
 *
 * **Nunca lanca.** Uma falha aqui nao pode derrubar a rotina, que
 * tambem encerra NPS, avisa atraso, reenvia webhook e le os avisos do
 * Reclame Aqui. O erro vira campo no resultado.
 *
 * **Regravar e´ seguro.** Os campos automaticos sao recalculados; os
 * manuais — visualizacoes do RA, selo, desativadas — ficam intocados.
 * Quem digitou o numero do portal nao o perde porque a rotina rodou.
 */
async function medirHoje(prisma: PrismaClient) {

  try {

    const cases = await getApiCases("all");

    const impactos = await prisma.impactRecord.findMany({
      select: { date: true, wouldHaveChurned: true },
    });

    const m = medirDia(
      cases,
      impactos,
      hojeNaOperacao()
    );

    await gravarDia(prisma, m);

    return {
      dia: m.dia,
      nota: m.notaReputacao,
      entrantes: m.entrantes,
      naoRespondidas: m.naoRespondidas,
    };

  } catch (erro) {
    return {
      erro:
        erro instanceof Error ? erro.message : String(erro),
    };
  }
}
