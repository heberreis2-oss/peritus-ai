"use server";

import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";

import {
  invalidarConclusaoPesquisaMercado,
} from "@/lib/avaliacoes/integridadePesquisa";

import {
  fatorHomogeneizacaoSchema,
  type FatorHomogeneizacaoInput,
} from "@/lib/validations/fatorHomogeneizacao";

import { revalidatePath } from "next/cache";

export type FatorHomogeneizacaoActionState = {
  sucesso: boolean;
  mensagem: string;

  erros?: Record<
    string,
    string[]
  >;

  valores?: Record<
    string,
    string
  >;
};

function obterTexto(
  formData: FormData,
  campo: string,
): string {
  const valor =
    formData.get(campo);

  return typeof valor ===
    "string"
    ? valor
    : "";
}

function obterValoresFormulario(
  formData: FormData,
): Record<string, string> {
  return {
    avaliacaoId:
      obterTexto(
        formData,
        "avaliacaoId",
      ),

    pesquisaId:
      obterTexto(
        formData,
        "pesquisaId",
      ),

    amostraId:
      obterTexto(
        formData,
        "amostraId",
      ),

    codigo:
      obterTexto(
        formData,
        "codigo",
      ),

    nome:
      obterTexto(
        formData,
        "nome",
      ),

    valor:
      obterTexto(
        formData,
        "valor",
      ),

    ordem:
      obterTexto(
        formData,
        "ordem",
      ),

    observacoes:
      obterTexto(
        formData,
        "observacoes",
      ),
  };
}

function arredondar(
  valor: number,
  casasDecimais: number,
): number {
  const fator =
    10 **
    casasDecimais;

  return (
    Math.round(
      (valor +
        Number.EPSILON) *
        fator,
    ) / fator
  );
}

function justificativaValida(
  observacoes:
    | string
    | null
    | undefined,
) {
  const texto =
    observacoes
      ?.trim() ?? "";

  if (
    texto.length < 15
  ) {
    return false;
  }

  const textoNormalizado =
    texto
      .normalize("NFD")
      .replace(
        /[\u0300-\u036f]/g,
        "",
      )
      .toLowerCase();

  const frasesGenericas = [
    "sem ajuste",
    "nao se aplica",
    "nao aplicavel",
    "compativel",
    "sem diferenca",
    "sem diferencas",
    "sem observacao",
    "sem observacoes",
    "ok",
  ];

  return !frasesGenericas.some(
    (frase) =>
      textoNormalizado ===
      frase,
  );
}

