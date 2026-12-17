"use client";

import Link from "next/link";

import { useEffect, useMemo, useState } from "react";

import {
  ArrowLeft,
  CircleAlert,
  Gauge,
  HeartHandshake,
  ShieldCheck,
  MessageSquareText,
  MessageCircleReply,
  PhoneCall,
  Smile,
  Star,
  Timer,
  UsersRound,
} from "lucide-react";

import MainLayout from "@/components/layout/MainLayout";

import PageHeading from "@/components/shared/PageHeading";
import StatTile from "@/components/shared/StatTile";
import SurfaceCard from "@/components/shared/SurfaceCard";
import VazioComSaida from "@/components/shared/VazioComSaida";
import BarList from "@/components/shared/BarList";
import { abrirJanelaDeCasos } from "@/components/shared/JanelaDeCasos";

import NpsTrendChart from "@/components/nps/NpsTrendChart";
import NpsPorCiclo from "@/components/nps/NpsPorCiclo";

import { useNps } from "@/lib/context/NpsContext";

import { ptBR } from "@/lib/services/reputation.service";

import {
  isEncerrado,
  NpsSegment,
  SEGMENTS,
  segmentOf,
} from "@/lib/models/nps";

import {
  byKind,
  byMood,
  byRootCause,
  bySegment,
  indicadoresDoGuia,
  respostaNoWhatsapp,
  recuperacao,
  slaState,
  summarize,
  trendByMonth,
} from "@/lib/services/nps.service";

import PorQue from "@/components/shared/PorQue";
import { diaNoIntervalo, intervaloDoAtalho, type Intervalo } from "@/lib/models/periodo";
import { diaNaOperacao, hojeNaOperacao } from "@/lib/services/reputation.service";
import { pluralDe } from "@/lib/plural";
import { lerConfiancaDoPeriodo } from "@/lib/actions/confiancaDoNps";
import type { ConfiancaDoPeriodo } from "@/lib/models/okr";

/** Janelas que a tela oferece, em meses. */
const JANELAS = [
  { meses: 3, label: "3 meses" },
  { meses: 6, label: "6 meses" },
  { meses: 12, label: "12 meses" },
  { meses: 0, label: "Tudo" },
];

/**
 * A análise do NPS.
 *
 * A tela do `/nps` responde "o que fazer agora" — é fila de trabalho.
 * Esta responde outra pergunta, a da reunião: **está melhorando?** E, se
 * não está, por causa de quê.
 *
 * Três leituras, nesta ordem, porque é a ordem em que a conversa
 * acontece:
 *
 * 1. **A tendência.** A nota de um mês sozinha não diz nada; a série
 *    diz. E o volume vai junto, porque um NPS que sobe com um terço das
 *    respostas do mês anterior não subiu — mudou de amostra.
 * 2. **A causa raiz.** É o que transforma "estamos com 42" em uma
 *    decisão: onde investir para parar de perder cliente.
 * 3. **A régua de humor.** O único indicador que mede se o atendimento
 *    moveu a agulha — a nota do NPS é de antes e não se reescreve.
 *
 * **A conta é a mesma da outra tela.** `summarize`, `bySegment` e
 * `byRootCause` são as funções que o `/nps` já usa; recalcular aqui por
 * fora seria a segunda conta em paralelo, que é como duas telas passam a
 * mostrar números diferentes do mesmo mês.
 */
