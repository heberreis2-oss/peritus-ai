"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import { concluirAvaliacao } from "@/lib/calculos/conclusaoAvaliacao";

type ValorDecimal = {
  toString(): string;
};

export type SalvarResultadoActionState = {
  sucesso: boolean;
  mensagem: string;
};

function converterNumero(
  valor:
    | number
    | ValorDecimal
    | null
    | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return null;
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(valor.toString());

  return Number.isFinite(numero)
    ? numero
    : null;
}

function obterAreaAvalianda(imovel: {
  tipo: string;
  areaTerreno: ValorDecimal | null;
  areaConstruida: ValorDecimal | null;
  areaPrivativa: ValorDecimal | null;
}) {
  const areaTerreno =
    converterNumero(
      imovel.areaTerreno,
    );

  const areaConstruida =
    converterNumero(
      imovel.areaConstruida,
    );

  const areaPrivativa =
    converterNumero(
      imovel.areaPrivativa,
    );

  if (imovel.tipo === "TERRENO") {
    return (
      areaTerreno ??
      areaConstruida ??
      areaPrivativa ??
      0
    );
  }

  if (imovel.tipo === "APARTAMENTO") {
    return (
      areaPrivativa ??
      areaConstruida ??
      areaTerreno ??
      0
    );
  }

  return (
    areaConstruida ??
    areaPrivativa ??
    areaTerreno ??
    0
  );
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

export async function salvarResultadoAvaliacao(
  avaliacaoId: string,
): Promise<SalvarResultadoActionState> {
  await exigirUsuarioAutenticado();
  if (!avaliacaoId) {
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
          id: avaliacaoId,
        },

        select: {
          id: true,

          imovel: {
            select: {
              tipo: true,
              areaTerreno: true,
              areaConstruida: true,
              areaPrivativa: true,
            },
          },

          pesquisas: {
            where: {
              principal: true,
            },

            take: 1,

            select: {
              amostras: {
                where: { decisaoUso: "ADOTADA" },
                select: {
                  id: true,
                  valorHomogeneizado: true,
                },
              },
            },
          },
        },
      });

    if (!avaliacao) {
      return {
        sucesso: false,
        mensagem:
          "A avaliação não foi encontrada.",
      };
    }

    if (!avaliacao.imovel) {
      return {
        sucesso: false,
        mensagem:
          "A avaliação não possui imóvel vinculado.",
      };
    }

    const pesquisaPrincipal =
      avaliacao.pesquisas[0];

    if (!pesquisaPrincipal) {
      return {
        sucesso: false,
        mensagem:
          "A avaliação não possui uma pesquisa principal.",
      };
    }

    const areaAvalianda =
      obterAreaAvalianda(
        avaliacao.imovel,
      );

    const resultado =
      concluirAvaliacao({
        areaAvalianda,

        amostras:
          pesquisaPrincipal.amostras.map(
            (amostra) => ({
              id: amostra.id,

              valorHomogeneizado:
                amostra.valorHomogeneizado,
            }),
          ),
      });

    if (
      !resultado.determinacao.calculado ||
      resultado.valorFinal === null ||
      resultado.valorUnitarioAdotado ===
        null
    ) {
      return {
        sucesso: false,
        mensagem:
          resultado.determinacao
            .motivoNaoCalculado ??
          "Não foi possível calcular o resultado da avaliação.",
      };
    }

    await prisma.avaliacao.update({
      where: {
        id: avaliacaoId,
      },

      data: {
        valorAvaliado:
          resultado.valorFinal,

        valorMetroQuadrado:
          resultado.valorUnitarioAdotado,

        metodoAvaliacao:
          "Método comparativo direto de dados de mercado",
      },
    });

    revalidatePath(
      `/avaliacoes/${avaliacaoId}`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/resultado`,
    );

    return {
      sucesso: true,
      mensagem:
        "Resultado salvo com sucesso.",
    };
  } catch (erro) {
    console.error(
      "Erro ao salvar resultado da avaliação:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível salvar o resultado da avaliação.",
    };
  }
}
