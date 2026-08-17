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

export async function excluirImovel(
  imovelId: string,
): Promise<void> {
  await exigirUsuarioAutenticado();
  const id = imovelId.trim();

  if (!id) {
    throw new Error(
      "O identificador do imóvel não foi informado.",
    );
  }

  const imovel = await prisma.imovel.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!imovel) {
    throw new Error("Imóvel não encontrado.");
  }

  if (imovel.status === "INATIVO") {
    revalidatePath("/imoveis");
    return;
  }

  await prisma.imovel.update({
    where: {
      id,
    },
    data: {
      status: "INATIVO",
    },
  });

  revalidatePath("/imoveis");
  revalidatePath("/");
}