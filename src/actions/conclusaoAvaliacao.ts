"use server";

import { concluirAvaliacao } from "@/lib/calculos/conclusaoAvaliacao";
import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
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
      : Number(
          valor.toString(),
        );

  return Number.isFinite(numero)
    ? numero
    : null;
}

function converterValorFormulario(
  valor: FormDataEntryValue | null,
) {
  if (
    valor === null ||
    typeof valor !== "string"
  ) {
    return null;
  }

  const texto = valor
    .trim()
    .replace(/\s/g, "");

  if (!texto) {
    return null;
  }

  /*
   * Aceita formatos comuns:
   * 377221.66
   * 377221,66
   * 377.221,66
   * R$ 377.221,66
   */
  const somenteNumero = texto
    .replace(/R\$/gi, "")
    .replace(/[^\d,.-]/g, "");

  let normalizado =
    somenteNumero;

  const possuiVirgula =
    normalizado.includes(",");

  const possuiPonto =
    normalizado.includes(".");

  if (
    possuiVirgula &&
    possuiPonto
  ) {
    /*
     * No formato brasileiro,
     * ponto é milhar e vírgula
     * é separador decimal.
     */
    normalizado =
      normalizado
        .replace(/\./g, "")
        .replace(",", ".");
  } else if (possuiVirgula) {
    normalizado =
      normalizado.replace(
        ",",
        ".",
      );
  }

  const numero =
    Number(normalizado);

  return Number.isFinite(numero)
    ? numero
    : null;
}

function normalizarMetodo(
  metodo: string | null | undefined,
) {
  return (
    metodo
      ?.trim()
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") ??
    ""
  );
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

  if (
    imovel.tipo ===
    "TERRENO"
  ) {
    return (
      areaTerreno ??
      areaConstruida ??
      areaPrivativa ??
      0
    );
  }

  if (
    imovel.tipo ===
    "APARTAMENTO"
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
  formData?: FormData,
) {
  await exigirUsuarioAutenticado();
  if (!avaliacaoId) {
    throw new Error(
      "Avaliação não informada.",
    );
  }

  const valorPretendido =
    converterValorFormulario(
      formData?.get(
        "valorPretendido",
      ) ?? null,
    );

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id: avaliacaoId,
      },

      select: {
        id: true,
        metodoAvaliacao: true,

        imovel: {
          select: {
            tipo: true,
            areaTerreno: true,
            areaConstruida: true,
            areaPrivativa: true,
          },
        },

        calculoQuantificacaoCusto: {
          select: {
            areaConstruida: true,
            custoUnitario: true,
            custoReproducao: true,
            fatorDepreciacao: true,
            valorCalculado: true,
            valorAdotado: true,
            fonteCusto: true,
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
              atualizadoEm:
                "desc",
            },
          ],

          take: 1,

          select: {
            id: true,
            principal: true,

            amostras: {
              where: { decisaoUso: "ADOTADA" },
              select: {
                id: true,
                valorHomogeneizado:
                  true,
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

  const metodoNormalizado =
    normalizarMetodo(
      avaliacao.metodoAvaliacao,
    );

  const metodoQuantificacaoCusto =
    metodoNormalizado.includes(
      "QUANTIFICACAO",
    ) ||
    metodoNormalizado.includes(
      "CUSTO",
    );

  if (metodoQuantificacaoCusto) {
    const calculo =
      avaliacao.calculoQuantificacaoCusto;

    if (!calculo) {
      throw new Error(
        "O cálculo da Quantificação do Custo ainda não foi preenchido.",
      );
    }

    const valorCalculado =
      converterNumero(
        calculo.valorCalculado,
      );

    const valorAdotado =
      converterNumero(
        calculo.valorAdotado,
      ) ??
      valorCalculado;

    const areaConstruida =
      converterNumero(
        calculo.areaConstruida,
      );

    const custoUnitario =
      converterNumero(
        calculo.custoUnitario,
      );

    const fatorDepreciacao =
      converterNumero(
        calculo.fatorDepreciacao,
      );

    if (
      valorAdotado === null
    ) {
      throw new Error(
        "O valor da Quantificação do Custo ainda não foi calculado.",
      );
    }

    if (
      areaConstruida === null ||
      custoUnitario === null ||
      fatorDepreciacao === null
    ) {
      throw new Error(
        "Os dados técnicos da Quantificação do Custo estão incompletos.",
      );
    }

    const conclusao =
      `Considerando a área construída de ${areaConstruida.toLocaleString(
        "pt-BR",
        {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        },
      )} m², o custo unitário de reprodução de ${custoUnitario.toLocaleString(
        "pt-BR",
        {
          style: "currency",
          currency: "BRL",
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        },
      )}/m² e o fator de depreciação de ${fatorDepreciacao.toLocaleString(
        "pt-BR",
        {
          minimumFractionDigits: 4,
          maximumFractionDigits: 4,
        },
      )}, o valor das benfeitorias determinado pelo Método da Quantificação do Custo corresponde a ${valorAdotado.toLocaleString(
        "pt-BR",
        {
          style: "currency",
          currency: "BRL",
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        },
      )}.`;

    await prisma.$transaction([
      prisma.avaliacao.update({
        where: {
          id: avaliacao.id,
        },

        data: {
          valorAvaliado:
            valorAdotado,

          /*
           * A Quantificação do Custo
           * determina o valor das
           * benfeitorias. Não gravamos
           * um valor unitário de mercado
           * neste campo.
           */
          valorMetroQuadrado:
            null,
        },
      }),

      prisma.laudo.updateMany({
        where: {
          status: { notIn: ["CONCLUIDO", "CANCELADO"] },
          OR: [{ arquivoUrl: null }, { arquivoUrl: { not: { startsWith: "/api/arquivos/laudos/" } } }],
          avaliacaoId:
            avaliacao.id,
        },

        data: {
          valorAvaliado:
            valorAdotado,

          conclusao,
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

    revalidatePath(
      "/laudos",
    );

    redirect(
      `/avaliacoes/${avaliacao.id}/resultado`,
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

  if (
    areaAvalianda <= 0
  ) {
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

      valorPretendido,
    });

  if (
    resultado
      .arredondamentoSolicitado &&
    !resultado
      .arredondamentoValido
  ) {
    throw new Error(
      resultado
        .motivoArredondamentoInvalido ??
        "O valor pretendido não pode ser adotado como arredondamento.",
    );
  }

  if (
    !resultado.determinacao
      .calculado ||
    resultado.valorFinal ===
      null ||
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
        status: { notIn: ["CONCLUIDO", "CANCELADO"] },
        OR: [{ arquivoUrl: null }, { arquivoUrl: { not: { startsWith: "/api/arquivos/laudos/" } } }],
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

  revalidatePath(
    "/laudos",
  );

  redirect(
    `/avaliacoes/${avaliacao.id}/resultado`,
  );
}
