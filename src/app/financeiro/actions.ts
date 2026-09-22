"use server";

import type {
  StatusFinanceiro,
  TipoMovimentacao,
} from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function obterTexto(
  formData: FormData,
  campo: string,
): string {
  const valor = formData.get(campo);

  return typeof valor === "string"
    ? valor.trim()
    : "";
}

function obterTextoOpcional(
  formData: FormData,
  campo: string,
): string | null {
  const valor = obterTexto(formData, campo);

  return valor || null;
}

function converterValor(
  valor: string,
): string {
  const normalizado = valor
    .replace(/[R$\s]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");

  const numero = Number(normalizado);

  if (!Number.isFinite(numero) || numero <= 0) {
    throw new Error(
      "Informe um valor financeiro válido.",
    );
  }

  return numero.toFixed(2);
}

function converterDataObrigatoria(
  valor: string,
): Date {
  if (!valor) {
    throw new Error(
      "Informe a data de vencimento.",
    );
  }

  const data = new Date(
    `${valor}T12:00:00.000Z`,
  );

  if (Number.isNaN(data.getTime())) {
    throw new Error(
      "A data de vencimento é inválida.",
    );
  }

  return data;
}

function converterDataOpcional(
  valor: string,
): Date | null {
  if (!valor) {
    return null;
  }

  const data = new Date(
    `${valor}T12:00:00.000Z`,
  );

  if (Number.isNaN(data.getTime())) {
    throw new Error(
      "A data de pagamento é inválida.",
    );
  }

  return data;
}

function gerarCodigoMovimentacao(): string {
  const agora = new Date();

  const data = [
    agora.getFullYear(),
    String(agora.getMonth() + 1).padStart(2, "0"),
    String(agora.getDate()).padStart(2, "0"),
  ].join("");

  const identificador = crypto
    .randomUUID()
    .replaceAll("-", "")
    .slice(0, 6)
    .toUpperCase();

  return `FIN-${data}-${identificador}`;
}

async function resolverVinculos(
  avaliacaoId: string | null,
  clienteFornecedorInformado: string | null,
) {
  if (!avaliacaoId) {
    return {
      clienteId: null,
      clienteFornecedor:
        clienteFornecedorInformado,
    };
  }

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id: avaliacaoId,
      },
      select: {
        clienteId: true,
        cliente: {
          select: {
            nome: true,
          },
        },
      },
    });

  if (!avaliacao) {
    throw new Error(
      "A avaliação relacionada não foi encontrada.",
    );
  }

  return {
    clienteId: avaliacao.clienteId,
    clienteFornecedor:
      clienteFornecedorInformado ??
      avaliacao.cliente?.nome ??
      null,
  };
}

function validarTipo(
  tipo: string,
): asserts tipo is TipoMovimentacao {
  if (
    tipo !== "RECEITA" &&
    tipo !== "DESPESA"
  ) {
    throw new Error(
      "Selecione um tipo válido.",
    );
  }
}

