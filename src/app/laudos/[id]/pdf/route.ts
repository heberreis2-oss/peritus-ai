import { obterUsuarioSessao } from "@/lib/auth";
import { lerPdfPreservado } from "@/lib/laudos/arquivoPreservado";
import { obterOrigemServidor } from "@/lib/arquivos/origemServidor";
import { gerarLaudoPdf } from "@/lib/pdf/gerarLaudoPdf";
import { prisma } from "@/lib/prisma";
import type { NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

type ModoLaudo = "rascunho" | "final";

function normalizarNomeArquivo(
  value: string,
): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9-_]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

export async function GET(
  request: NextRequest,
  { params }: RouteContext,
) {
  if (!(await obterUsuarioSessao())) return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
  try {
    const { id } = await params;

    if (!id) {
      return Response.json(
        {
          error:
            "Identificador do laudo não informado.",
        },
        {
          status: 400,
        },
      );
    }

    const laudo =
      await prisma.laudo.findUnique({
        where: {
          id,
        },

        select: {
          id: true,
          codigo: true,
          avaliacaoId: true,
          status: true,
          dataEmissao: true,
          arquivoUrl: true,
        },
      });

    if (!laudo) {
      return Response.json(
        {
          error: "Laudo não encontrado.",
        },
        {
          status: 404,
        },
      );
    }

    if (!laudo.avaliacaoId) {
      return Response.json(
        {
          error:
            "O laudo não possui uma avaliação vinculada.",
        },
        {
          status: 400,
        },
      );
    }

    if (laudo.status === "CANCELADO") {
      return Response.json(
        {
          error:
            "Não é possível gerar PDF de um laudo cancelado.",
        },
        {
          status: 409,
        },
      );
    }

    const modoSolicitado =
      request.nextUrl.searchParams.get(
        "modo",
      );

    const modo: ModoLaudo =
      laudo.status === "CONCLUIDO" || modoSolicitado === "final"
        ? "final"
        : "rascunho";

    if (
      modo === "final" &&
      laudo.status !== "CONCLUIDO"
    ) {
      return Response.json(
        {
          error:
            "O laudo precisa ser emitido antes da geração do PDF oficial.",
        },
        {
          status: 409,
        },
      );
    }

    if (modo === "final" && !laudo.arquivoUrl?.startsWith("/api/arquivos/laudos/")) {
      return Response.json({ error: "Este laudo não possui PDF preservado. Emita uma nova versão; o original não será regenerado." }, { status: 409, headers: { "Cache-Control": "no-store" } });
    }
    const pdf = modo === "final"
      ? await lerPdfPreservado(laudo.arquivoUrl!)
      : await gerarLaudoPdf({ avaliacaoId: laudo.avaliacaoId, laudoId: laudo.id, baseUrl: obterOrigemServidor(), cookie: request.headers.get("cookie"), modo });

    const identificadorArquivo =
      laudo.codigo || id;

    const nomeArquivo =
      normalizarNomeArquivo(
        modo === "final"
          ? `laudo-oficial-${identificadorArquivo}`
          : `rascunho-laudo-${identificadorArquivo}`,
      );

    return new Response(
      new Uint8Array(pdf),
      {
        status: 200,

        headers: {
          "Content-Type":
            "application/pdf",

          "Content-Disposition":
            `attachment; filename="${nomeArquivo}.pdf"`,

          "Cache-Control":
            "no-store, max-age=0",
        },
      },
    );
  } catch (error) {
    console.error(
      "Erro ao gerar o PDF do laudo:",
      error,
    );

    return Response.json(
      {
        error:
          "Não foi possível gerar o PDF do laudo.",
      },
      {
        status: 500,
      },
    );
  }
}