"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Minus, Plus, RotateCw, X } from "lucide-react";

import SurfaceCard from "@/components/shared/SurfaceCard";
import { leitura } from "@/lib/lote";
import { pluralDe } from "@/lib/plural";
import { ajustarEfeito, apagarSituacao, marcarSituacao, registrarSituacao } from "@/lib/actions/previsaoDoMes";
import { nomeDoMes } from "@/lib/models/previsaoDeReclamacoes";
import { ROTULO_DO_TIPO, TIPOS_DE_SITUACAO, type SituacaoView, type TipoDeSituacao } from "@/lib/models/previsaoDoMes";
import type { PrevisaoDoMesView } from "@/lib/services/previsaoDoMes.service";

const lerPrevisao = leitura("previsaoDoMes");

const COR_DO_TIPO: Record<TipoDeSituacao, string> = {
  continua: "bg-rose-50 text-rose-700 ring-rose-100",
  pontual: "bg-zinc-100 text-zinc-600 ring-zinc-200",
  resolvida: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  sazonal: "bg-sky-50 text-sky-700 ring-sky-100",
};

const ORIGEM: Record<SituacaoView["origem"], string> = { ia: "IA", pessoa: "Equipe", regra: "Números" };

const sinal = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");

const hora = (iso?: string) =>
  iso ? new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }) : "";

/**
 * A previsão do mês na Análise do Reclame Aqui (15/12/2026) — ver
 * `lib/models/previsaoDoMes.ts`. O número grande é a previsão com as
 * situações; embaixo, cada situação com o tipo e o quanto mexe, para
 * confirmar, corrigir ou descartar ali mesmo.
 */
