/**
 * Ponte entre o banco novo (Supabase, snake_case) e as regras que vieram
 * prontas do CW Reputação (índice do RA, NPS, SLA, previsão).
 *
 * As regras foram escritas sobre o formato antigo (`Case`, `NpsResponseView`).
 * Em vez de reescrever 6 mil linhas testadas, as telas leem do banco e passam
 * por aqui. Regra: NUNCA calcule nota, índice ou prazo fora destes arquivos.
 *
 * Exemplo:
 *   const { data } = await supabase.from("casos").select(SELECT_CASO_RA).eq("canal", "reclame_aqui");
 *   const casos = (data ?? []).map(paraCaso);
 *   const resumo = reputacaoDoPeriodo(casos, "6m", inicio, fim);
 */
import type { Case, Prioridade } from "./case";
import type { NpsResponseView } from "./nps";
import { diaNaOperacao } from "./reputation.service";

/** O select do Supabase que traz tudo o que `paraCaso` precisa. */
export const SELECT_CASO_RA = `
  id, canal, codigo_externo, titulo, descricao, prioridade, aberto_em, primeiro_contato_em, encerrado_em, atualizado_em,
  conta:contas(id, nome, documento, cidade, uf, telefone, email),
  contato:contatos(nome, telefone, email),
  categoria:categorias!casos_categoria_id_fkey(nome),
  subcategoria:categorias!casos_subcategoria_id_fkey(nome),
  causa:causas_raiz(nome),
  etapa:etapas(nome, papel),
  responsavel:perfis(nome),
  ra:casos_ra(*),
  tags:caso_tags(tag:tags(nome))
`;

/** O select que traz tudo o que `paraNps` precisa. */
export const SELECT_CASO_NPS = `
  id, codigo_externo, titulo, descricao, aberto_em, primeiro_contato_em, prazo_em, encerrado_em, desfecho,
  conta:contas(id, nome, id_no_portal, telefone, email),
  contato:contatos(nome, telefone, email),
  causa:causas_raiz(nome),
  etapa:etapas(nome, papel),
  responsavel:perfis(nome),
  nps:casos_nps(*),
  interacoes(id, tipo, meio, resultado, texto, criado_em, autor:perfis(nome))
`;

type Um<T> = T | T[] | null | undefined;
const um = <T>(x: Um<T>): T | undefined => (Array.isArray(x) ? x[0] : (x ?? undefined));

const FINAIS = new Set(["resolvido", "nao_resolvido", "sem_retorno", "sem_tratativa"]);

const PRIORIDADE: Record<string, Prioridade> = { urgente: "Urgente", alta: "Alta", normal: "Normal", baixa: "Normal" };

/* eslint-disable @typescript-eslint/no-explicit-any */

