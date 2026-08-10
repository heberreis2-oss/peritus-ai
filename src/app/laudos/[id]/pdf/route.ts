import { gerarLaudoPdf } from "@/lib/pdf/gerarLaudoPdf";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(
  request: Request,
  { params }: RouteContext,
) {
  const { id } = await params;

  const laudo =
    await prisma.laudo.findUnique({
      where: {
        id,
      },

      select: {
        codigo: true,
        avaliacaoId: true,
        status: true,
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

  try {
    const url = new URL(
      request.url,
    );

    const modoInformado =
      url.searchParams.get(
        "modo",
      );

    const modo =
      modoInformado === "final"
        ? "final"
        : "rascunho";

    const baseUrl =
      url.origin;

    const cookie =
      request.headers.get(
        "cookie",
      );

    const pdf =
      await gerarLaudoPdf({
        avaliacaoId:
          laudo.avaliacaoId,

        baseUrl,

        cookie,

        modo,
      });

    const nomeArquivo =
      `${laudo.codigo}.pdf`;

    return new Response(
      new Uint8Array(pdf),
      {
        status: 200,

        headers: {
          "Content-Type":
            "application/pdf",

          "Content-Disposition":
            `attachment; filename="${nomeArquivo}"`,

          "Cache-Control":
            "no-store",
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