"use server";

import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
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

export type PesquisaPrincipalActionState = {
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

  return new Date(
    `${valor}T12:00:00`,
  );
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
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar a avaliação.",
      erros: {
        avaliacaoId: [
          "A avaliação é obrigatória.",
        ],
      },
    };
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
      dados.estado
        ?.trim()
        .toUpperCase() ?? null,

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

function revalidarRotasPesquisa(
  avaliacaoId: string,
  pesquisaId?: string,
) {
  revalidatePath(
    `/avaliacoes/${avaliacaoId}`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/pesquisas`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/resultado`,
  );

  if (pesquisaId) {
    revalidatePath(
      `/avaliacoes/${avaliacaoId}/pesquisas/${pesquisaId}`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/pesquisas/${pesquisaId}/editar`,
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

export async function criarPesquisaMercado(
  _estadoAnterior: PesquisaMercadoActionState,
  formData: FormData,
): Promise<PesquisaMercadoActionState> {
  await exigirUsuarioAutenticado();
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

  if (!dados.avaliacaoId) {
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar a avaliação.",
      erros: {
        avaliacaoId: [
          "A avaliação é obrigatória.",
        ],
      },
    };
  }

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
      await prisma.$transaction(
        async (transaction) => {
          const quantidadePesquisas =
            await transaction.pesquisaMercado.count({
              where: {
                avaliacaoId:
                  dados.avaliacaoId,
              },
            });

          return transaction.pesquisaMercado.create({
            data: {
              codigo:
                gerarCodigoPesquisa(),

              principal:
                quantidadePesquisas === 0,

              ...montarDadosPesquisa(
                dados,
              ),
            },

            select: {
              id: true,
            },
          });
        },
      );

    pesquisaCriadaId =
      pesquisa.id;
  } catch (erro) {
    console.error(
      "Erro ao cadastrar pesquisa de mercado:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível cadastrar a pesquisa de mercado. Tente novamente.",
    };
  }

  revalidarRotasPesquisa(
    dados.avaliacaoId,
    pesquisaCriadaId,
  );

  redirect(
    `/avaliacoes/${dados.avaliacaoId}/pesquisas/${pesquisaCriadaId}`,
  );
}

export async function atualizarPesquisaMercado(
  id: string,
  _estadoAnterior: PesquisaMercadoActionState,
  formData: FormData,
): Promise<PesquisaMercadoActionState> {
  await exigirUsuarioAutenticado();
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

  if (!dados.avaliacaoId) {
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar a avaliação.",
      erros: {
        avaliacaoId: [
          "A avaliação é obrigatória.",
        ],
      },
    };
  }

  try {
    const pesquisaExiste =
      await prisma.pesquisaMercado.findUnique({
        where: {
          id,
        },
        select: {
          id: true,
          avaliacaoId: true,
          principal: true,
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

    await prisma.$transaction(
      async (transaction) => {
        if (
          pesquisaExiste.principal &&
          pesquisaExiste.avaliacaoId !==
            dados.avaliacaoId
        ) {
          await transaction.pesquisaMercado.updateMany({
            where: {
              avaliacaoId:
                dados.avaliacaoId,
              principal: true,
              id: {
                not: id,
              },
            },
            data: {
              principal: false,
            },
          });
        }

        await transaction.pesquisaMercado.update({
          where: {
            id,
          },

          data: montarDadosPesquisa(
            dados,
          ),
        });
      },
    );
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

  revalidarRotasPesquisa(
    dados.avaliacaoId,
    id,
  );

  redirect(
    `/avaliacoes/${dados.avaliacaoId}/pesquisas/${id}`,
  );
}

export async function marcarPesquisaComoPrincipal(
  pesquisaId: string,
): Promise<PesquisaPrincipalActionState> {
  await exigirUsuarioAutenticado();
  if (!pesquisaId) {
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar a pesquisa de mercado.",
    };
  }

  try {
    const pesquisa =
      await prisma.pesquisaMercado.findUnique({
        where: {
          id: pesquisaId,
        },
        select: {
          id: true,
          avaliacaoId: true,
          principal: true,
        },
      });

    if (!pesquisa) {
      return {
        sucesso: false,
        mensagem:
          "A pesquisa de mercado não foi encontrada.",
      };
    }

    if (!pesquisa.avaliacaoId) {
      return {
        sucesso: false,
        mensagem:
          "Esta pesquisa não está vinculada a uma avaliação.",
      };
    }

    if (pesquisa.principal) {
      return {
        sucesso: true,
        mensagem:
          "Esta pesquisa já é a principal da avaliação.",
      };
    }

    await prisma.$transaction([
      prisma.pesquisaMercado.updateMany({
        where: {
          avaliacaoId:
            pesquisa.avaliacaoId,
          principal: true,
        },
        data: {
          principal: false,
        },
      }),

      prisma.pesquisaMercado.update({
        where: {
          id: pesquisa.id,
        },
        data: {
          principal: true,
        },
      }),
    ]);

    revalidarRotasPesquisa(
      pesquisa.avaliacaoId,
      pesquisa.id,
    );

    return {
      sucesso: true,
      mensagem:
        "Pesquisa definida como principal com sucesso.",
    };
  } catch (erro) {
    console.error(
      "Erro ao definir pesquisa como principal:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível definir a pesquisa como principal. Tente novamente.",
    };
  }
}

export async function obterPesquisaMercado(
  id: string,
) {
  await exigirUsuarioAutenticado();
  return prisma.pesquisaMercado.findUnique({
    where: {
      id,
    },
  });
}

export async function obterPesquisaPrincipal(
  avaliacaoId: string,
) {
  await exigirUsuarioAutenticado();
  if (!avaliacaoId) {
    return null;
  }

  const pesquisaPrincipal =
    await prisma.pesquisaMercado.findFirst({
      where: {
        avaliacaoId,
        principal: true,
      },
      include: {
        amostras: {
          include: {
            evidenciasFonte: {
              orderBy: [{ ordem: "asc" }, { criadoEm: "asc" }],
            },
            fatoresHomogeneizacao: {
              orderBy: {
                ordem: "asc",
              },
            },
          },
        },
      },
      orderBy: {
        atualizadoEm: "desc",
      },
    });

  if (pesquisaPrincipal) {
    return pesquisaPrincipal;
  }

  return prisma.pesquisaMercado.findFirst({
    where: {
      avaliacaoId,
      status: {
        not: "CANCELADA",
      },
    },
    include: {
      amostras: {
        include: {
          evidenciasFonte: {
            orderBy: [{ ordem: "asc" }, { criadoEm: "asc" }],
          },
          fatoresHomogeneizacao: {
            orderBy: {
              ordem: "asc",
            },
          },
        },
      },
    },
    orderBy: {
      atualizadoEm: "desc",
    },
  });
}
