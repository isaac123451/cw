import { getSession } from "@/lib/auth/session";
import { lerSituacoesAgora } from "@/lib/actions/previsaoDoMes";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * A leitura do mês pela IA (15/12/2026) — ver `lib/models/previsaoDoMes.ts`.
 *
 * Por rota e não por server action: a IA leva de 5 a 30 s, e as actions de
 * uma aba andam em fila — "Ler de novo" travaria qualquer outro clique da
 * tela até a IA responder. A checagem de acesso é a da própria action.
 */
export async function POST() {
  if (!(await getSession())) return Response.json({ ok: false, erro: "Entre na aplicação." }, { status: 401 });
  const r = await lerSituacoesAgora();
  return Response.json(r, { status: r.ok ? 200 : 400, headers: { "Cache-Control": "no-store" } });
}