function validarStatus(
  status: string,
): asserts status is StatusFinanceiro {
  if (
    status !== "PENDENTE" &&
    status !== "PAGO" &&
    status !== "ATRASADO"
  ) {
    throw new Error(
      "Selecione um status válido.",
    );
  }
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

export async function criarMovimentacao(
  formData: FormData,
): Promise<void> {
  await exigirUsuarioAutenticado();
  const tipo = obterTexto(formData, "tipo");
  const status = obterTexto(formData, "status");
  const descricao = obterTexto(
    formData,
    "descricao",
  );
  const avaliacaoId = obterTextoOpcional(
    formData,
    "avaliacaoId",
  );

  validarTipo(tipo);
  validarStatus(status);

  if (!descricao) {
    throw new Error(
      "Informe a descrição da movimentação.",
    );
  }

  const vinculos = await resolverVinculos(
    avaliacaoId,
    obterTextoOpcional(
      formData,
      "clienteFornecedor",
    ),
  );

  await prisma.movimentacaoFinanceira.create({
    data: {
      codigo: gerarCodigoMovimentacao(),
      avaliacaoId,
      clienteId: vinculos.clienteId,
      tipo,
      status,
      descricao,
      categoria: obterTextoOpcional(
        formData,
        "categoria",
      ),
      valor: converterValor(
        obterTexto(formData, "valor"),
      ),
      dataVencimento:
        converterDataObrigatoria(
          obterTexto(
            formData,
            "dataVencimento",
          ),
        ),
      dataPagamento:
        converterDataOpcional(
          obterTexto(
            formData,
            "dataPagamento",
          ),
        ),
      clienteFornecedor:
        vinculos.clienteFornecedor,
      formaPagamento:
        obterTextoOpcional(
          formData,
          "formaPagamento",
        ),
      numeroDocumento:
        obterTextoOpcional(
          formData,
          "numeroDocumento",
        ),
      centroCusto:
        obterTextoOpcional(
          formData,
          "centroCusto",
        ),
      observacoes:
        obterTextoOpcional(
          formData,
          "observacoes",
        ),
    },
  });

  revalidatePath("/financeiro");
  revalidatePath("/");
  redirect("/financeiro");
}

export async function atualizarMovimentacao(
  movimentacaoId: string,
  formData: FormData,
): Promise<void> {
  await exigirUsuarioAutenticado();
  const id = movimentacaoId.trim();

  if (!id) {
    throw new Error(
      "O identificador da movimentação não foi informado.",
    );
  }

  const existente =
    await prisma.movimentacaoFinanceira.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
      },
    });

  if (!existente) {
    throw new Error(
      "Movimentação financeira não encontrada.",
    );
  }

  const tipo = obterTexto(formData, "tipo");
  const status = obterTexto(formData, "status");
  const descricao = obterTexto(
    formData,
    "descricao",
  );
  const avaliacaoId = obterTextoOpcional(
    formData,
    "avaliacaoId",
  );

  validarTipo(tipo);
  validarStatus(status);

  if (!descricao) {
    throw new Error(
      "Informe a descrição da movimentação.",
    );
  }

  const vinculos = await resolverVinculos(
    avaliacaoId,
    obterTextoOpcional(
      formData,
      "clienteFornecedor",
    ),
  );

  await prisma.movimentacaoFinanceira.update({
    where: {
      id,
    },
    data: {
      avaliacaoId,
      clienteId: vinculos.clienteId,
      tipo,
      status,
      descricao,
      categoria: obterTextoOpcional(
        formData,
        "categoria",
      ),
      valor: converterValor(
        obterTexto(formData, "valor"),
      ),
      dataVencimento:
        converterDataObrigatoria(
          obterTexto(
            formData,
            "dataVencimento",
          ),
        ),
      dataPagamento:
        converterDataOpcional(
          obterTexto(
            formData,
            "dataPagamento",
          ),
        ),
      clienteFornecedor:
        vinculos.clienteFornecedor,
      formaPagamento:
        obterTextoOpcional(
          formData,
          "formaPagamento",
        ),
      numeroDocumento:
        obterTextoOpcional(
          formData,
          "numeroDocumento",
        ),
      centroCusto:
        obterTextoOpcional(
          formData,
          "centroCusto",
        ),
      observacoes:
        obterTextoOpcional(
          formData,
          "observacoes",
        ),
    },
  });

  revalidatePath("/financeiro");
  revalidatePath(`/financeiro/${id}`);
  revalidatePath(`/financeiro/${id}/editar`);
  revalidatePath("/");

  redirect(`/financeiro/${id}`);
}

export async function excluirMovimentacao(
  movimentacaoId: string,
): Promise<void> {
  await exigirUsuarioAutenticado();
  const id = movimentacaoId.trim();

  if (!id) {
    throw new Error(
      "O identificador da movimentação não foi informado.",
    );
  }

  const movimentacao =
    await prisma.movimentacaoFinanceira.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        status: true,
        avaliacaoId: true,
      },
    });

  if (!movimentacao) {
    throw new Error(
      "Movimentação financeira não encontrada.",
    );
  }

  if (
    movimentacao.status === "CANCELADO"
  ) {
    revalidatePath("/financeiro");
    return;
  }

  await prisma.movimentacaoFinanceira.update({
    where: {
      id,
    },
    data: {
      status: "CANCELADO",
    },
  });

  revalidatePath("/financeiro");

  if (movimentacao.avaliacaoId) {
    revalidatePath(
      `/avaliacoes/${movimentacao.avaliacaoId}`,
    );
  }

  revalidatePath("/");
}