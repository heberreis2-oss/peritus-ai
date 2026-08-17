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

function obterBaseUrl(
  request: NextRequest,
): string {
  const configuredUrl =
    process.env.APP_URL ??
    process.env.NEXT_PUBLIC_APP_URL;

  if (configuredUrl) {
    return configuredUrl.replace(/\/$/, "");
  }

  const forwardedHost =
    request.headers.get(
      "x-forwarded-host",
    );

  const forwardedProtocol =
    request.headers.get(
      "x-forwarded-proto",
    );

  if (forwardedHost) {
    return `${
      forwardedProtocol ?? "https"
    }://${forwardedHost}`;
  }

  return request.nextUrl.origin;
}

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
      modoSolicitado === "final"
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

    const baseUrl =
      obterBaseUrl(request);

    const cookie =
      request.headers.get("cookie");

    const pdf =
      await gerarLaudoPdf({
        avaliacaoId:
          laudo.avaliacaoId,

        baseUrl,

        cookie,

        modo,
      });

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