function revalidarPaginasFator(
  avaliacaoId: string,
  pesquisaId: string,
  amostraId?: string,
): void {
  const pesquisaUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}`;

  revalidatePath(
    `/avaliacoes/${avaliacaoId}`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/pesquisas`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/resultado`,
  );

  revalidatePath(
    pesquisaUrl,
  );

  if (amostraId) {
    revalidatePath(
      `${pesquisaUrl}/amostras/${amostraId}/editar`,
    );
  }

  revalidatePath(
    "/pesquisa-mercado",
  );

  revalidatePath(
    `/pesquisa-mercado/${pesquisaId}`,
  );
}

async function localizarAmostra(
  dados: Pick<
    FatorHomogeneizacaoInput,
    | "avaliacaoId"
    | "pesquisaId"
    | "amostraId"
  >,
) {
  return prisma
    .amostraMercado
    .findFirst({
      where: {
        id:
          dados.amostraId,

        pesquisaId:
          dados.pesquisaId,

        pesquisa: {
          avaliacaoId:
            dados.avaliacaoId,
        },
      },

      select: {
        id: true,

        valorMetroQuadrado:
          true,

        fatorOferta:
          true,
      },
    });
}

/**
 * ============================================================
 * RECÁLCULO DA HOMOGENEIZAÇÃO
 * ============================================================
 *
 * Fórmula:
 *
 * valor homogeneizado =
 * valor por m²
 * × fator de oferta
 * × produto dos fatores adicionais
 *
 * O software aplica somente fatores
 * cadastrados pelo avaliador.
 */
async function recalcularValorHomogeneizado(
  amostraId: string,
): Promise<void> {
  const amostra =
    await prisma
      .amostraMercado
      .findUnique({
        where: {
          id:
            amostraId,
        },

        select: {
          id: true,

          valorMetroQuadrado:
            true,

          fatorOferta:
            true,

          fatoresHomogeneizacao: {
            select: {
              valor:
                true,
            },
          },
        },
      });

  if (!amostra) {
    return;
  }

  if (
    amostra
      .valorMetroQuadrado ===
    null
  ) {
    await prisma
      .amostraMercado
      .update({
        where: {
          id:
            amostra.id,
        },

        data: {
          valorHomogeneizado:
            null,
        },
      });

    return;
  }

  const valorMetroQuadrado =
    Number(
      amostra
        .valorMetroQuadrado,
    );

  const fatorOferta =
    amostra
      .fatorOferta === null
      ? 1
      : Number(
          amostra
            .fatorOferta,
        );

  const produtoFatores =
    amostra
      .fatoresHomogeneizacao
      .reduce(
        (
          acumulado,
          fator,
        ) => {
          const numero =
            Number(
              fator.valor,
            );

          if (
            !Number.isFinite(
              numero,
            )
          ) {
            return acumulado;
          }

          return (
            acumulado *
            numero
          );
        },
        1,
      );

  const valorHomogeneizado =
    arredondar(
      valorMetroQuadrado *
        fatorOferta *
        produtoFatores,
      2,
    );

  await prisma
    .amostraMercado
    .update({
      where: {
        id:
          amostra.id,
      },

      data: {
        valorHomogeneizado,
      },
    });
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

function validarJustificativa(
  valores: Record<
    string,
    string
  >,
):
  | FatorHomogeneizacaoActionState
  | null {
  if (
    justificativaValida(
      valores.observacoes,
    )
  ) {
    return null;
  }

  return {
    sucesso: false,

    mensagem:
      "Informe a justificativa técnica do fator.",

    erros: {
      observacoes: [
        "Explique a diferença tratada e o fundamento técnico do coeficiente adotado.",
      ],
    },

    valores,
  };
}

export async function criarFatorHomogeneizacao(
  _estadoAnterior:
    FatorHomogeneizacaoActionState,

  formData: FormData,
): Promise<FatorHomogeneizacaoActionState> {
  await exigirUsuarioAutenticado();

  const valores =
    obterValoresFormulario(
      formData,
    );

  const erroJustificativa =
    validarJustificativa(
      valores,
    );

  if (
    erroJustificativa
  ) {
    return erroJustificativa;
  }

  const validacao =
    fatorHomogeneizacaoSchema.safeParse(
      valores,
    );

  if (
    !validacao.success
  ) {
    return {
      sucesso: false,

      mensagem:
        "Verifique os campos informados.",

      erros:
        validacao.error
          .flatten()
          .fieldErrors,

      valores,
    };
  }

  const dados =
    validacao.data;

  const amostra =
    await localizarAmostra(
      dados,
    );

  if (!amostra) {
    return {
      sucesso: false,

      mensagem:
        "A amostra de mercado não foi encontrada.",

      valores,
    };
  }

  const valorFator =
    Number(
      dados.valor,
    );

  if (
    !Number.isFinite(
      valorFator,
    ) ||
    valorFator <= 0
  ) {
    return {
      sucesso: false,

      mensagem:
        "O coeficiente informado é inválido.",

      erros: {
        valor: [
          "Informe um coeficiente maior que zero.",
        ],
      },

      valores,
    };
  }

  const fatorExistente =
    await prisma
      .fatorHomogeneizacao
      .findFirst({
        where: {
          amostraId:
            amostra.id,

          codigo:
            dados.codigo,
        },

        select: {
          id: true,
        },
      });

  if (
    fatorExistente
  ) {
    return {
      sucesso: false,

      mensagem:
        "Já existe um fator com este código para a amostra.",

      erros: {
        codigo: [
          "Utilize um código diferente.",
        ],
      },

      valores,
    };
  }

  try {
    await prisma
      .fatorHomogeneizacao
      .create({
        data: {
          amostraId:
            amostra.id,

          codigo:
            dados.codigo,

          nome:
            dados.nome,

          valor:
            dados.valor,

          ordem:
            dados.ordem,

          observacoes:
            dados
              .observacoes
              ?.trim() ??
            null,
        },
      });

    await recalcularValorHomogeneizado(
      amostra.id,
    );
  } catch (error) {
    console.error(
      "Erro ao criar fator de homogeneização:",
      error,
    );

    return {
      sucesso: false,

      mensagem:
        "Não foi possível cadastrar o fator de homogeneização.",

      valores,
    };
  }

  /*
   * Qualquer alteração em fator
   * modifica o resultado da pesquisa.
   *
   * Portanto uma conclusão anterior
   * precisa ser invalidada.
   */
  await invalidarConclusaoPesquisaMercado(
    dados.pesquisaId,
    dados.avaliacaoId,
  );

  revalidarPaginasFator(
    dados.avaliacaoId,
    dados.pesquisaId,
    dados.amostraId,
  );

  return {
    sucesso: true,

    mensagem:
      "Fator de homogeneização cadastrado com sucesso.",
  };
}

export async function atualizarFatorHomogeneizacao(
  fatorId: string,

  _estadoAnterior:
    FatorHomogeneizacaoActionState,

  formData: FormData,
): Promise<FatorHomogeneizacaoActionState> {
  await exigirUsuarioAutenticado();

  const valores =
    obterValoresFormulario(
      formData,
    );

  const erroJustificativa =
    validarJustificativa(
      valores,
    );

  if (
    erroJustificativa
  ) {
    return erroJustificativa;
  }

  const validacao =
    fatorHomogeneizacaoSchema.safeParse(
      valores,
    );

  if (
    !validacao.success
  ) {
    return {
      sucesso: false,

      mensagem:
        "Verifique os campos informados.",

      erros:
        validacao.error
          .flatten()
          .fieldErrors,

      valores,
    };
  }

  const dados =
    validacao.data;

  const amostra =
    await localizarAmostra(
      dados,
    );

  if (!amostra) {
    return {
      sucesso: false,

      mensagem:
        "A amostra de mercado não foi encontrada.",

      valores,
    };
  }

  const valorFator =
    Number(
      dados.valor,
    );

  if (
    !Number.isFinite(
      valorFator,
    ) ||
    valorFator <= 0
  ) {
    return {
      sucesso: false,

      mensagem:
        "O coeficiente informado é inválido.",

      erros: {
        valor: [
          "Informe um coeficiente maior que zero.",
        ],
      },

      valores,
    };
  }

  const fator =
    await prisma
      .fatorHomogeneizacao
      .findFirst({
        where: {
          id:
            fatorId,

          amostraId:
            amostra.id,
        },

        select: {
          id: true,
        },
      });

  if (!fator) {
    return {
      sucesso: false,

      mensagem:
        "O fator de homogeneização não foi encontrado.",

      valores,
    };
  }

  const fatorDuplicado =
    await prisma
      .fatorHomogeneizacao
      .findFirst({
        where: {
          amostraId:
            amostra.id,

          codigo:
            dados.codigo,

          NOT: {
            id:
              fator.id,
          },
        },

        select: {
          id: true,
        },
      });

  if (
    fatorDuplicado
  ) {
    return {
      sucesso: false,

      mensagem:
        "Já existe outro fator com este código para a amostra.",

      erros: {
        codigo: [
          "Utilize um código diferente.",
        ],
      },

      valores,
    };
  }

  try {
    await prisma
      .fatorHomogeneizacao
      .update({
        where: {
          id:
            fator.id,
        },

        data: {
          codigo:
            dados.codigo,

          nome:
            dados.nome,

          valor:
            dados.valor,

          ordem:
            dados.ordem,

          observacoes:
            dados
              .observacoes
              ?.trim() ??
            null,
        },
      });

    await recalcularValorHomogeneizado(
      amostra.id,
    );
  } catch (error) {
    console.error(
      "Erro ao atualizar fator de homogeneização:",
      error,
    );

    return {
      sucesso: false,

      mensagem:
        "Não foi possível atualizar o fator de homogeneização.",

      valores,
    };
  }

  await invalidarConclusaoPesquisaMercado(
    dados.pesquisaId,
    dados.avaliacaoId,
  );

  revalidarPaginasFator(
    dados.avaliacaoId,
    dados.pesquisaId,
    dados.amostraId,
  );

  return {
    sucesso: true,

    mensagem:
      "Fator de homogeneização atualizado com sucesso.",
  };
}

export async function excluirFatorHomogeneizacao(
  formData: FormData,
): Promise<void> {
  await exigirUsuarioAutenticado();

  const fatorId =
    obterTexto(
      formData,
      "fatorId",
    );

  const amostraId =
    obterTexto(
      formData,
      "amostraId",
    );

  const pesquisaId =
    obterTexto(
      formData,
      "pesquisaId",
    );

  const avaliacaoId =
    obterTexto(
      formData,
      "avaliacaoId",
    );

  if (
    !fatorId ||
    !amostraId ||
    !pesquisaId ||
    !avaliacaoId
  ) {
    return;
  }

  const fator =
    await prisma
      .fatorHomogeneizacao
      .findFirst({
        where: {
          id:
            fatorId,

          amostraId,

          amostra: {
            pesquisaId,

            pesquisa: {
              avaliacaoId,
            },
          },
        },

        select: {
          id: true,
          amostraId: true,
        },
      });

  if (!fator) {
    return;
  }

  try {
    await prisma
      .fatorHomogeneizacao
      .delete({
        where: {
          id:
            fator.id,
        },
      });

    await recalcularValorHomogeneizado(
      fator.amostraId,
    );
  } catch (error) {
    console.error(
      "Erro ao excluir fator de homogeneização:",
      error,
    );

    return;
  }

  await invalidarConclusaoPesquisaMercado(
    pesquisaId,
    avaliacaoId,
  );

  revalidarPaginasFator(
    avaliacaoId,
    pesquisaId,
    amostraId,
  );
}

export async function listarFatoresHomogeneizacao(
  amostraId: string,
  pesquisaId: string,
  avaliacaoId: string,
) {
  await exigirUsuarioAutenticado();

  const amostra =
    await prisma
      .amostraMercado
      .findFirst({
        where: {
          id:
            amostraId,

          pesquisaId,

          pesquisa: {
            avaliacaoId,
          },
        },

        select: {
          id: true,
        },
      });

  if (!amostra) {
    return [];
  }

  return prisma
    .fatorHomogeneizacao
    .findMany({
      where: {
        amostraId:
          amostra.id,
      },

      orderBy: [
        {
          ordem: "asc",
        },

        {
          nome: "asc",
        },
      ],
    });
}

export async function obterFatorHomogeneizacao(
  fatorId: string,
  amostraId: string,
  pesquisaId: string,
  avaliacaoId: string,
) {
  await exigirUsuarioAutenticado();

  return prisma
    .fatorHomogeneizacao
    .findFirst({
      where: {
        id:
          fatorId,

        amostraId,

        amostra: {
          pesquisaId,

          pesquisa: {
            avaliacaoId,
          },
        },
      },
    });
}