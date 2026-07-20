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
  _request: Request,
  { params }: RouteContext,
) {
  const { id } = await params;

  const laudo = await prisma.laudo.findUnique({
    where: {
      id,
    },
    select: {
      codigo: true,
      titulo: true,
      tipo: true,
      finalidade: true,
      dataEmissao: true,
      valorAvaliado: true,
      metodoAvaliacao: true,
      grauFundamentacao: true,
      responsavelTecnico: true,
      registroProfissional: true,
      descricaoImovel: true,
      conclusao: true,
      observacoes: true,
      status: true,

      cliente: {
        select: {
          codigo: true,
          nome: true,
          cpfCnpj: true,
          email: true,
          telefone: true,
          celular: true,
        },
      },

      imovel: {
        select: {
          codigo: true,
          titulo: true,
          tipo: true,
          cep: true,
          logradouro: true,
          numero: true,
          complemento: true,
          bairro: true,
          cidade: true,
          estado: true,
          areaTerreno: true,
          areaConstruida: true,
          areaPrivativa: true,
        },
      },

      avaliacao: {
        select: {
          codigo: true,
          titulo: true,
          status: true,
        },
      },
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

  try {
    const { bytes, nomeArquivo } =
      await gerarLaudoPdf(laudo);

    return new Response(
      Buffer.from(bytes),
      {
        status: 200,
        headers: {
          "Content-Type":
            "application/pdf",
          "Content-Disposition":
            `attachment; filename="${nomeArquivo}"`,
          "Cache-Control": "no-store",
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