export default function NpsAnalisePage() {

  const { responses, loading } = useNps();

  const [meses, setMeses] = useState(12);

  /*
    O período por data, além das janelas. Com "de" ou "até" preenchido,
    vale ele — e a janela de meses fica desmarcada.
  */
  const [porData, setPorData] = useState<Intervalo>({ de: null, ate: null });
  const personalizado = Boolean(porData.de || porData.ate);
  /* "Este mês" (17/12/2026): do dia 1º até hoje, pelo período por data — vale para todos os números da tela. */
  const inicioDoMes = `${hojeNaOperacao().slice(0, 7)}-01`;
  const esteMes = porData.de === inicioDoMes && !porData.ate;
  const intervalo = useMemo(() => intervaloDoAtalho("personalizado", hojeNaOperacao(), porData), [porData]);

  const [segmento, setSegmento] = useState<
    NpsSegment | ""
  >("");

  /**
   * O recorte da janela, aplicado uma vez.
   *
   * Todos os números da tela saem daqui — inclusive a tendência. Uma
   * tendência de 12 meses ao lado de indicadores de 3 seria a forma
   * mais fácil de alguém ler o gráfico e concluir a coisa errada.
   */
  const noPeriodo = useMemo(() => {

    const base = personalizado
      ? responses.filter((item) => diaNoIntervalo(diaNaOperacao(item.respondedAt), intervalo))
      : meses === 0
        ? responses
        : responses.filter((item) => {

            const limite = new Date();

            limite.setMonth(limite.getMonth() - meses);

            return (
              Date.parse(item.respondedAt) >=
              limite.getTime()
            );
          });

    return segmento
      ? base.filter(
          (item) =>
            segmentOf(item.score).label === segmento
        )
      : base;

  }, [responses, meses, segmento, personalizado, intervalo]);

  const resumo = useMemo(
    () => summarize(noPeriodo),
    [noPeriodo]
  );

  const tendencia = useMemo(
    /*
      O gráfico segue o filtro (1.110): o recorte já está em `noPeriodo`, então
      "Tudo" e o período por data mostram todos os meses do recorte — antes
      "Tudo" parava em 24 e o período por data contava até hoje, e não até o fim escolhido.
    */
    () => trendByMonth(noPeriodo, personalizado || meses === 0 ? Number.POSITIVE_INFINITY : meses),
    [noPeriodo, meses, personalizado]
  );

  const segmentos = useMemo(
    () => bySegment(noPeriodo),
    [noPeriodo]
  );

  /* Cada gráfico abre as respostas dele na mini janela (21/10/2026). */
  const abrirRespostas = (titulo: string, lista: typeof noPeriodo) =>
    abrirJanelaDeCasos({
      titulo,
      descricao: "Respostas do NPS no recorte da tela — clique para abrir a ficha.",
      linhas: [...lista]
        .sort((a, b) => b.respondedAt.localeCompare(a.respondedAt))
        .map((r) => ({
          titulo: `Nota ${r.score} · ${r.customerName || r.customer}`,
          detalhe: [diaNaOperacao(r.respondedAt).split("-").reverse().join("/"), r.rootCause, r.status, r.comment.trim()].filter(Boolean).join(" · "),
          href: `/nps/${r.id}`,
        })),
    });

  const causas = useMemo(
    () => byRootCause(noPeriodo),
    [noPeriodo]
  );

  const tipos = useMemo(
    () => byKind(noPeriodo),
    [noPeriodo]
  );

  const humores = useMemo(
    () => byMood(noPeriodo),
    [noPeriodo]
  );

  const recuperados = useMemo(
    () => recuperacao(noPeriodo),
    [noPeriodo]
  );

  /*
    A tabela de indicadores do guia, sobre o mesmo recorte. Ela mede o
    ciclo (contatar, reverter, aproveitar o promotor), e não a nota.
  */
  const guia = useMemo(() => {
    /* Contatados e respostas pela data do contato, sobre a base inteira (26/10/2026). */
    const limite = new Date();
    limite.setMonth(limite.getMonth() - meses);
    const dentro = (iso: string | undefined) =>
      Boolean(iso) &&
      (personalizado
        ? diaNoIntervalo(diaNaOperacao(iso!), intervalo)
        : meses === 0 || Date.parse(iso!) >= limite.getTime());
    return { ...indicadoresDoGuia(noPeriodo, { todos: responses, dentro }), whatsapp: respostaNoWhatsapp(responses, dentro) };
  }, [noPeriodo, responses, meses, personalizado, intervalo]);

  /*
    A confiança recuperada (17/11/2026): "a parte do nps não mostra quantos
    casos teve recuperação de confiança". Vem do servidor, com a conta do
    KR1, sobre os detratores que responderam a pesquisa no período da tela.
  */
  const periodoDaConfianca = useMemo(() => {
    const hoje = hojeNaOperacao();
    if (personalizado) return { inicio: intervalo.de ?? "2000-01-01", fim: intervalo.ate ?? hoje };
    if (meses === 0) return { inicio: "2000-01-01", fim: hoje };
    const d = new Date(`${hoje}T12:00:00Z`);
    d.setUTCMonth(d.getUTCMonth() - meses);
    return { inicio: d.toISOString().slice(0, 10), fim: hoje };
  }, [personalizado, intervalo, meses]);
  const [confianca, setConfianca] = useState<{ chave: string; dados: ConfiancaDoPeriodo | null } | null>(null);
  const chaveDaConfianca = `${periodoDaConfianca.inicio}|${periodoDaConfianca.fim}`;
  useEffect(() => {
    let vivo = true;
    lerConfiancaDoPeriodo(periodoDaConfianca.inicio, periodoDaConfianca.fim)
      .then((r) => vivo && setConfianca({ chave: chaveDaConfianca, dados: r.ok ? r.confianca : null }))
      .catch(() => vivo && setConfianca({ chave: chaveDaConfianca, dados: null }));
    return () => {
      vivo = false;
    };
  }, [periodoDaConfianca, chaveDaConfianca]);
  const confiancaAtual = confianca?.chave === chaveDaConfianca ? confianca.dados : undefined;

  /**
   * Quantas trouxeram texto.
   *
   * É o número que decide se a análise de causa raiz vale alguma coisa:
   * a pesquisa vem com a maioria das respostas sem uma palavra escrita,
   * e é no comentário que a causa mora.
   */
  const comComentario = noPeriodo.filter(
    (item) => item.comment.trim() !== ""
  ).length;

  /** A variação contra o mês anterior — a leitura da reunião. */
  const variacao =
    tendencia.length >= 2
      ? tendencia[tendencia.length - 1].score -
        tendencia[tendencia.length - 2].score
      : null;

  const semCausa = noPeriodo.filter(
    (item) =>
      item.comment.trim() !== "" && !item.rootCause
  ).length;

  return (
    <MainLayout>

      <div className="space-y-6">

        <PageHeading
          eyebrow="NPS"
          title="Análise do NPS"
          description="A tela do NPS responde o que fazer agora. Esta responde se está melhorando — e por causa de quê."
        >
          <div className="flex flex-wrap items-center gap-2">

            <div className="flex items-center gap-0.5 rounded-lg bg-zinc-100 p-0.5">
              <button
                onClick={() => setPorData({ de: inicioDoMes, ate: null })}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${esteMes ? "bg-white text-violet-700 shadow-sm" : "text-zinc-600 hover:text-zinc-800"}`}
              >
                Este mês
              </button>
              {JANELAS.map((j) => (
                <button
                  key={j.meses}
                  onClick={() => {
                    setMeses(j.meses);
                    setPorData({ de: null, ate: null });
                  }}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${!personalizado && meses === j.meses ? "bg-white text-violet-700 shadow-sm" : "text-zinc-600 hover:text-zinc-800"}`}
                >
                  {j.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 rounded-lg bg-zinc-100 px-2 py-1" title="Um período por data, no dia de Brasília">
              <label htmlFor="analise-de" className="text-[11px] font-medium text-zinc-500">de</label>
              <input id="analise-de" type="date" value={porData.de ?? ""} onChange={(e) => setPorData((p) => ({ ...p, de: e.target.value || null }))} className="h-7 rounded-md border border-zinc-200 bg-white px-1.5 text-xs text-zinc-700 outline-none focus:border-violet-400" />
              <label htmlFor="analise-ate" className="text-[11px] font-medium text-zinc-500">até</label>
              <input id="analise-ate" type="date" value={porData.ate ?? ""} onChange={(e) => setPorData((p) => ({ ...p, ate: e.target.value || null }))} className="h-7 rounded-md border border-zinc-200 bg-white px-1.5 text-xs text-zinc-700 outline-none focus:border-violet-400" />
            </div>

            <Link
              href="/nps"
              className="flex items-center gap-2 rounded-xl border border-zinc-200 px-3.5 py-2.5 text-sm font-medium text-zinc-700 transition-colors hover:border-violet-300 hover:text-violet-700"
            >
              <ArrowLeft size={15} />
              Voltar ao quadro
            </Link>

          </div>
        </PageHeading>

        {loading ? (

          <p className="py-16 text-center text-sm text-zinc-400">
            Carregando...
          </p>

        ) : (

          <>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">

              <StatTile
                label="NPS do período"
                description="Percentual de promotores menos o de detratores, sobre o recorte escolhido."
                value={resumo.score}
                hint={
                  variacao === null
                    ? `${resumo.total} ${pluralDe(resumo.total, "resposta", "respostas")}`
                    : `${variacao > 0 ? "+" : ""}${variacao} contra o mês anterior`
                }
                icon={Gauge}
                tone="primary"
                trend={
                  variacao === null || variacao === 0
                    ? undefined
                    : {
                        value: `${variacao > 0 ? "+" : ""}${variacao}`,
                        positive: variacao > 0,
                      }
                }
              />

              <StatTile
                label="Com comentário"
                description="Só quem escreveu alguma coisa sustenta análise de causa raiz. O resto é nota."
                value={comComentario}
                hint={
                  resumo.total === 0
                    ? "sem respostas no período"
                    : `${Math.round((comComentario / resumo.total) * 100)}% das respostas`
                }
                icon={MessageSquareText}
                tone="info"
              />

              <StatTile
                label="Recuperação"
                description="Quem saiu do contato satisfeito ou encantado, entre os que tiveram pós-contato registrado. É o único número que diz se o atendimento moveu a agulha."
                value={`${recuperados.percent}%`}
                hint={`${recuperados.recuperados} de ${recuperados.comRegistro} com registro`}
                icon={HeartHandshake}
                tone="success"
              />

              <StatTile
                label="Fora do prazo"
                description="Sem primeiro contato dentro do SLA do segmento."
                value={
                  noPeriodo.filter(
                    (item) =>
                      slaState(item) === "estourado"
                  ).length
                }
                hint={`${noPeriodo.filter((i) => !isEncerrado(i.status)).length} em aberto`}
                icon={Timer}
                tone="warning"
              />

            </div>

            <section aria-labelledby="indicadores-do-guia" className="space-y-3">

              <div>
                <div className="flex items-center gap-1.5">
                  <h2 id="indicadores-do-guia" className="text-sm font-semibold text-zinc-800">
                    Os indicadores do guia
                  </h2>
                  <PorQue chave="nps.indicadores" />
                </div>
                <p className="text-xs text-zinc-500">
                  A tabela do Guia de Encerramento do Ciclo do NPS, calculada sobre o mesmo recorte.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 2xl:grid-cols-5">

                <StatTile
                  label="Detratores contatados"
                  description="Detratores com o 1º contato feito dentro do período — tentativa ou conversa —, tenham respondido a pesquisa quando for. Embaixo, o SLA: dos detratores que chegaram no período, quantos já têm contato."
                  value={String(guia.detratoresContatados)}
                  hint={guia.percentualContatados === null ? "nenhum detrator chegou no período" : `${guia.percentualContatados}% dos que chegaram no período já têm contato`}
                  icon={PhoneCall}
                  tone="danger"
                />

                <StatTile
                  label="Detratores que responderam"
                  description="Dos detratores contatados no período, quantos responderam ao nosso contato — pela data da resposta: tentativa marcada como respondida (à mão ou pela IA, lendo a conversa do WhatsApp), &quot;Falei com o cliente&quot; registrado ou encerramento com retorno."
                  value={guia.percentualResponderam === null ? "—" : `${guia.percentualResponderam}%`}
                  hint={`${guia.detratoresResponderam} de ${guia.detratoresContatados} ${pluralDe(guia.detratoresContatados, "contatado", "contatados")}`}
                  icon={MessageCircleReply}
                  tone="warning"
                />

                {/* "Taxa de resposta sobre os que me responderam no WhatsApp" (09/11/2026). */}
                <StatTile
                  label="Resposta no WhatsApp"
                  description="De quem recebeu mensagem nossa pelo WhatsApp no período (qualquer nota), quantos responderam por lá — pela data da tentativa. A marca vem de quem atende ou da IA, que lê a conversa guardada pela extensão."
                  value={guia.whatsapp.percentual === null ? "—" : `${guia.whatsapp.percentual}%`}
                  hint={
                    guia.whatsapp.contatados === 0
                      ? "ninguém recebeu mensagem pelo WhatsApp no período"
                      : `${guia.whatsapp.responderam} de ${guia.whatsapp.contatados} · detratores ${guia.whatsapp.porSegmento.Detrator.responderam} de ${guia.whatsapp.porSegmento.Detrator.contatados}`
                  }
                  icon={MessageCircleReply}
                  tone="success"
                />

                <StatTile
                  label="Humor do detrator depois"
                  description="A régua de humor (1 a 5) dos detratores com pós-contato registrado. A nota do NPS é de antes; esta diz se o contato mudou alguma coisa."
                  value={guia.humorMedioDoDetrator === null ? "—" : `${ptBR(guia.humorMedioDoDetrator)} de 5`}
                  hint={
                    guia.detratoresComHumor === 0
                      ? "nenhum pós-contato de detrator"
                      : `${guia.detratoresRecuperados} de ${guia.detratoresComHumor} saíram satisfeitos`
                  }
                  icon={Smile}
                  tone="success"
                />

                {/* Respondentes x recuperação (17/12/2026). */}
                <StatTile
                  label="Confiança recuperada"
                  description="Dos detratores que responderam ao nosso contato (por conta, fala de gente — resposta de robô do restaurante não conta), quantos disseram que confiam na Cardápio Web na pesquisa de confiança. Sempre pela nota do período, sem o filtro de segmento."
                  value={confiancaAtual === undefined ? "…" : confiancaAtual === null ? "—" : confiancaAtual.percentualSobreRespondentes === null ? "—" : `${ptBR(confiancaAtual.percentualSobreRespondentes)}%`}
                  hint={
                    !confiancaAtual
                      ? confiancaAtual === null ? "não deu para ler agora" : "lendo…"
                      : confiancaAtual.responderam === 0
                        ? "nenhum detrator respondeu no período"
                        : [
                            `${confiancaAtual.sim} de ${confiancaAtual.responderam} que responderam`,
                            confiancaAtual.parcialmente ? `${confiancaAtual.parcialmente} parcialmente` : "",
                            confiancaAtual.nao ? `${confiancaAtual.nao} não` : "",
                          ].filter(Boolean).join(" · ")
                  }
                  icon={ShieldCheck}
                  tone="success"
                />

                <StatTile
                  label="Indicações"
                  description="Indicações que os promotores trouxeram, registradas na ficha. O pedido sozinho não conta."
                  value={guia.indicacoes}
                  hint={`${guia.indicacoesPedidas} ${pluralDe(guia.indicacoesPedidas, "promotor", "promotores")} convidados · ${guia.aceitaramCase} aceitaram ser case`}
                  icon={UsersRound}
                  tone="primary"
                />

                <StatTile
                  label="Avaliações no Google"
                  description="Promotores que publicaram a review — marcado na ficha, ou ligado sozinho quando a avaliação é registrada em Google Avaliações com o mesmo nome."
                  value={guia.reviewsNoGoogle}
                  hint={`de ${guia.reviewsPedidas} ${pluralDe(guia.reviewsPedidas, "pedida", "pedidas")}`}
                  icon={Star}
                  tone="warning"
                />

              </div>

            </section>

            <NpsPorCiclo
              respostas={responses}
              ativo={porData.de}
              aoEscolher={(de, ate) => setPorData(porData.de === de && porData.ate === ate ? { de: null, ate: null } : { de, ate })}
            />

            <SurfaceCard
              title="Tendência"
              description="A nota de um mês sozinha não diz nada; a série diz."
              hint="A escala é fixa de −100 a 100 de propósito: uma escala apertada ao redor dos valores faz três pontos de variação parecerem um despencar."
              action={
                <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                  {SEGMENTS.map((s) => {

                    const ativo = segmento === s.label;

                    return (
                      <button
                        key={s.label}
                        onClick={() =>
                          setSegmento(
                            ativo ? "" : s.label
                          )
                        }
                        title={s.hint}
                        style={
                          ativo
                            ? {
                                color: s.color,
                                borderColor: s.color,
                                background: `${s.color}14`,
                              }
                            : undefined
                        }
                        className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${ativo ? "font-semibold" : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"}`}
                      >
                        <span
                          className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle"
                          style={{ background: s.color }}
                        />
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              }
            >

              <NpsTrendChart
                dados={tendencia}
                onPonto={(i) => abrirRespostas(`Respostas de ${tendencia[i]?.rotulo ?? ""}`, noPeriodo.filter((r) => diaNaOperacao(r.respondedAt).slice(0, 7) === tendencia[i]?.chave))}
              />

              {/*
                O volume ao lado da nota.

                Um NPS que sobe com um terço das respostas do mês
                anterior não subiu — mudou de amostra. Sem esta linha o
                gráfico convida exatamente a essa leitura.
              */}
              <div className="mt-4 overflow-x-auto">

                <table className="min-w-full text-sm">

                  <thead>
                    <tr className="border-b border-zinc-100">
                      {[
                        "Mês",
                        "NPS",
                        "Média",
                        "Respostas",
                        "Com comentário",
                        "Detratores",
                      ].map((h) => (
                        <th
                          key={h}
                          className="whitespace-nowrap px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-zinc-500"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-zinc-50">
                    {[...tendencia]
                      .reverse()
                      .map((ponto) => (
                        <tr key={ponto.chave}>
                          <td className="whitespace-nowrap px-3 py-2 font-medium text-zinc-700">
                            {ponto.rotulo}
                          </td>
                          <td className="px-3 py-2 font-semibold tabular-nums text-zinc-900">
                            {ponto.score}
                          </td>
                          <td className="px-3 py-2 tabular-nums text-zinc-600">
                            {/* Sempre com uma casa: "9" ao lado de "9,1" parecia outra escala. */}
                            {typeof ponto.media === "number" ? ponto.media.toFixed(1).replace(".", ",") : "—"}
                          </td>
                          <td className="px-3 py-2 tabular-nums text-zinc-600">
                            {ponto.total}
                          </td>
                          <td className="px-3 py-2 tabular-nums text-zinc-600">
                            {ponto.comentarios}
                          </td>
                          <td className="px-3 py-2 tabular-nums text-rose-600">
                            {ponto.detratores}
                          </td>
                        </tr>
                      ))}
                  </tbody>

                </table>

                {tendencia.length === 0 && (
                  <VazioComSaida
                    compacto
                    titulo="Nenhuma resposta neste recorte."
                    porque={responses.length === 0 ? "As respostas chegam do Wootric pela sincronização, ou pela planilha na tela do NPS." : "O período ou o segmento escolhido não tem respostas."}
                    saidas={
                      responses.length === 0
                        ? [{ rotulo: "Ir para o NPS", href: "/nps" }]
                        : [{ rotulo: "Ver tudo", onClick: () => { setMeses(0); setPorData({ de: null, ate: null }); setSegmento(""); } }]
                    }
                  />
                )}

              </div>

            </SurfaceCard>

            <div className="grid gap-4 lg:grid-cols-2">

              <SurfaceCard
                title="Causa raiz"
                description="Onde investir para parar de perder cliente."
                hint="Só conta quem foi classificado. Comentário sem causa marcada não entra em lugar nenhum — é por isso que o aviso abaixo existe."
              >

                <BarList data={causas} limit={8} aoClicar={(causa) => abrirRespostas(causa, noPeriodo.filter((r) => r.rootCause === causa))} />

                {semCausa > 0 && (
                  <p className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 ring-1 ring-inset ring-amber-100">
                    <CircleAlert
                      size={14}
                      className="mt-0.5 shrink-0"
                    />
                    <span>
                      <strong className="font-semibold">
                        {semCausa} {pluralDe(semCausa, "resposta", "respostas")} com
                        comentário e sem causa raiz.
                      </strong>{" "}
                      Elas não aparecem neste gráfico — e
                      são justamente as que teriam algo a
                      dizer.{" "}
                      <Link
                        href="/nps"
                        className="font-medium underline underline-offset-2"
                      >
                        Classificar no quadro
                      </Link>
                      .
                    </span>
                  </p>
                )}

              </SurfaceCard>

              <SurfaceCard
                title="Tipo de tratativa"
                description="O que mais chega — e quanto ainda está sem classificar."
              >
                <BarList
                  data={tipos}
                  limit={8}
                  color="#0EA5E9"
                  aoClicar={(tipo) => abrirRespostas(tipo, noPeriodo.filter((r) => (r.kind ?? "Não classificado") === tipo))}
                />
              </SurfaceCard>

            </div>

            <div className="grid gap-4 lg:grid-cols-2">

              <SurfaceCard
                title="Distribuição por segmento"
                description="Como as respostas se dividem entre as três faixas."
              >
                <div className="space-y-2.5">
                  {segmentos.map((s) => (
                    <div key={s.label}>

                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium text-zinc-700">
                          {s.label}
                        </span>
                        <span className="tabular-nums text-zinc-500">
                          {s.value} · {ptBR(s.percent)}%
                        </span>
                      </div>

                      <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${s.percent}%`,
                            background: s.color,
                          }}
                        />
                      </div>

                    </div>
                  ))}
                </div>
              </SurfaceCard>

              <SurfaceCard
                title="Régua de humor"
                description="Como o cliente ficou depois do contato."
                hint="A nota do NPS é de antes e não pode ser reescrita — é ela que compõe o indicador. A régua mede outra coisa: se a operação conseguiu fazer alguma coisa a respeito."
              >

                {recuperados.comRegistro === 0 ? (

                  <p className="py-6 text-center text-sm text-zinc-400">
                    Nenhum pós-contato registrado neste
                    recorte.
                  </p>

                ) : (

                  <div className="space-y-2.5">
                    {humores.map((h) => (
                      <div key={h.label}>

                        <div className="mb-1 flex items-center justify-between text-xs">
                          <span className="font-medium text-zinc-700">
                            {h.label}
                          </span>
                          <span className="tabular-nums text-zinc-500">
                            {h.value} · {ptBR(h.percent)}%
                          </span>
                        </div>

                        <div className="h-2 overflow-hidden rounded-full bg-zinc-100">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${h.percent}%`,
                              background: h.color,
                            }}
                          />
                        </div>

                      </div>
                    ))}

                    <p className="pt-1 text-xs text-zinc-500">
                      Sobre {recuperados.comRegistro}{" "}
                      {pluralDe(recuperados.comRegistro, "resposta", "respostas")} com pós-contato
                      registrado — e não sobre a base
                      inteira: dividir por todas
                      transformaria um indicador de
                      recuperação num de cobertura.
                    </p>

                  </div>

                )}

              </SurfaceCard>

            </div>

          </>

        )}

      </div>

    </MainLayout>
  );
}
