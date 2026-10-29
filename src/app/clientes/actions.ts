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

export async function excluirCliente(
  formData: FormData,
): Promise<void> {
  await exigirUsuarioAutenticado();

  const clienteId = String(
    formData.get("clienteId") ?? "",
  ).trim();

  if (!clienteId) {
    throw new Error(
      "O identificador do cliente não foi informado.",
    );
  }

  const cliente = await prisma.cliente.findUnique({
    where: {
      id: clienteId,
    },
    select: {
      id: true,
      status: true,
    },
  });

  if (!cliente) {
    throw new Error("Cliente não encontrado.");
  }

  await prisma.cliente.update({
    where: {
      id: clienteId,
    },
    data: {
      status: "INATIVO",
    },
  });

  revalidatePath("/clientes");
  revalidatePath("/");
}