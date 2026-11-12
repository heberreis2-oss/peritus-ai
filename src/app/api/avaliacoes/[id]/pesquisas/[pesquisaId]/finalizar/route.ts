import { NextResponse } from "next/server";

import { finalizarPesquisaMercado } from "@/app/avaliacoes/[id]/pesquisas/actions";

export const runtime = "nodejs";

type ContextoRota = {
  params: Promise<{
    id: string;
    pesquisaId: string;
  }>;
};

export async function POST(
  _request: Request,
  contexto: ContextoRota,
) {
  const { id, pesquisaId } = await contexto.params;

  try {
    await finalizarPesquisaMercado(id, pesquisaId, false);

    return NextResponse.json({
      sucesso: true,
    });
  } catch (error) {
    console.error("Erro ao finalizar pesquisa pela API:", error);

    return NextResponse.json(
      {
        sucesso: false,
        mensagem:
          error instanceof Error
            ? error.message
            : "Não foi possível finalizar a pesquisa.",
      },
      {
        status: 400,
      },
    );
  }
}
