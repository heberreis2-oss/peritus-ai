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
    !("legenda" in corpo)
  ) {
    return respostaErro(
      "Informe a legenda da foto.",
      400,
    );
  }

  const legendaRecebida = (
    corpo as {
      legenda: unknown;
    }
  ).legenda;

  if (typeof legendaRecebida !== "string") {
    return respostaErro(
      "A legenda deve ser um texto.",
      400,
    );
  }

  const legendaTratada = legendaRecebida.trim();

  if (legendaTratada.length > 500) {
    return respostaErro(
      "A legenda deve ter no máximo 500 caracteres.",
      400,
    );
  }

  try {
    const foto = await prisma.fotoImovel.findFirst({
      where: {
        id: fotoId,
        imovelId: id,
      },
      select: {
        id: true,
      },
    });

    if (!foto) {
      return respostaErro(
        "Foto não encontrada para este imóvel.",
        404,
      );
    }

    const fotoAtualizada =
      await prisma.fotoImovel.update({
        where: {
          id: foto.id,
        },
        data: {
          legenda:
            legendaTratada.length > 0
              ? legendaTratada
              : null,
        },
        select: {
          id: true,
          legenda: true,
        },
      });

    return NextResponse.json({
      sucesso: true,
      mensagem: "Legenda atualizada com sucesso.",
      foto: fotoAtualizada,
    });
  } catch (erro) {
    console.error(
      "Erro ao atualizar legenda da foto:",
      erro,
    );

    return respostaErro(
      "Não foi possível atualizar a legenda.",
      500,
    );
  }
}

export async function DELETE(
  _request: Request,
  contexto: ContextoRota,
) {
  const { id, fotoId } = await contexto.params;

  const foto = await prisma.fotoImovel.findFirst({
    where: {
      id: fotoId,
      imovelId: id,
    },
    select: {
      id: true,
      arquivo: true,
      imovelId: true,
    },
  });

  if (!foto) {
    return respostaErro(
      "Foto não encontrada para este imóvel.",
      404,
    );
  }

  try {
    await prisma.fotoImovel.delete({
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
      await prisma.fotoImovel.findMany({
        where: {
          imovelId: foto.imovelId,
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

    await prisma.$transaction(
      fotosRestantes.map((item, indice) =>
        prisma.fotoImovel.update({
          where: {
            id: item.id,
          },
          data: {
            ordem: indice,
          },
        }),
      ),
    );

    return NextResponse.json({
      sucesso: true,
      mensagem: "Foto excluída com sucesso.",
    });
  } catch (erro) {
    console.error(
      "Erro ao excluir foto do imóvel:",
      erro,
    );

    return respostaErro(
      "Não foi possível excluir a foto.",
      500,
    );
  }
}