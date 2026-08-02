"use server";

import { prisma } from "@/lib/prisma";
import {
  avaliacaoSchema,
  type AvaliacaoFormData,
  type AvaliacaoFormField,
} from "@/lib/validations/avaliacao";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type AvaliacaoActionState = {
  sucesso: boolean;
  mensagem: string;
  erros?: Partial<
    Record<AvaliacaoFormField, string[]>
  >;
};

export type ExcluirAvaliacaoActionState = {
  sucesso: boolean;
  mensagem: string;
};

function obterTexto(
  formData: FormData,
  campo: string,
) {
  const valor = formData.get(campo);

  return typeof valor === "string"
    ? valor
    : "";
}

function obterDadosFormulario(
  formData: FormData,
) {
  return {
    clienteId: obterTexto(
      formData,
      "clienteId",
    ),

    imovelId: obterTexto(
      formData,
      "imovelId",
    ),

    titulo: obterTexto(
      formData,
      "titulo",
    ),

    finalidade: obterTexto(
      formData,
      "finalidade",
    ),

    dataVistoria: obterTexto(
      formData,
      "dataVistoria",
    ),

    dataReferencia: obterTexto(
      formData,
      "dataReferencia",
    ),

    valorAvaliado: obterTexto(
      formData,
      "valorAvaliado",
    ),

    valorMetroQuadrado: obterTexto(
      formData,
      "valorMetroQuadrado",
    ),

    metodoAvaliacao: obterTexto(
      formData,
      "metodoAvaliacao",
    ),

    grauFundamentacao: obterTexto(
      formData,
      "grauFundamentacao",
    ),

    grauPrecisao: obterTexto(
      formData,
      "grauPrecisao",
    ),

    responsavelTecnico: obterTexto(
      formData,
      "responsavelTecnico",
    ),

    registroProfissional: obterTexto(
      formData,
      "registroProfissional",
    ),

    observacoes: obterTexto(
      formData,
      "observacoes",
    ),

    status: obterTexto(
      formData,
      "status",
    ),
  };
}

function converterData(
  valor?: string,
) {
  if (!valor) {
    return null;
  }

  return new Date(`${valor}T12:00:00`);
}

function converterDecimal(
  valor?: string,
) {
  if (!valor) {
    return null;
  }

  return valor
    .replace(/\./g, "")
    .replace(",", ".");
}

function gerarCodigoAvaliacao() {
  const data = new Date();

  const ano = data
    .getFullYear()
    .toString();

  const mes = String(
    data.getMonth() + 1,
  ).padStart(2, "0");

  const dia = String(
    data.getDate(),
  ).padStart(2, "0");

  const identificador = crypto
    .randomUUID()
    .replaceAll("-", "")
    .slice(0, 6)
    .toUpperCase();

  return `AVL-${ano}${mes}${dia}-${identificador}`;
}

async function validarCliente(
  clienteId?: string,
): Promise<AvaliacaoActionState | null> {
  if (!clienteId) {
    return null;
  }

  const cliente =
    await prisma.cliente.findUnique({
      where: {
        id: clienteId,
      },
      select: {
        id: true,
      },
    });

  if (cliente) {
    return null;
  }

  return {
    sucesso: false,
    mensagem:
      "O cliente selecionado não foi encontrado.",
    erros: {
      clienteId: [
        "Selecione um cliente válido.",
      ],
    },
  };
}

async function validarImovel(
  imovelId?: string,
): Promise<AvaliacaoActionState | null> {
  if (!imovelId) {
    return null;
  }

  const imovel =
    await prisma.imovel.findUnique({
      where: {
        id: imovelId,
      },
      select: {
        id: true,
      },
    });

  if (imovel) {
    return null;
  }

  return {
    sucesso: false,
    mensagem:
      "O imóvel selecionado não foi encontrado.",
    erros: {
      imovelId: [
        "Selecione um imóvel válido.",
      ],
    },
  };
}

function montarDadosAvaliacao(
  dados: AvaliacaoFormData,
) {
  return {
    clienteId: dados.clienteId ?? null,
    imovelId: dados.imovelId ?? null,

    titulo: dados.titulo,
    finalidade: dados.finalidade,

    dataVistoria: converterData(
      dados.dataVistoria,
    ),

    dataReferencia: converterData(
      dados.dataReferencia,
    ),

    valorAvaliado: converterDecimal(
      dados.valorAvaliado,
    ),

    valorMetroQuadrado: converterDecimal(
      dados.valorMetroQuadrado,
    ),

    metodoAvaliacao:
      dados.metodoAvaliacao ?? null,

    grauFundamentacao:
      dados.grauFundamentacao ?? null,

    grauPrecisao:
      dados.grauPrecisao ?? null,

    responsavelTecnico:
      dados.responsavelTecnico ?? null,

    registroProfissional:
      dados.registroProfissional ?? null,

    observacoes:
      dados.observacoes ?? null,

    status: dados.status,
  };
}

