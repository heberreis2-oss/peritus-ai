"use server";

import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import { obterPendenciasEmissaoLaudo } from "@/lib/laudos/validarEmissaoLaudo";
import { revalidatePath } from "next/cache";

async function exigirUsuarioAutenticado() {
  const usuario =
    await obterUsuarioSessao();

  if (!usuario) {
    throw new Error(
      "Usuário não autenticado.",
    );
  }

  return usuario;
}

export async function excluirLaudo(
  laudoId: string,
): Promise<void> {
  await exigirUsuarioAutenticado();
  const id = laudoId.trim();

  if (!id) {
    throw new Error(
      "O identificador do laudo não foi informado.",
    );
  }

  const laudo =
    await prisma.laudo.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        status: true,
        avaliacaoId: true,
      },
    });

  if (!laudo) {
    throw new Error(
      "Laudo não encontrado.",
    );
  }

  if (laudo.status === "CANCELADO") {
    revalidatePath("/laudos");
    revalidatePath(`/laudos/${id}`);

    if (laudo.avaliacaoId) {
      revalidatePath(
        `/avaliacoes/${laudo.avaliacaoId}`,
      );
    }

    return;
  }

  await prisma.laudo.update({
    where: {
      id,
    },
    data: {
      status: "CANCELADO",
    },
  });

  revalidatePath("/laudos");
  revalidatePath(`/laudos/${id}`);

  if (laudo.avaliacaoId) {
    revalidatePath(
      `/avaliacoes/${laudo.avaliacaoId}`,
    );

    revalidatePath(
      `/avaliacoes/${laudo.avaliacaoId}/laudo`,
    );
  }

  revalidatePath("/");
}

export async function emitirLaudoOficial(
  laudoId: string,
): Promise<void> {
  await exigirUsuarioAutenticado();
  const id = laudoId.trim();

  if (!id) {
    throw new Error(
      "O identificador do laudo não foi informado.",
    );
  }

  const laudo =
    await prisma.laudo.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        status: true,
        avaliacaoId: true,
        dataEmissao: true,
      },
    });

  if (!laudo) {
    throw new Error(
      "Laudo não encontrado.",
    );
  }

  if (!laudo.avaliacaoId) {
    throw new Error(
      "O laudo não possui uma avaliação vinculada.",
    );
  }

  if (laudo.status === "CANCELADO") {
    throw new Error(
      "Não é possível emitir um laudo cancelado.",
    );
  }

  const pendencias =
    await obterPendenciasEmissaoLaudo(
      laudo.avaliacaoId,
    );

  if (pendencias.length > 0) {
    throw new Error(
      [
        "O laudo possui pendências e não pode ser emitido como oficial.",
        ...pendencias.map(
          (pendencia) => `- ${pendencia}`,
        ),
      ].join("\n"),
    );
  }

  const dataEmissao =
    laudo.dataEmissao ?? new Date();

  await prisma.$transaction([
    prisma.laudo.update({
      where: {
        id,
      },
      data: {
        status: "CONCLUIDO",
        dataEmissao,
      },
    }),

    prisma.avaliacao.update({
      where: {
        id: laudo.avaliacaoId,
      },
      data: {
        status: "CONCLUIDA",
      },
    }),
  ]);

  revalidatePath("/laudos");
  revalidatePath(`/laudos/${id}`);

  revalidatePath(
    `/avaliacoes/${laudo.avaliacaoId}`,
  );

  revalidatePath(
    `/avaliacoes/${laudo.avaliacaoId}/laudo`,
  );

  revalidatePath(
    `/avaliacoes/${laudo.avaliacaoId}/resultado`,
  );

  revalidatePath("/");
}