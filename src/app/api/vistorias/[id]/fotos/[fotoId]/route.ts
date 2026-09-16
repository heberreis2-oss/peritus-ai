import { unlink } from "fs/promises";
import path from "path";

import { NextResponse } from "next/server";

import { obterUsuarioSessao } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type ContextoRota = {
  params: Promise<{
    id: string;
    fotoId: string;
  }>;
};

type CorpoAtualizacao = {
  legenda?: unknown;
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

function obterCaminhoFisico(
  caminhoPublico: string,
) {
  const caminhoNormalizado = caminhoPublico
    .replace(/^\/+/, "")
    .split("/")
    .join(path.sep);

  return path.join(
    process.cwd(),
    "public",
    caminhoNormalizado,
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

  const { id: vistoriaId, fotoId } =
    await contexto.params;

  let corpo: CorpoAtualizacao;

  try {
    corpo =
      (await request.json()) as CorpoAtualizacao;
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

  const possuiLegenda = "legenda" in corpo;
  const possuiAmbienteId =
    "ambienteId" in corpo;

  if (
    !possuiLegenda &&
    !possuiAmbienteId
  ) {
    return respostaErro(
      "Informe a legenda ou o ambiente da foto.",
      400,
    );
  }

  let legendaTratada:
    | string
    | null
    | undefined;

  let ambienteIdTratado:
    | string
    | null
    | undefined;

  if (possuiLegenda) {
    if (typeof corpo.legenda !== "string") {
      return respostaErro(
        "A legenda deve ser um texto.",
        400,
      );
    }

    const legenda = corpo.legenda.trim();

    if (legenda.length > 500) {
      return respostaErro(
        "A legenda deve ter no máximo 500 caracteres.",
        400,
      );
    }

    legendaTratada =
      legenda.length > 0 ? legenda : null;
  }

  if (possuiAmbienteId) {
    if (
      corpo.ambienteId !== null &&
      typeof corpo.ambienteId !== "string"
    ) {
      return respostaErro(
        "O ambiente informado é inválido.",
        400,
      );
    }

    if (typeof corpo.ambienteId === "string") {
      const ambienteId =
        corpo.ambienteId.trim();

      ambienteIdTratado =
        ambienteId.length > 0
          ? ambienteId
          : null;
    } else {
      ambienteIdTratado = null;
    }
  }

  try {
    const foto =
      await prisma.fotoVistoria.findFirst({
        where: {
          id: fotoId,
          vistoriaId,
        },
        select: {
          id: true,
          ambienteId: true,
        },
      });

    if (!foto) {
      return respostaErro(
        "Foto não encontrada para esta vistoria.",
        404,
      );
    }

    if (
      possuiAmbienteId &&
      ambienteIdTratado
    ) {
      const ambiente =
        await prisma.ambienteVistoria.findFirst({
          where: {
            id: ambienteIdTratado,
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

    const fotoAtualizada =
      await prisma.fotoVistoria.update({
        where: {
          id: foto.id,
        },
        data: {
          ...(possuiLegenda
            ? {
                legenda: legendaTratada,
              }
            : {}),
          ...(possuiAmbienteId
            ? {
                ambienteId:
                  ambienteIdTratado,
              }
            : {}),
        },
        select: {
          id: true,
          legenda: true,
          ambienteId: true,
        },
      });

    return NextResponse.json({
      sucesso: true,
      mensagem:
        "Foto atualizada com sucesso.",
      foto: fotoAtualizada,
    });
  } catch (erro) {
    console.error(
      "Erro ao atualizar a foto da vistoria:",
      erro,
    );

    return respostaErro(
      "Não foi possível atualizar a foto.",
      500,
    );
  }
}

export async function DELETE(
  _request: Request,
  contexto: ContextoRota,
) {
  const usuario = await obterUsuarioSessao();

  if (!usuario) {
    return respostaErro(
      "Usuário não autenticado.",
      401,
    );
  }

  const { id: vistoriaId, fotoId } =
    await contexto.params;

  try {
    const foto =
      await prisma.fotoVistoria.findFirst({
        where: {
          id: fotoId,
          vistoriaId,
        },
        select: {
          id: true,
          arquivo: true,
          vistoriaId: true,
          ambienteId: true,
        },
      });

    if (!foto) {
      return respostaErro(
        "Foto não encontrada para esta vistoria.",
        404,
      );
    }

    await prisma.fotoVistoria.delete({
      where: {
        id: foto.id,
      },
    });

    const caminhoFisico =
      obterCaminhoFisico(foto.arquivo);

    try {
      await unlink(caminhoFisico);
    } catch (erro) {
      const codigo =
        erro &&
        typeof erro === "object" &&
        "code" in erro
          ? String(erro.code)
          : "";

      if (codigo !== "ENOENT") {
        console.error(
          "Não foi possível remover o arquivo físico da foto:",
          erro,
        );
      }
    }

    const fotosRestantes =
      await prisma.fotoVistoria.findMany({
        where: {
          vistoriaId: foto.vistoriaId,
          ambienteId: foto.ambienteId,
        },
        orderBy: [
          {
            ordem: "asc",
          },
          {
            criadoEm: "asc",
          },
        ],
        select: {
          id: true,
        },
      });

    if (fotosRestantes.length > 0) {
      await prisma.$transaction(
        fotosRestantes.map(
          (item, indice) =>
            prisma.fotoVistoria.update({
              where: {
                id: item.id,
              },
              data: {
                ordem: indice,
              },
            }),
        ),
      );
    }

    return NextResponse.json({
      sucesso: true,
      mensagem:
        "Foto excluída com sucesso.",
    });
  } catch (erro) {
    console.error(
      "Erro ao excluir foto da vistoria:",
      erro,
    );

    return respostaErro(
      "Não foi possível excluir a foto.",
      500,
    );
  }
}
