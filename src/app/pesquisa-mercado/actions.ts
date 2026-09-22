"use server";

import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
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

export async function excluirPesquisaMercado(
  pesquisaId: string,
): Promise<void> {
  await exigirUsuarioAutenticado();
  const id = pesquisaId.trim();

  if (!id) {
    throw new Error(
      "O identificador da pesquisa não foi informado.",
    );
  }

  const pesquisa =
    await prisma.pesquisaMercado.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        status: true,
        avaliacaoId: true,
      },
    });

  if (!pesquisa) {
    throw new Error(
      "Pesquisa de mercado não encontrada.",
    );
  }

  if (pesquisa.status === "CANCELADA") {
    revalidatePath("/pesquisa-mercado");
    return;
  }

  await prisma.pesquisaMercado.update({
    where: {
      id,
    },
    data: {
      status: "CANCELADA",
      principal: false,
    },
  });

  revalidatePath("/pesquisa-mercado");

  revalidatePath(
    `/pesquisa-mercado/${id}`,
  );

  if (pesquisa.avaliacaoId) {
    revalidatePath(
      `/avaliacoes/${pesquisa.avaliacaoId}`,
    );

    revalidatePath(
      `/avaliacoes/${pesquisa.avaliacaoId}/pesquisas`,
    );
  }

  revalidatePath("/");
}