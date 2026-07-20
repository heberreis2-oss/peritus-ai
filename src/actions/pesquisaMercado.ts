"use server";

import { prisma } from "@/lib/prisma";
import {
  pesquisaMercadoSchema,
  type PesquisaMercadoFormData,
  type PesquisaMercadoFormField,
} from "@/lib/validations/pesquisaMercado";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type PesquisaMercadoActionState = {
  sucesso: boolean;
  mensagem: string;
  erros?: Partial<
    Record<PesquisaMercadoFormField, string[]>
  >;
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
    avaliacaoId: obterTexto(
      formData,
      "avaliacaoId",
    ),

    titulo: obterTexto(
      formData,
      "titulo",
    ),

    finalidade: obterTexto(
      formData,
      "finalidade",
    ),

    cidade: obterTexto(
      formData,
      "cidade",
    ),

    estado: obterTexto(
      formData,
      "estado",
    ),

    bairroRegiao: obterTexto(
      formData,
      "bairroRegiao",
    ),

    tipologia: obterTexto(
      formData,
      "tipologia",
    ),

    areaMinima: obterTexto(
      formData,
      "areaMinima",
    ),

    areaMaxima: obterTexto(
      formData,
      "areaMaxima",
    ),

    valorMinimo: obterTexto(
      formData,
      "valorMinimo",
    ),

    valorMaximo: obterTexto(
      formData,
      "valorMaximo",
    ),

    dataPesquisa: obterTexto(
      formData,
      "dataPesquisa",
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

function gerarCodigoPesquisa() {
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

  return `PES-${ano}${mes}${dia}-${identificador}`;
}

async function validarAvaliacao(
  avaliacaoId?: string,
): Promise<PesquisaMercadoActionState | null> {
  if (!avaliacaoId) {
    return null;
  }

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id: avaliacaoId,
      },
      select: {
        id: true,
      },
    });

  if (avaliacao) {
    return null;
  }

  return {
    sucesso: false,
    mensagem:
      "A avaliação selecionada não foi encontrada.",
    erros: {
      avaliacaoId: [
        "Selecione uma avaliação válida.",
      ],
    },
  };
}

function montarDadosPesquisa(
  dados: PesquisaMercadoFormData,
) {
  return {
    avaliacaoId:
      dados.avaliacaoId ?? null,

    titulo: dados.titulo,

    finalidade:
      dados.finalidade ?? null,

    cidade:
      dados.cidade ?? null,

    estado:
      dados.estado ?? null,

    bairroRegiao:
      dados.bairroRegiao ?? null,

    tipologia:
      dados.tipologia ?? null,

    areaMinima:
      converterDecimal(
        dados.areaMinima,
      ),

    areaMaxima:
      converterDecimal(
        dados.areaMaxima,
      ),

    valorMinimo:
      converterDecimal(
        dados.valorMinimo,
      ),

    valorMaximo:
      converterDecimal(
        dados.valorMaximo,
      ),

    dataPesquisa:
      converterData(
        dados.dataPesquisa,
      ),

    observacoes:
      dados.observacoes ?? null,

    status: dados.status,
  };
}

export async function criarPesquisaMercado(
  _estadoAnterior: PesquisaMercadoActionState,
  formData: FormData,
): Promise<PesquisaMercadoActionState> {
  const resultado =
    pesquisaMercadoSchema.safeParse(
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

  let pesquisaCriadaId: string;

  try {
    const erroAvaliacao =
      await validarAvaliacao(
        dados.avaliacaoId,
      );

    if (erroAvaliacao) {
      return erroAvaliacao;
    }

    const pesquisa =
      await prisma.pesquisaMercado.create({
        data: {
          codigo:
            gerarCodigoPesquisa(),

          ...montarDadosPesquisa(
            dados,
          ),
        },

        select: {
          id: true,
        },
      });

    pesquisaCriadaId =
      pesquisa.id;
  } catch (erro) {
    console.error(
      "Erro ao cadastrar pesquisa:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível cadastrar a pesquisa de mercado. Tente novamente.",
    };
  }

  revalidatePath(
    "/pesquisa-mercado",
  );

  redirect(
    `/pesquisa-mercado/${pesquisaCriadaId}`,
  );
}
export async function atualizarPesquisaMercado(
    id: string,
    _estadoAnterior: PesquisaMercadoActionState,
    formData: FormData,
  ): Promise<PesquisaMercadoActionState> {
    if (!id) {
      return {
        sucesso: false,
        mensagem:
          "Não foi possível identificar a pesquisa de mercado.",
      };
    }
  
    const resultado =
      pesquisaMercadoSchema.safeParse(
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
      const pesquisaExiste =
        await prisma.pesquisaMercado.findUnique({
          where: {
            id,
          },
          select: {
            id: true,
          },
        });
  
      if (!pesquisaExiste) {
        return {
          sucesso: false,
          mensagem:
            "A pesquisa de mercado que você tentou editar não foi encontrada.",
        };
      }
  
      const erroAvaliacao =
        await validarAvaliacao(
          dados.avaliacaoId,
        );
  
      if (erroAvaliacao) {
        return erroAvaliacao;
      }
  
      await prisma.pesquisaMercado.update({
        where: {
          id,
        },
  
        data: montarDadosPesquisa(
          dados,
        ),
      });
    } catch (erro) {
      console.error(
        "Erro ao atualizar pesquisa de mercado:",
        erro,
      );
  
      return {
        sucesso: false,
        mensagem:
          "Não foi possível atualizar a pesquisa de mercado. Tente novamente.",
      };
    }
  
    revalidatePath(
      "/pesquisa-mercado",
    );
  
    revalidatePath(
      `/pesquisa-mercado/${id}`,
    );
  
    revalidatePath(
      `/pesquisa-mercado/${id}/editar`,
    );
  
    redirect(
      `/pesquisa-mercado/${id}`,
    );
  }
  
  export async function obterPesquisaMercado(
    id: string,
  ) {
    return prisma.pesquisaMercado.findUnique({
      where: {
        id,
      },
    });
  }