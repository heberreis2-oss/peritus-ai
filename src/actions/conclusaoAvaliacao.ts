"use server";

import { concluirAvaliacao } from "@/lib/calculos/conclusaoAvaliacao";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

type ValorDecimal = {
  toString(): string;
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

  if (
    imovel.tipo === "APARTAMENTO"
  ) {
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

export async function salvarResultadoAvaliacao(
  avaliacaoId: string,
) {
  if (!avaliacaoId) {
    throw new Error(
      "Avaliação não informada.",
    );
  }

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
            status: {
              not: "CANCELADA",
            },
          },

          orderBy: [
            {
              principal: "desc",
            },
            {
              atualizadoEm: "desc",
            },
          ],

          take: 1,

          select: {
            id: true,
            principal: true,

            amostras: {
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
    throw new Error(
      "Avaliação não encontrada.",
    );
  }

  if (!avaliacao.imovel) {
    throw new Error(
      "A avaliação não possui um imóvel vinculado.",
    );
  }

  const pesquisa =
    avaliacao.pesquisas[0];

  if (!pesquisa) {
    throw new Error(
      "Nenhuma pesquisa de mercado foi encontrada.",
    );
  }

  const areaAvalianda =
    obterAreaAvalianda(
      avaliacao.imovel,
    );

  if (areaAvalianda <= 0) {
    throw new Error(
      "A área avalianda não é válida.",
    );
  }

  const resultado =
    concluirAvaliacao({
      areaAvalianda,

      amostras:
        pesquisa.amostras.map(
          (amostra) => ({
            id: amostra.id,
            valorHomogeneizado:
              amostra.valorHomogeneizado,
          }),
        ),
    });

  if (
    !resultado.determinacao
      .calculado ||
    resultado.valorFinal === null ||
    resultado.valorUnitarioAdotado ===
      null
  ) {
    throw new Error(
      resultado.determinacao
        .motivoNaoCalculado ??
        "Não foi possível concluir a avaliação.",
    );
  }

  await prisma.$transaction([
    prisma.avaliacao.update({
      where: {
        id: avaliacao.id,
      },

      data: {
        valorAvaliado:
          resultado.valorFinal,

        valorMetroQuadrado:
          resultado.valorUnitarioAdotado,
      },
    }),

    prisma.laudo.updateMany({
      where: {
        avaliacaoId:
          avaliacao.id,
      },

      data: {
        valorAvaliado:
          resultado.valorFinal,

        conclusao:
          resultado.conclusaoTextual,
      },
    }),
  ]);

  revalidatePath(
    `/avaliacoes/${avaliacao.id}`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacao.id}/resultado`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacao.id}/laudo`,
  );

  revalidatePath("/laudos");

  redirect(
    `/avaliacoes/${avaliacao.id}/resultado`,
  );
}