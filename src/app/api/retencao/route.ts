import { processarRetencao } from "@/lib/retencao/servico";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(
  request: NextRequest,
) {
  const segredo =
    process.env.RETENCAO_CRON_SECRET?.trim();

  if (!segredo) {
    return Response.json(
      {
        erro:
          "A rotina automática de retenção não está configurada.",
      },
      { status: 503 },
    );
  }

  const autorizacao =
    request.headers.get("authorization");

  if (autorizacao !== `Bearer ${segredo}`) {
    return Response.json(
      { erro: "Não autorizado." },
      { status: 401 },
    );
  }

  const resultado =
    await processarRetencao();

  return Response.json({
    sucesso: true,
    ...resultado,
  });
}
