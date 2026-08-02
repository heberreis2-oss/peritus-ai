"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export async function excluirPesquisaMercado(
  avaliacaoId: string,
  pesquisaId: string,
): Promise<void> {
  const idAvaliacao = avaliacaoId.trim();
  const idPesquisa = pesquisaId.trim();

  if (!idAvaliacao) {
    throw new Error(
      "O identificador da avaliação não foi informado.",
    );
  }

  if (!idPesquisa) {
    throw new Error(
      "O identificador da pesquisa não foi informado.",
    );
  }

  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: idPesquisa,
        avaliacaoId: idAvaliacao,
      },
      select: {
        id: true,
        status: true,
      },
    });

  if (!pesquisa) {
    throw new Error(
      "Pesquisa de mercado não encontrada.",
    );
  }

  if (pesquisa.status === "CANCELADA") {
    revalidatePath(
      `/avaliacoes/${idAvaliacao}/pesquisas`,
    );

    return;
  }

  await prisma.pesquisaMercado.update({
    where: {
      id: idPesquisa,
    },
    data: {
      status: "CANCELADA",
      principal: false,
    },
  });

  revalidatePath(
    `/avaliacoes/${idAvaliacao}`,
  );

  revalidatePath(
    `/avaliacoes/${idAvaliacao}/pesquisas`,
  );

  revalidatePath(
    `/avaliacoes/${idAvaliacao}/pesquisas/${idPesquisa}`,
  );

  revalidatePath("/");
}

export async function finalizarPesquisaMercado(
  avaliacaoId: string,
  pesquisaId: string,
): Promise<void> {
  const idAvaliacao = avaliacaoId.trim();
  const idPesquisa = pesquisaId.trim();

  if (!idAvaliacao) {
    throw new Error(
      "O identificador da avaliação não foi informado.",
    );
  }

  if (!idPesquisa) {
    throw new Error(
      "O identificador da pesquisa não foi informado.",
    );
  }

  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: idPesquisa,
        avaliacaoId: idAvaliacao,
      },
      select: {
        id: true,
        status: true,
        _count: {
          select: {
            amostras: true,
          },
        },
      },
    });

  if (!pesquisa) {
    throw new Error(
      "Pesquisa de mercado não encontrada.",
    );
  }

  if (pesquisa.status === "CANCELADA") {
    throw new Error(
      "Uma pesquisa cancelada não pode ser finalizada.",
    );
  }

  if (pesquisa._count.amostras < 1) {
    throw new Error(
      "Cadastre pelo menos uma amostra antes de finalizar a pesquisa.",
    );
  }

  if (pesquisa.status !== "CONCLUIDA") {
    await prisma.pesquisaMercado.update({
      where: {
        id: idPesquisa,
      },
      data: {
        status: "CONCLUIDA",
      },
    });
  }

  revalidatePath(
    `/avaliacoes/${idAvaliacao}`,
  );

  revalidatePath(
    `/avaliacoes/${idAvaliacao}/pesquisas`,
  );

  revalidatePath(
    `/avaliacoes/${idAvaliacao}/pesquisas/${idPesquisa}`,
  );

  revalidatePath("/pesquisa-mercado");
  revalidatePath("/");

  redirect(`/avaliacoes/${idAvaliacao}`);
}