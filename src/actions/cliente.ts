"use server";

import {
  TipoPessoa,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import { clienteSchema } from "@/lib/validations/cliente";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type ClienteActionState = {
  sucesso: boolean;
  mensagem: string;
  erros?: Record<string, string[]>;
};

function somenteNumeros(valor: string) {
  return valor.replace(/\D/g, "");
}

function gerarCodigoCliente() {
  const data = new Date();

  const ano =
    data.getFullYear().toString();

  const mes = String(
    data.getMonth() + 1,
  ).padStart(2, "0");

  const dia = String(
    data.getDate(),
  ).padStart(2, "0");

  const hora = String(
    data.getHours(),
  ).padStart(2, "0");

  const minuto = String(
    data.getMinutes(),
  ).padStart(2, "0");

  const segundo = String(
    data.getSeconds(),
  ).padStart(2, "0");

  const aleatorio = Math.floor(
    1000 + Math.random() * 9000,
  );

  return `CLI-${ano}${mes}${dia}-${hora}${minuto}${segundo}-${aleatorio}`;
}

function extrairDadosFormulario(
  formData: FormData,
) {
  return {
    nome: String(
      formData.get("nome") ?? "",
    ),

    cpfCnpj: String(
      formData.get("cpfCnpj") ?? "",
    ),

    rg: String(
      formData.get("rg") ?? "",
    ),

    telefone: String(
      formData.get("telefone") ?? "",
    ),

    whatsapp: String(
      formData.get("whatsapp") ?? "",
    ),

    email: String(
      formData.get("email") ?? "",
    ),

    cep: String(
      formData.get("cep") ?? "",
    ),

    rua: String(
      formData.get("rua") ?? "",
    ),

    numero: String(
      formData.get("numero") ?? "",
    ),

    complemento: String(
      formData.get("complemento") ?? "",
    ),

    bairro: String(
      formData.get("bairro") ?? "",
    ),

    cidade: String(
      formData.get("cidade") ?? "",
    ),

    estado: String(
      formData.get("estado") ?? "",
    ),

    observacoes: String(
      formData.get("observacoes") ?? "",
    ),
  };
}

function obterDestinoSeguro(
  formData: FormData,
) {
  const returnTo = String(
    formData.get("returnTo") ?? "",
  ).trim();

  if (
    returnTo.startsWith("/") &&
    !returnTo.startsWith("//")
  ) {
    return returnTo;
  }

  return "/clientes";
}

function prepararDadosCliente(
  dados: ReturnType<
    typeof extrairDadosFormulario
  >,
) {
  const validacao =
    clienteSchema.safeParse(dados);

  if (!validacao.success) {
    return {
      sucesso: false as const,

      estado: {
        sucesso: false,

        mensagem:
          "Revise os campos destacados.",

        erros:
          validacao.error.flatten()
            .fieldErrors,
      } satisfies ClienteActionState,
    };
  }

  const cpfCnpjNormalizado =
    somenteNumeros(
      validacao.data.cpfCnpj,
    );

  const tipoPessoa: TipoPessoa =
    cpfCnpjNormalizado.length > 11
      ? TipoPessoa.JURIDICA
      : TipoPessoa.FISICA;

  return {
    sucesso: true as const,

    dados: {
      tipoPessoa,

      nome:
        validacao.data.nome,

      cpfCnpj:
        cpfCnpjNormalizado,

      rg:
        validacao.data.rg,

      telefone:
        validacao.data.telefone,

      celular:
        validacao.data.whatsapp,

      email:
        validacao.data.email,

      cep:
        validacao.data.cep,

      logradouro:
        validacao.data.rua,

      numero:
        validacao.data.numero,

      complemento:
        validacao.data.complemento,

      bairro:
        validacao.data.bairro,

      cidade:
        validacao.data.cidade,

      estado:
        validacao.data.estado,

      observacoes:
        validacao.data.observacoes,
    },
  };
}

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

export async function criarCliente(
  _estadoAnterior: ClienteActionState,
  formData: FormData,
): Promise<ClienteActionState> {
  await exigirUsuarioAutenticado();

  const destinoDepoisDeSalvar =
    obterDestinoSeguro(formData);

  const dadosFormulario =
    extrairDadosFormulario(formData);

  const resultado =
    prepararDadosCliente(
      dadosFormulario,
    );

  if (!resultado.sucesso) {
    return resultado.estado;
  }

  const clienteExistente =
    await prisma.cliente.findUnique({
      where: {
        cpfCnpj:
          resultado.dados.cpfCnpj,
      },

      select: {
        id: true,
        status: true,
      },
    });

  try {
    if (clienteExistente) {
      if (
        clienteExistente.status ===
        "ATIVO"
      ) {
        return {
          sucesso: false,

          mensagem:
            "Já existe um cliente ativo cadastrado com esse CPF ou CNPJ.",

          erros: {
            cpfCnpj: [
              "CPF ou CNPJ já cadastrado.",
            ],
          },
        };
      }

      await prisma.cliente.update({
        where: {
          id: clienteExistente.id,
        },

        data: {
          ...resultado.dados,
          status: "ATIVO",
        },
      });
    } else {
      await prisma.cliente.create({
        data: {
          codigo:
            gerarCodigoCliente(),

          ...resultado.dados,
        },
      });
    }
  } catch (erro) {
    console.error(
      "Erro ao criar ou reativar cliente:",
      erro,
    );

    return {
      sucesso: false,

      mensagem:
        "Não foi possível salvar o cliente. Tente novamente em alguns instantes.",
    };
  }

  revalidatePath("/clientes");

  revalidatePath(
    destinoDepoisDeSalvar,
  );

  revalidatePath("/");

  redirect(
    destinoDepoisDeSalvar,
  );
}

export async function editarCliente(
  clienteId: string,
  _estadoAnterior: ClienteActionState,
  formData: FormData,
): Promise<ClienteActionState> {
  await exigirUsuarioAutenticado();

  const dadosFormulario =
    extrairDadosFormulario(formData);

  const resultado =
    prepararDadosCliente(
      dadosFormulario,
    );

  if (!resultado.sucesso) {
    return resultado.estado;
  }

  const clienteAtual =
    await prisma.cliente.findUnique({
      where: {
        id: clienteId,
      },

      select: {
        id: true,
      },
    });

  if (!clienteAtual) {
    return {
      sucesso: false,

      mensagem:
        "Cliente não encontrado.",
    };
  }

  const clienteComMesmoDocumento =
    await prisma.cliente.findFirst({
      where: {
        cpfCnpj:
          resultado.dados.cpfCnpj,

        NOT: {
          id: clienteId,
        },
      },

      select: {
        id: true,
        status: true,
      },
    });

  if (
    clienteComMesmoDocumento &&
    clienteComMesmoDocumento.status ===
      "ATIVO"
  ) {
    return {
      sucesso: false,

      mensagem:
        "Já existe outro cliente ativo cadastrado com esse CPF ou CNPJ.",

      erros: {
        cpfCnpj: [
          "CPF ou CNPJ já cadastrado para outro cliente.",
        ],
      },
    };
  }

  try {
    await prisma.cliente.update({
      where: {
        id: clienteId,
      },

      data: {
        ...resultado.dados,
        status: "ATIVO",
      },
    });
  } catch (erro) {
    console.error(
      "Erro ao editar cliente:",
      erro,
    );

    return {
      sucesso: false,

      mensagem:
        "Não foi possível atualizar o cliente. Tente novamente em alguns instantes.",
    };
  }

  revalidatePath("/clientes");

  revalidatePath(
    `/clientes/${clienteId}`,
  );

  revalidatePath(
    `/clientes/${clienteId}/editar`,
  );

  revalidatePath("/");

  redirect(
    `/clientes/${clienteId}`,
  );
}