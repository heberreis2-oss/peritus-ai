import { NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";

type ContextoRota = {
  params: Promise<{
    id: string;
  }>;
};

function respostaErro(
  mensagem: string,
  status: number,
) {
  return NextResponse.json(
    {
      sucesso: false,
      mensagem,
    },
    {
      status,
    },
  );
}

export async function PATCH(
  request: Request,
  contexto: ContextoRota,
) {
  const { id: vistoriaId } = await contexto.params;

  let corpo: unknown;

  try {
    corpo = await request.json();
  } catch {
    return respostaErro(
      "O corpo da requisição é inválido.",
      400,
    );
  }

  if (
    !corpo ||
    typeof corpo !== "object" ||
    !("fotoIds" in corpo)
  ) {
    return respostaErro(
      "Informe a nova ordem das fotos.",
      400,
    );
  }

  const fotoIds = (
    corpo as {
      fotoIds: unknown;
    }
  ).fotoIds;

  if (
    !Array.isArray(fotoIds) ||
    fotoIds.some(
      (fotoId) => typeof fotoId !== "string",
    )
  ) {
    return respostaErro(
      "A lista de fotos é inválida.",
      400,
    );
  }

  const idsUnicos = new Set(fotoIds);

  if (idsUnicos.size !== fotoIds.length) {
    return respostaErro(
      "A lista contém fotos repetidas.",
      400,
    );
  }

  try {
    const vistoria =
      await prisma.vistoria.findUnique({
        where: {
          id: vistoriaId,
        },
        select: {
          id: true,
        },
      });

    if (!vistoria) {
      return respostaErro(
        "Vistoria não encontrada.",
        404,
      );
    }

    const fotosCadastradas =
      await prisma.fotoVistoria.findMany({
        where: {
          vistoriaId,
        },
        select: {
          id: true,
        },
      });

    if (
      fotosCadastradas.length !== fotoIds.length
    ) {
      return respostaErro(
        "A nova ordem deve conter todas as fotos da vistoria.",
        400,
      );
    }

    const idsCadastrados = new Set(
      fotosCadastradas.map((foto) => foto.id),
    );

    const possuiFotoInvalida =
      fotoIds.some(
        (fotoId) =>
          !idsCadastrados.has(fotoId),
      );

    if (possuiFotoInvalida) {
      return respostaErro(
        "Uma ou mais fotos não pertencem a esta vistoria.",
        400,
      );
    }

    await prisma.$transaction(
      fotoIds.map((fotoId, indice) =>
        prisma.fotoVistoria.update({
          where: {
            id: fotoId,
          },
          data: {
            ordem: indice,
          },
        }),
      ),
    );

    return NextResponse.json({
      sucesso: true,
      mensagem:
        "Ordem das fotos atualizada com sucesso.",
    });
  } catch (erro) {
    console.error(
      "Erro ao atualizar a ordem das fotos:",
      erro,
    );

    return respostaErro(
      "Não foi possível salvar a nova ordem das fotos.",
      500,
    );
  }
}