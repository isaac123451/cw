"use server";

import { tryRole } from "@/lib/auth/guard";

/**
 * A última leitura do vigia (05/11/2026, Fase B). A cada volta ele lê a
 * lista da Cardápio Web no portal e grava o painel da nota
 * (`PainelDoPortal.lidoEm`): é o sinal de vida dele. O sino avisa quando o
 * sinal some por mais de 2 horas úteis — "esse vigia ele precisa ser bem
 * assertivo".
 */
export async function ultimaLeituraDoVigia(): Promise<string | null> {
  const ctx = await tryRole("LEITURA").catch(() => null);
  if (!ctx) return null;
  const linha = await ctx.prisma.painelDoPortal.findFirst({ orderBy: { lidoEm: "desc" }, select: { lidoEm: true } }).catch(() => null);
  return linha?.lidoEm.toISOString() ?? null;
}

export interface SaudeDosTelefonesDoNps {
  /** A última vez que a aba do portal gravou algum estabelecimento, em ISO. */
  ultimaBusca: string | null;
  /** Respostas dos últimos 7 dias, com estabelecimento, ainda sem telefone e nunca conferidas. */
  esperando: number;
  /** A mais antiga delas (quando respondeu), em ISO. */
  maisAntiga: string | null;
}

/**
 * Os telefones do NPS pelo portal (16/12/2026). A busca roda na aba do portal
 * da Cardápio Web, pela extensão; em 15/12 ela parou às 15:26 (o Chrome ficou
 * com a parte de fundo da extensão velha) e ninguém soube por um dia. O sinal
 * de vida é `portalConferidoEm`; o sino avisa quando ele some e há resposta
 * esperando — ver `buildNotifications` ("telefones-nps-parados").
 */
export async function saudeDosTelefonesDoNps(): Promise<SaudeDosTelefonesDoNps | null> {
  const ctx = await tryRole("LEITURA", "nps").catch(() => null);
  if (!ctx) return null;
  const semana = new Date(Date.now() - 7 * 86_400_000);
  const esperandoOnde = { OR: [{ phone: null }, { phone: "" }], externalCompanyId: { not: null }, portalConferidoEm: null, respondedAt: { gte: semana } };
  const [ultima, esperando, maisAntiga] = await Promise.all([
    ctx.prisma.npsResponse.findFirst({ where: { portalConferidoEm: { not: null } }, orderBy: { portalConferidoEm: "desc" }, select: { portalConferidoEm: true } }),
    ctx.prisma.npsResponse.count({ where: esperandoOnde }),
    ctx.prisma.npsResponse.findFirst({ where: esperandoOnde, orderBy: { respondedAt: "asc" }, select: { respondedAt: true } }),
  ]).catch(() => [null, 0, null] as const);
  return {
    ultimaBusca: ultima?.portalConferidoEm?.toISOString() ?? null,
    esperando,
    maisAntiga: maisAntiga?.respondedAt.toISOString() ?? null,
  };
}