export default function PrevisaoDoMes({ inicial = null }: { inicial?: PrevisaoDoMesView | null } = {}) {
  const [dados, setDados] = useState<PrevisaoDoMesView | null>(inicial);
  const [lendo, setLendo] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const [registrando, setRegistrando] = useState(false);
  const pediuHoje = useRef(false);

  const reler = useCallback(async () => {
    setLendo(true);
    setAviso(null);
    try {
      const r = await fetch("/api/reclame-aqui/previsao-do-mes", { method: "POST", cache: "no-store" });
      const j = (await r.json()) as { ok: boolean; previsao?: PrevisaoDoMesView; erro?: string };
      if (j.ok && j.previsao) {
        setDados(j.previsao);
        if (j.previsao.aviso) setAviso(`A IA não leu agora (${j.previsao.aviso}). A previsão segue pelos números.`);
      } else setAviso(j.erro ?? "Não deu para ler o mês agora.");
    } catch {
      setAviso("Não deu para ler o mês agora.");
    } finally {
      setLendo(false);
    }
  }, []);

  useEffect(() => {
    if (inicial) return;
    lerPrevisao()
      .then((v) => {
        setDados(v);
        /* A leitura do dia, uma vez: se a rotina das 3h ainda não leu, a primeira pessoa que abre lê. */
        if (v?.precisaLer && !pediuHoje.current) {
          pediuHoje.current = true;
          void reler();
        }
      })
      .catch(() => setAviso("Não deu para carregar a previsão."));
  }, [reler, inicial]);

  async function aplicar(acao: Promise<{ ok: true; previsao: PrevisaoDoMesView } | { ok: false; erro: string }>) {
    const r = await acao;
    if (r.ok) setDados(r.previsao);
    else setAviso(r.erro);
    return r.ok;
  }

  if (!dados) {
    return (
      <SurfaceCard title="Previsão do mês" description="Quantas reclamações devem chegar até o fim do mês.">
        <p className="text-sm text-zinc-400">{aviso ?? "Carregando…"}</p>
      </SurfaceCard>
    );
  }

  const { conta, previsao } = dados;
  const ativas = dados.situacoes.filter((s) => s.estado !== "descartada");
  const descartadas = dados.situacoes.filter((s) => s.estado === "descartada");
  const teto = Math.max(previsao.max, conta.max, 1);
  const pct = (n: number) => `${Math.min(100, (n / teto) * 100)}%`;

  return (
    <SurfaceCard
      title={`Previsão de ${nomeDoMes(conta.mes)}`}
      description="Quantas reclamações devem chegar até o fim do mês — pelos números, com as situações do mês por cima."
      action={
        <button
          type="button"
          onClick={() => void reler()}
          disabled={lendo}
          title="A IA relê as reclamações, os detratores do NPS e os avisos do mês"
          className="flex items-center gap-1.5 rounded-xl border border-zinc-200 px-3 py-2 text-sm font-medium text-zinc-600 transition-colors hover:bg-zinc-50 disabled:opacity-60"
        >
          <RotateCw size={14} className={lendo ? "animate-spin" : ""} />
          {lendo ? "Lendo o mês…" : "Ler de novo"}
        </button>
      }
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,15rem)_minmax(0,1fr)]">
        {/* O número */}
        <div>
          <p className="text-5xl font-semibold tracking-tight tabular-nums text-zinc-900">{previsao.total}</p>
          <p className="mt-1 text-sm text-zinc-600">
            previstas no mês · entre <b className="font-semibold tabular-nums">{previsao.min}</b> e <b className="font-semibold tabular-nums">{previsao.max}</b>
          </p>
          <p className="mt-3 text-xs leading-relaxed text-zinc-500">
            Pelos números: <b className="font-semibold tabular-nums text-zinc-700">{conta.conta}</b>
            {previsao.efeito !== 0 && (
              <>
                {" "}· situações: <b className={`font-semibold tabular-nums ${previsao.efeito > 0 ? "text-rose-600" : "text-emerald-600"}`}>{sinal(previsao.efeito)}</b>
              </>
            )}
          </p>
          {dados.manual != null && <p className="mt-1 text-xs text-zinc-500">No Plano vale o número digitado: {dados.manual}.</p>}
        </div>

        {/* Onde o mês está */}
        <div className="min-w-0">
          <div className="relative h-3 overflow-hidden rounded-full bg-zinc-100" role="img" aria-label={`${conta.ateHoje} chegaram, ${previsao.total} previstas`}>
            <div className="absolute inset-y-0 left-0 rounded-full bg-violet-200" style={{ width: pct(previsao.total) }} />
            <div className="absolute inset-y-0 left-0 rounded-full bg-violet-600" style={{ width: pct(conta.ateHoje) }} />
          </div>
          <p className="mt-2 text-xs text-zinc-600">
            <b className="font-semibold tabular-nums text-zinc-900">{conta.ateHoje}</b> {pluralDe(conta.ateHoje, "chegou", "chegaram")} até o dia {conta.diasPassados} · faltam{" "}
            {conta.dias - conta.diasPassados} {pluralDe(conta.dias - conta.diasPassados, "dia", "dias")} · média dos últimos 6 meses: {String(conta.mediaRecente).replace(".", ",")} por mês
          </p>

          {dados.resumo && <p className="mt-4 text-sm leading-relaxed text-zinc-700">{dados.resumo}</p>}
          <p className="mt-1 text-[11px] text-zinc-400">
            {lendo ? "Lendo as reclamações, o NPS e os avisos do mês…" : dados.lidaEm ? `${dados.fonte === "ia" ? "Lido pela IA" : "Lido pelos números"} em ${hora(dados.lidaEm)}` : "Ainda não lido hoje."}
          </p>
          {aviso && <p className="mt-2 text-xs text-amber-700">{aviso}</p>}
        </div>
      </div>

      {/* As situações */}
      <div className="mt-6 border-t border-zinc-100 pt-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-zinc-700">
            {ativas.length === 0 ? "Nenhuma situação mexendo no mês" : `${ativas.length} ${pluralDe(ativas.length, "situação", "situações")} do mês`}
          </p>
          {!registrando && (
            <button type="button" onClick={() => setRegistrando(true)} className="text-sm font-medium text-violet-700 hover:underline">
              Registrar situação
            </button>
          )}
        </div>

        {registrando && (
          <FormularioDeSituacao
            onCancelar={() => setRegistrando(false)}
            onSalvar={async (entrada) => {
              const ok = await aplicar(registrarSituacao(entrada));
              if (ok) {
                setRegistrando(false);
                void reler();
              }
              return ok;
            }}
          />
        )}

        {ativas.length > 0 && (
          <ul className="mt-3 divide-y divide-zinc-100">
            {ativas.map((s) => (
              <LinhaDaSituacao key={s.id} s={s} fichas={dados.fichas} aplicar={aplicar} />
            ))}
          </ul>
        )}

        {descartadas.length > 0 && (
          <details className="mt-3 text-xs text-zinc-500">
            <summary className="cursor-pointer select-none">
              {descartadas.length} {pluralDe(descartadas.length, "descartada", "descartadas")} (a IA não sugere de novo)
            </summary>
            <ul className="mt-2 space-y-1.5">
              {descartadas.map((s) => (
                <li key={s.id} className="flex items-center gap-2">
                  <span className="line-through">{s.titulo}</span>
                  <button type="button" onClick={() => void aplicar(marcarSituacao(s.id, "ativa"))} className="font-medium text-violet-700 hover:underline">
                    Voltar a contar
                  </button>
                </li>
              ))}
            </ul>
          </details>
        )}
      </div>

      {dados.mesPassado && (
        <p className="mt-4 border-t border-zinc-100 pt-3 text-xs text-zinc-500">
          Em {nomeDoMes(dados.mesPassado.mes)} chegaram {dados.mesPassado.real}. Nas {dados.mesPassado.leituras} leituras do mês, a previsão errou em média{" "}
          {String(dados.mesPassado.erroDaConta).replace(".", ",")} pelos números e {String(dados.mesPassado.erroComSituacoes).replace(".", ",")} com as situações.
        </p>
      )}
    </SurfaceCard>
  );
}

