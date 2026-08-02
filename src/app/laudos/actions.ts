"use server";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

export async function excluirLaudo(
  laudoId: string,
): Promise<void> {
  const id = laudoId.trim();

  if (!id) {
    throw new Error(
      "O identificador do laudo não foi informado.",
    );
  }

  const laudo = await prisma.laudo.findUnique({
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
  }

  revalidatePath("/");
}