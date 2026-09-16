import { NextResponse } from "next/server";

import { obterUsuarioSessao } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type ContextoRota = {
  params: Promise<{
    id: string;
  }>;
};

type CorpoReordenacao = {
  fotoIds?: unknown;
  ambienteId?: unknown;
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
  const usuario = await obterUsuarioSessao();

  if (!usuario) {
    return respostaErro(
      "Usuário não autenticado.",
      401,
    );
  }

  const { id: vistoriaId } =
    await contexto.params;

  let corpo: CorpoReordenacao;

  try {
    corpo =
      (await request.json()) as CorpoReordenacao;
  } catch {
    return respostaErro(
      "O corpo da requisição é inválido.",
      400,
    );
  }

  if (
    !corpo ||
    typeof corpo !== "object" ||
    Array.isArray(corpo)
  ) {
    return respostaErro(
      "O corpo da requisição é inválido.",
      400,
    );
  }

  const fotoIds = corpo.fotoIds;

  if (
    !Array.isArray(fotoIds) ||
    fotoIds.some(
      (fotoId) =>
        typeof fotoId !== "string",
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

  let ambienteId: string | null = null;

  if (
    corpo.ambienteId !== undefined &&
    corpo.ambienteId !== null
  ) {
    if (
      typeof corpo.ambienteId !== "string"
    ) {
      return respostaErro(
        "O ambiente informado é inválido.",
        400,
      );
    }

    const ambienteIdTratado =
      corpo.ambienteId.trim();

    ambienteId =
      ambienteIdTratado.length > 0
        ? ambienteIdTratado
        : null;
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

    if (ambienteId) {
      const ambiente =
        await prisma.ambienteVistoria.findFirst({
          where: {
            id: ambienteId,
            vistoriaId,
          },
          select: {
            id: true,
          },
        });

      if (!ambiente) {
        return respostaErro(
          "Ambiente não encontrado para esta vistoria.",
          404,
        );
      }
    }

    const fotosCadastradas =
      await prisma.fotoVistoria.findMany({
        where: {
          vistoriaId,
          ambienteId,
        },
        select: {
          id: true,
        },
      });

    if (
      fotosCadastradas.length !==
      fotoIds.length
    ) {
      return respostaErro(
        ambienteId
          ? "A nova ordem deve conter todas as fotos deste ambiente."
          : "A nova ordem deve conter todas as fotos gerais da vistoria.",
        400,
      );
    }

    const idsCadastrados = new Set(
      fotosCadastradas.map(
        (foto) => foto.id,
      ),
    );

    const possuiFotoInvalida =
      fotoIds.some(
        (fotoId) =>
          !idsCadastrados.has(fotoId),
      );

    if (possuiFotoInvalida) {
      return respostaErro(
        ambienteId
          ? "Uma ou mais fotos não pertencem a este ambiente."
          : "Uma ou mais fotos não pertencem à galeria geral desta vistoria.",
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
      "Erro ao atualizar a ordem das fotos da vistoria:",
      erro,
    );

    return respostaErro(
      "Não foi possível salvar a nova ordem das fotos.",
      500,
    );
  }
}
