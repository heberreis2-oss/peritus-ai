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

function obterBaseUrl(request: NextRequest): string {
  const configuredUrl =
    process.env.APP_URL ?? process.env.NEXT_PUBLIC_APP_URL;

  if (configuredUrl) {
    return configuredUrl.replace(/\/$/, "");
  }

  const forwardedHost = request.headers.get("x-forwarded-host");
  const forwardedProtocol = request.headers.get("x-forwarded-proto");

  if (forwardedHost) {
    return `${forwardedProtocol ?? "https"}://${forwardedHost}`;
  }

  return request.nextUrl.origin;
}

function normalizarNomeArquivo(value: string): string {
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
  context: RouteContext,
) {
  try {
    const { id } = await context.params;

    if (!id) {
      return Response.json(
        {
          error: "Identificador da avaliação não informado.",
        },
        {
          status: 400,
        },
      );
    }

    const avaliacao = await prisma.avaliacao.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
      },
    });

    if (!avaliacao) {
      return Response.json(
        {
          error: "Avaliação não encontrada.",
        },
        {
          status: 404,
        },
      );
    }

    const baseUrl = obterBaseUrl(request);
    const cookie = request.headers.get("cookie");

    const pdf = await gerarLaudoPdf({
      avaliacaoId: id,
      baseUrl,
      cookie,
    });

    const nomeArquivo = normalizarNomeArquivo(
      `laudo-avaliacao-${id}`,
    );

    return new Response(new Uint8Array(pdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${nomeArquivo}.pdf"`,
        "Cache-Control": "no-store, max-age=0",
      },
    });
  } catch (error) {
    console.error("Erro ao gerar PDF do laudo:", error);

    return Response.json(
      {
        error: "Não foi possível gerar o PDF do laudo.",
      },
      {
        status: 500,
      },
    );
  }
}