"use server";

import { requireRole, SemPermissao, tryRole } from "@/lib/auth/guard";
import { ehTipoDeSituacao, limitarEfeito, type EstadoDaSituacao, type TipoDeSituacao } from "@/lib/models/previsaoDoMes";
import { mesDe } from "@/lib/models/previsaoDeReclamacoes";
import { lerSituacoesDoMes, previsaoDoMes, regravarLeituraDoDia, type PrevisaoDoMesView } from "@/lib/services/previsaoDoMes.service";
import { hojeNaOperacao } from "@/lib/services/reputation.service";

/**
 * A previsão do mês na Análise do Reclame Aqui (15/12/2026) — ver
 * `lib/models/previsaoDoMes.ts`. Ler é de quem vê o módulo; mexer nas
 * situações, de quem trabalha nele.
 */

type Resultado = { ok: true; previsao: PrevisaoDoMesView } | { ok: false; erro: string };

async function quemMexe() {
  try {
    return await requireRole("AGENTE", "reclame-aqui");
  } catch (erro) {
    if (erro instanceof SemPermissao) return null;
    throw erro;
  }
}

export async function lerPrevisaoDoMes(): Promise<PrevisaoDoMesView | null> {
  const ctx = await tryRole("LEITURA", "reclame-aqui");
  if (!ctx) return null;
  try {
    return await previsaoDoMes(ctx.prisma);
  } catch (erro) {
    console.error("[previsão do mês] ler", erro);
    return null;
  }
}

/** A leitura da IA — a do dia (a tela pede quando ainda não houve) ou o "Ler de novo". */
export async function lerSituacoesAgora(): Promise<Resultado> {
  const ctx = await tryRole("LEITURA", "reclame-aqui");
  if (!ctx) return { ok: false, erro: "Sem acesso ao Reclame Aqui." };
  try {
    return { ok: true, previsao: await lerSituacoesDoMes(ctx.prisma) };
  } catch (erro) {
    console.error("[previsão do mês] leitura", erro);
    return { ok: false, erro: "Não deu para ler o mês agora. Tente de novo em instantes." };
  }
}

async function nomeDe(ctx: NonNullable<Awaited<ReturnType<typeof quemMexe>>>) {
  const u = await ctx.prisma.user.findUnique({ where: { id: ctx.userId }, select: { name: true } });
  return u?.name ?? null;
}

/** Uma situação que só a equipe sabe. Depois de gravar, a tela pede a releitura. */
export async function registrarSituacao(entrada: { titulo: string; detalhe?: string; tipo: TipoDeSituacao; efeito: number; inicio?: string }): Promise<Resultado> {
  const ctx = await quemMexe();
  if (!ctx) return { ok: false, erro: "Sem permissão para registrar." };
  const titulo = entrada.titulo?.trim().slice(0, 80);
  if (!titulo) return { ok: false, erro: "Escreva o que está acontecendo." };
  if (!ehTipoDeSituacao(entrada.tipo)) return { ok: false, erro: "Escolha o tipo." };
  try {
    const atual = await previsaoDoMes(ctx.prisma);
    await ctx.prisma.situacaoDaPrevisao.create({
      data: {
        mes: mesDe(hojeNaOperacao()),
        titulo,
        detalhe: (entrada.detalhe ?? "").trim().slice(0, 300),
        tipo: entrada.tipo,
        efeito: limitarEfeito(Number(entrada.efeito) || 0, atual.conta),
        inicio: entrada.inicio && /^\d{4}-\d{2}-\d{2}$/.test(entrada.inicio) ? entrada.inicio : null,
        origem: "pessoa",
        estado: "confirmada",
        criadoPor: await nomeDe(ctx),
      },
    });
    /* A conta já vale com a situação; a tela pede à IA que releia o mês com o fato novo. */
    return { ok: true, previsao: await regravarLeituraDoDia(ctx.prisma) };
  } catch (erro) {
    console.error("[previsão do mês] registrar", erro);
    return { ok: false, erro: "O banco não aceitou a gravação agora. Tente de novo em instantes." };
  }
}

/** Confirmar ("é isso mesmo"), descartar ("não é isso") ou voltar a ativa. */
export async function marcarSituacao(id: string, estado: EstadoDaSituacao): Promise<Resultado> {
  const ctx = await quemMexe();
  if (!ctx) return { ok: false, erro: "Sem permissão." };
  if (!["ativa", "confirmada", "descartada"].includes(estado)) return { ok: false, erro: "Estado inválido." };
  try {
    await ctx.prisma.situacaoDaPrevisao.update({ where: { id }, data: { estado } });
    return { ok: true, previsao: await regravarLeituraDoDia(ctx.prisma) };
  } catch (erro) {
    console.error("[previsão do mês] marcar", erro);
    return { ok: false, erro: "Não deu para gravar agora." };
  }
}

/** Corrigir o efeito de uma situação — passa a valer como confirmada. */
export async function ajustarEfeito(id: string, efeito: number): Promise<Resultado> {
  const ctx = await quemMexe();
  if (!ctx) return { ok: false, erro: "Sem permissão." };
  try {
    const atual = await previsaoDoMes(ctx.prisma);
    await ctx.prisma.situacaoDaPrevisao.update({ where: { id }, data: { efeito: limitarEfeito(Number(efeito) || 0, atual.conta), estado: "confirmada" } });
    return { ok: true, previsao: await regravarLeituraDoDia(ctx.prisma) };
  } catch (erro) {
    console.error("[previsão do mês] efeito", erro);
    return { ok: false, erro: "Não deu para gravar agora." };
  }
}

/** Apagar uma situação registrada por pessoa (a da IA se descarta, para não voltar). */
export async function apagarSituacao(id: string): Promise<Resultado> {
  const ctx = await quemMexe();
  if (!ctx) return { ok: false, erro: "Sem permissão." };
  try {
    await ctx.prisma.situacaoDaPrevisao.deleteMany({ where: { id, origem: "pessoa" } });
    return { ok: true, previsao: await regravarLeituraDoDia(ctx.prisma) };
  } catch (erro) {
    console.error("[previsão do mês] apagar", erro);
    return { ok: false, erro: "Não deu para apagar agora." };
  }
}