function LinhaDaSituacao({
  s,
  fichas,
  aplicar,
}: {
  s: SituacaoView;
  fichas: Record<string, string>;
  aplicar: (a: Promise<{ ok: true; previsao: PrevisaoDoMesView } | { ok: false; erro: string }>) => Promise<boolean>;
}) {
  const [gravando, setGravando] = useState(false);
  const fazer = async (a: Promise<{ ok: true; previsao: PrevisaoDoMesView } | { ok: false; erro: string }>) => {
    setGravando(true);
    await aplicar(a);
    setGravando(false);
  };

  return (
    <li className={`flex flex-wrap items-start gap-x-4 gap-y-2 py-3 ${gravando ? "opacity-60" : ""}`}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${COR_DO_TIPO[s.tipo]}`} title={TIPOS_DE_SITUACAO.find((t) => t.tipo === s.tipo)?.explicacao}>
            {ROTULO_DO_TIPO[s.tipo]}
          </span>
          <span className="text-sm font-medium text-zinc-900">{s.titulo}</span>
          <span className="text-[11px] text-zinc-400">
            {ORIGEM[s.origem]}
            {s.estado === "confirmada" && s.origem !== "pessoa" ? " · confirmada" : ""}
            {s.inicio ? ` · desde ${s.inicio.slice(8, 10)}/${s.inicio.slice(5, 7)}` : ""}
          </span>
        </div>
        {s.detalhe && <p className="mt-1 text-xs leading-relaxed text-zinc-600">{s.detalhe}</p>}
        {s.casos.length > 0 && (
          <p className="mt-1 flex flex-wrap gap-x-2 text-[11px] text-zinc-500">
            {s.casos.map((id) =>
              fichas[id] ? (
                <Link key={id} href={`/reclame-aqui/${fichas[id]}`} className="font-medium text-violet-700 hover:underline">
                  ID {id}
                </Link>
              ) : (
                <span key={id}>ID {id}</span>
              )
            )}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-3">
        <div className="flex items-center rounded-xl border border-zinc-200" title="Reclamações a mais ou a menos no resto do mês">
          <button type="button" aria-label="Menos uma" disabled={gravando} onClick={() => void fazer(ajustarEfeito(s.id, s.efeito - 1))} className="px-2 py-1.5 text-zinc-500 hover:text-zinc-900">
            <Minus size={13} />
          </button>
          <span className={`min-w-8 text-center text-sm font-semibold tabular-nums ${s.efeito > 0 ? "text-rose-600" : s.efeito < 0 ? "text-emerald-600" : "text-zinc-500"}`}>{sinal(s.efeito)}</span>
          <button type="button" aria-label="Mais uma" disabled={gravando} onClick={() => void fazer(ajustarEfeito(s.id, s.efeito + 1))} className="px-2 py-1.5 text-zinc-500 hover:text-zinc-900">
            <Plus size={13} />
          </button>
        </div>
        {s.origem !== "pessoa" && s.estado !== "confirmada" && (
          <button type="button" disabled={gravando} onClick={() => void fazer(marcarSituacao(s.id, "confirmada"))} className="flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline">
            <Check size={13} /> É isso
          </button>
        )}
        {s.origem === "pessoa" ? (
          <button type="button" disabled={gravando} onClick={() => void fazer(apagarSituacao(s.id))} className="flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-rose-700">
            <X size={13} /> Apagar
          </button>
        ) : (
          <button type="button" disabled={gravando} onClick={() => void fazer(marcarSituacao(s.id, "descartada"))} className="flex items-center gap-1 text-xs font-medium text-zinc-500 hover:text-rose-700">
            <X size={13} /> Não é
          </button>
        )}
      </div>
    </li>
  );
}

function FormularioDeSituacao({
  onCancelar,
  onSalvar,
}: {
  onCancelar: () => void;
  onSalvar: (e: { titulo: string; detalhe: string; tipo: TipoDeSituacao; efeito: number; inicio?: string }) => Promise<boolean>;
}) {
  const [titulo, setTitulo] = useState("");
  const [detalhe, setDetalhe] = useState("");
  const [tipo, setTipo] = useState<TipoDeSituacao>("continua");
  const [efeito, setEfeito] = useState(1);
  const [inicio, setInicio] = useState("");
  const [salvando, setSalvando] = useState(false);

  const campo = "h-9 rounded-xl border border-zinc-200 px-3 text-sm outline-none transition-colors focus:border-violet-400";

  return (
    <form
      className="mt-3 grid gap-3 rounded-2xl bg-zinc-50 p-4 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto]"
      onSubmit={async (e) => {
        e.preventDefault();
        setSalvando(true);
        await onSalvar({ titulo, detalhe, tipo, efeito, inicio: inicio || undefined });
        setSalvando(false);
      }}
    >
      <input autoFocus value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="O que está acontecendo? Ex.: reajuste enviado aos clientes" className={campo} maxLength={80} />
      <select value={tipo} onChange={(e) => setTipo(e.target.value as TipoDeSituacao)} className={campo} title={TIPOS_DE_SITUACAO.find((t) => t.tipo === tipo)?.explicacao}>
        {TIPOS_DE_SITUACAO.map((t) => (
          <option key={t.tipo} value={t.tipo}>
            {t.rotulo}
          </option>
        ))}
      </select>
      <label className="flex items-center gap-2 text-xs text-zinc-600" title="Reclamações a mais ou a menos no resto do mês">
        Efeito
        <input type="number" value={efeito} onChange={(e) => setEfeito(Number(e.target.value))} className={`${campo} w-16 tabular-nums`} />
      </label>
      <input type="date" value={inicio} onChange={(e) => setInicio(e.target.value)} className={campo} title="Desde quando (opcional)" />
      <input value={detalhe} onChange={(e) => setDetalhe(e.target.value)} placeholder="Detalhe (opcional)" className={`${campo} sm:col-span-3`} maxLength={300} />
      <div className="flex items-center justify-end gap-2">
        <button type="button" onClick={onCancelar} className="rounded-xl px-3 py-2 text-sm text-zinc-500 hover:text-zinc-800">
          Cancelar
        </button>
        <button type="submit" disabled={salvando || !titulo.trim()} className="rounded-xl bg-violet-700 px-3.5 py-2 text-sm font-medium text-white hover:bg-violet-800 disabled:opacity-50">
          {salvando ? "Salvando…" : "Salvar"}
        </button>
      </div>
      <p className="text-[11px] text-zinc-500 sm:col-span-4">{TIPOS_DE_SITUACAO.find((t) => t.tipo === tipo)?.explicacao}</p>
    </form>
  );
}
