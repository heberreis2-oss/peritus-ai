import { unlink } from "fs/promises";
import path from "path";

import { NextResponse } from "next/server";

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
  ambiente?: unknown;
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

function obterCaminhoFisico(caminhoPublico: string) {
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
  const { id, fotoId } = await contexto.params;

  let corpo: CorpoAtualizacao;

  try {
    corpo = (await request.json()) as CorpoAtualizacao;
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
  const possuiAmbiente = "ambiente" in corpo;

  if (!possuiLegenda && !possuiAmbiente) {
    return respostaErro(
      "Informe a legenda ou o ambiente da foto.",
      400,
    );
  }

  let legendaTratada: string | null | undefined;
  let ambienteTratado: string | null | undefined;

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

  if (possuiAmbiente) {
    if (typeof corpo.ambiente !== "string") {
      return respostaErro(
        "O ambiente deve ser um texto.",
        400,
      );
    }

    const ambiente = corpo.ambiente.trim();

    if (ambiente.length > 150) {
      return respostaErro(
        "O ambiente deve ter no máximo 150 caracteres.",
        400,
      );
    }

    ambienteTratado =
      ambiente.length > 0 ? ambiente : null;
  }

  try {
    const foto = await prisma.fotoVistoria.findFirst({
      where: {
        id: fotoId,
        vistoriaId: id,
      },
      select: {
        id: true,
      },
    });

    if (!foto) {
      return respostaErro(
        "Foto não encontrada para esta vistoria.",
        404,
      );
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
          ...(possuiAmbiente
            ? {
                ambiente: ambienteTratado,
              }
            : {}),
        },
        select: {
          id: true,
          legenda: true,
          ambiente: true,
        },
      });

    return NextResponse.json({
      sucesso: true,
      mensagem: "Foto atualizada com sucesso.",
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
  const { id, fotoId } = await contexto.params;

  try {
    const foto =
      await prisma.fotoVistoria.findFirst({
        where: {
          id: fotoId,
          vistoriaId: id,
        },
        select: {
          id: true,
          arquivo: true,
          vistoriaId: true,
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

    const caminhoFisico = obterCaminhoFisico(
      foto.arquivo,
    );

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
        fotosRestantes.map((item, indice) =>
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
      mensagem: "Foto excluída com sucesso.",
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