export async function criarAvaliacao(
  _estadoAnterior: AvaliacaoActionState,
  formData: FormData,
): Promise<AvaliacaoActionState> {
  const resultado =
    avaliacaoSchema.safeParse(
      obterDadosFormulario(formData),
    );

  if (!resultado.success) {
    return {
      sucesso: false,
      mensagem:
        "Existem campos inválidos. Verifique os dados informados.",
      erros:
        resultado.error.flatten().fieldErrors,
    };
  }

  const dados = resultado.data;

  let avaliacaoCriadaId: string;

  try {
    const erroCliente =
      await validarCliente(
        dados.clienteId,
      );

    if (erroCliente) {
      return erroCliente;
    }

    const erroImovel =
      await validarImovel(
        dados.imovelId,
      );

    if (erroImovel) {
      return erroImovel;
    }

    const avaliacaoCriada =
      await prisma.avaliacao.create({
        data: {
          codigo:
            gerarCodigoAvaliacao(),

          ...montarDadosAvaliacao(
            dados,
          ),
        },

        select: {
          id: true,
        },
      });

    avaliacaoCriadaId =
      avaliacaoCriada.id;
  } catch (erro) {
    console.error(
      "Erro ao cadastrar avaliação:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível cadastrar a avaliação. Tente novamente.",
    };
  }

  revalidatePath("/");
  revalidatePath("/avaliacoes");

  redirect(
    `/avaliacoes/${avaliacaoCriadaId}`,
  );
}

export async function atualizarAvaliacao(
  id: string,
  _estadoAnterior: AvaliacaoActionState,
  formData: FormData,
): Promise<AvaliacaoActionState> {
  if (!id) {
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar a avaliação.",
    };
  }

  const resultado =
    avaliacaoSchema.safeParse(
      obterDadosFormulario(formData),
    );

  if (!resultado.success) {
    return {
      sucesso: false,
      mensagem:
        "Existem campos inválidos. Verifique os dados informados.",
      erros:
        resultado.error.flatten().fieldErrors,
    };
  }

  const dados = resultado.data;

  try {
    const avaliacaoExiste =
      await prisma.avaliacao.findUnique({
        where: {
          id,
        },
        select: {
          id: true,
        },
      });

    if (!avaliacaoExiste) {
      return {
        sucesso: false,
        mensagem:
          "A avaliação que você tentou editar não foi encontrada.",
      };
    }

    const erroCliente =
      await validarCliente(
        dados.clienteId,
      );

    if (erroCliente) {
      return erroCliente;
    }

    const erroImovel =
      await validarImovel(
        dados.imovelId,
      );

    if (erroImovel) {
      return erroImovel;
    }

    await prisma.avaliacao.update({
      where: {
        id,
      },

      data: montarDadosAvaliacao(
        dados,
      ),
    });
  } catch (erro) {
    console.error(
      "Erro ao atualizar avaliação:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível atualizar a avaliação. Tente novamente.",
    };
  }

  revalidatePath("/");
  revalidatePath("/avaliacoes");
  revalidatePath(
    `/avaliacoes/${id}`,
  );
  revalidatePath(
    `/avaliacoes/${id}/editar`,
  );
  revalidatePath(
    `/avaliacoes/${id}/laudo`,
  );

  redirect(`/avaliacoes/${id}`);
}

export async function excluirAvaliacao(
  id: string,
): Promise<ExcluirAvaliacaoActionState> {
  if (!id) {
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar a avaliação.",
    };
  }

  try {
    const avaliacao =
      await prisma.avaliacao.findUnique({
        where: {
          id,
        },
        select: {
          id: true,
        },
      });

    if (!avaliacao) {
      return {
        sucesso: false,
        mensagem:
          "A avaliação não foi encontrada.",
      };
    }

    await prisma.avaliacao.delete({
      where: {
        id,
      },
    });

    revalidatePath("/");
    revalidatePath("/avaliacoes");

    return {
      sucesso: true,
      mensagem:
        "Avaliação excluída com sucesso.",
    };
  } catch (erro) {
    console.error(
      "Erro ao excluir avaliação:",
      erro,
    );

    if (
      typeof erro === "object" &&
      erro !== null &&
      "code" in erro &&
      erro.code === "P2003"
    ) {
      return {
        sucesso: false,
        mensagem:
          "Esta avaliação possui registros vinculados. Exclua primeiro as vistorias, pesquisas, laudos ou movimentações relacionadas.",
      };
    }

    return {
      sucesso: false,
      mensagem:
        "Não foi possível excluir a avaliação. Tente novamente.",
    };
  }
}