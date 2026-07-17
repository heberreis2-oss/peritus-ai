"use server";

import { prisma } from "@/lib/prisma";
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

  const ano = data.getFullYear().toString();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");
  const hora = String(data.getHours()).padStart(2, "0");
  const minuto = String(data.getMinutes()).padStart(2, "0");
  const segundo = String(data.getSeconds()).padStart(2, "0");
  const aleatorio = Math.floor(1000 + Math.random() * 9000);

  return `CLI-${ano}${mes}${dia}-${hora}${minuto}${segundo}-${aleatorio}`;
}

export async function criarCliente(
  estadoAnterior: ClienteActionState,
  formData: FormData,
): Promise<ClienteActionState> {
  const dados = {
    nome: String(formData.get("nome") ?? ""),
    cpfCnpj: String(formData.get("cpfCnpj") ?? ""),
    rg: String(formData.get("rg") ?? ""),
    telefone: String(formData.get("telefone") ?? ""),
    whatsapp: String(formData.get("whatsapp") ?? ""),
    email: String(formData.get("email") ?? ""),
    cep: String(formData.get("cep") ?? ""),
    rua: String(formData.get("rua") ?? ""),
    numero: String(formData.get("numero") ?? ""),
    complemento: String(formData.get("complemento") ?? ""),
    bairro: String(formData.get("bairro") ?? ""),
    cidade: String(formData.get("cidade") ?? ""),
    estado: String(formData.get("estado") ?? ""),
    observacoes: String(formData.get("observacoes") ?? ""),
  };

  const validacao = clienteSchema.safeParse(dados);

  if (!validacao.success) {
    return {
      sucesso: false,
      mensagem: "Revise os campos destacados.",
      erros: validacao.error.flatten().fieldErrors,
    };
  }

  const cpfCnpjNormalizado = somenteNumeros(validacao.data.cpfCnpj);
  const tipoPessoa =
    cpfCnpjNormalizado.length > 11 ? "JURIDICA" : "FISICA";

  const clienteExistente = await prisma.cliente.findUnique({
    where: {
      cpfCnpj: cpfCnpjNormalizado,
    },
    select: {
      id: true,
    },
  });

  if (clienteExistente) {
    return {
      sucesso: false,
      mensagem: "Já existe um cliente cadastrado com esse CPF ou CNPJ.",
      erros: {
        cpfCnpj: ["CPF ou CNPJ já cadastrado."],
      },
    };
  }

  try {
    await prisma.cliente.create({
      data: {
        codigo: gerarCodigoCliente(),
        tipoPessoa,
        nome: validacao.data.nome,
        cpfCnpj: cpfCnpjNormalizado,
        rg: validacao.data.rg,
        telefone: validacao.data.telefone,
        celular: validacao.data.whatsapp,
        email: validacao.data.email,
        cep: validacao.data.cep,
        logradouro: validacao.data.rua,
        numero: validacao.data.numero,
        complemento: validacao.data.complemento,
        bairro: validacao.data.bairro,
        cidade: validacao.data.cidade,
        estado: validacao.data.estado,
        observacoes: validacao.data.observacoes,
      },
    });
  } catch (erro) {
    console.error("Erro ao criar cliente:", erro);

    return {
      sucesso: false,
      mensagem:
        "Não foi possível salvar o cliente. Tente novamente em alguns instantes.",
    };
  }

  revalidatePath("/clientes");
  redirect("/clientes");
}