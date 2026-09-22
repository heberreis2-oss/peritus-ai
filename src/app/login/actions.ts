"use server";

import { redirect } from "next/navigation";

import {
  criarSessao,
  encerrarSessao,
  verificarSenha,
} from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type LoginState = {
  success: boolean;
  message: string;
  errors?: {
    email?: string;
    senha?: string;
    form?: string;
  };
  values?: {
    email: string;
  };
};

function normalizarEmail(
  valor: FormDataEntryValue | null,
) {
  return String(valor ?? "")
    .trim()
    .toLowerCase();
}

export async function entrar(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const email = normalizarEmail(
    formData.get("email"),
  );

  const senha = String(
    formData.get("senha") ?? "",
  );

  const errors: LoginState["errors"] = {};

  if (!email) {
    errors.email =
      "Informe o e-mail.";
  }

  if (!senha) {
    errors.senha =
      "Informe a senha.";
  }

  if (
    Object.keys(errors).length >
    0
  ) {
    return {
      success: false,
      message:
        "Revise os campos antes de continuar.",
      errors,
      values: {
        email,
      },
    };
  }

  const usuario =
    await prisma.usuario.findUnique({
      where: {
        email,
      },
      select: {
        id: true,
        senhaHash: true,
        ativo: true,
      },
    });

  if (
    !usuario ||
    !usuario.ativo
  ) {
    return {
      success: false,
      message:
        "E-mail ou senha inválidos.",
      errors: {
        form:
          "E-mail ou senha inválidos.",
      },
      values: {
        email,
      },
    };
  }

  const senhaValida =
    await verificarSenha(
      senha,
      usuario.senhaHash,
    );

  if (!senhaValida) {
    return {
      success: false,
      message:
        "E-mail ou senha inválidos.",
      errors: {
        form:
          "E-mail ou senha inválidos.",
      },
      values: {
        email,
      },
    };
  }

  await criarSessao(
    usuario.id,
  );

  redirect("/");
}

export async function sair(): Promise<void> {
  await encerrarSessao();

  redirect("/login");
}