/** Uma linha de `casos` (com `SELECT_CASO_RA`) no formato que as regras do RA leem. */
export function paraCaso(l: any): Case {
  const ra = um<any>(l.ra) ?? {};
  const conta = um<any>(l.conta) ?? {};
  const contato = um<any>(l.contato) ?? {};
  const etapa = um<any>(l.etapa) ?? {};
  const respondida = Boolean((ra.resposta_publica ?? "").trim());
  return {
    id: l.id,
    dbId: l.id,
    idRa: l.codigo_externo ?? undefined,
    protocol: l.codigo_externo ? `ID ${l.codigo_externo}` : l.id,
    company: conta.nome ?? "",
    document: conta.documento ?? undefined,
    establishmentId: conta.id ?? undefined,
    customer: ra.consumidor ?? contato.nome ?? "",
    email: contato.email ?? conta.email ?? undefined,
    phone: contato.telefone ?? conta.telefone ?? undefined,
    city: conta.cidade ?? undefined,
    state: conta.uf ?? undefined,
    source: "Reclame Aqui",
    category: um<any>(l.categoria)?.nome ?? "Sem categoria",
    subcategory: um<any>(l.subcategoria)?.nome ?? undefined,
    priority: PRIORIDADE[l.prioridade] ?? "Normal",
    primeiroContatoEm: l.primeiro_contato_em ?? undefined,
    causaRaiz: um<any>(l.causa)?.nome ?? undefined,
    encerradoEm: l.encerrado_em ?? undefined,
    status: etapa.nome ?? "",
    owner: um<any>(l.responsavel)?.nome ?? undefined,
    title: l.titulo,
    description: l.descricao ?? "",
    publicResponse: ra.resposta_publica ?? undefined,
    publicResponseAt: ra.respondida_em ?? undefined,
    respondida,
    score: ra.nota ?? undefined,
    evaluated: Boolean(ra.avaliada),
    scoreDisregarded: Boolean(ra.desconsiderada),
    evaluatedAt: ra.avaliada_em ?? undefined,
    raUrl: ra.link ?? undefined,
    consideracaoFinal: ra.consideracao_final ?? undefined,
    resolved: Boolean(ra.resolvido),
    wouldDoBusiness: Boolean(ra.voltaria),
    sla: "",
    /* As regras contam pelo dia da reclamação, no fuso de Brasília. */
    createdAt: diaNaOperacao(l.aberto_em),
    updatedAt: l.atualizado_em ?? undefined,
    tags: (l.tags ?? []).map((t: any) => um<any>(t.tag)?.nome).filter(Boolean),
  } as Case;
}

/**
 * Uma linha de `casos` do NPS (com `SELECT_CASO_NPS`) no formato das regras do NPS.
 * O status final vira "[Encerrado] <nome>" — é o mecanismo que as regras usam
 * para saber que o ciclo fechou (`isEncerrado`).
 */
export function paraNps(l: any): NpsResponseView {
  const n = um<any>(l.nps) ?? {};
  const conta = um<any>(l.conta) ?? {};
  const contato = um<any>(l.contato) ?? {};
  const etapa = um<any>(l.etapa) ?? {};
  const final = FINAIS.has(etapa.papel);
  const tentativas = (l.interacoes ?? []).filter((i: any) => i.tipo === "tentativa");
  return {
    id: l.id,
    score: n.nota,
    comment: n.comentario ?? "",
    respondedAt: l.aberto_em,
    customer: contato.email ?? conta.email ?? l.id,
    customerName: contato.nome ?? undefined,
    email: contato.email ?? conta.email ?? undefined,
    phone: contato.telefone ?? conta.telefone ?? undefined,
    company: conta.nome ?? undefined,
    establishmentId: conta.id ?? undefined,
    kind: n.tipo_tratativa ?? undefined,
    rootCause: um<any>(l.causa)?.nome ?? undefined,
    status: final ? `[Encerrado] ${etapa.nome}` : (etapa.nome ?? "Novo"),
    owner: um<any>(l.responsavel)?.nome ?? undefined,
    firstContactDueAt: l.prazo_em ?? l.aberto_em,
    firstContactAt: l.primeiro_contato_em ?? undefined,
    confirmedAt: n.confirmado_em ?? undefined,
    closedAt: l.encerrado_em ?? undefined,
    outcome: l.desfecho ?? undefined,
    reviewAsked: false,
    testimonialAsked: false,
    referralAsked: false,
    source: "Wootric",
    externalId: l.codigo_externo ?? undefined,
    externalCompanyId: conta.id_no_portal ?? undefined,
    churnRisk: false,
    moodAfter: n.humor_depois ?? undefined,
    attempts: tentativas.map((t: any) => ({
      id: t.id,
      channel: t.meio ?? "WhatsApp",
      note: t.texto ?? "",
      actor: um<any>(t.autor)?.nome ?? "",
      resultado: t.resultado === "sem_resposta" ? "sem-resposta" : (t.resultado ?? "sem-resposta"),
      createdAt: t.criado_em,
    })),
    wootricNotes: [],
    notes: [],
  } as unknown as NpsResponseView;
}
