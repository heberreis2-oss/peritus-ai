"use server";

import {
  analisarPesquisaMercado,
  calcularConclusaoComparativo,
  obterAreaAvaliavel,
} from "@/lib/avaliacoes/comparativo";

import {
  METODO_COMPARATIVO,
} from "@/lib/avaliacoes/metodosPermitidos";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function converterDecimalParaNumero(
  valor:
    | number
    | {
        toString(): string;
      }
    | null
    | undefined,
): number | null {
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

  if (!Number.isFinite(numero)) {
    return null;
  }

  return numero;
}

function revalidarRotasFinalizacao(
  avaliacaoId: string,
  pesquisaId: string,
) {
  revalidatePath(
    `/avaliacoes/${avaliacaoId}`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/pesquisas`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/pesquisas/${pesquisaId}`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/resultado`,
  );

  revalidatePath(
    "/pesquisa-mercado",
  );

  revalidatePath("/");
}

export async function excluirPesquisaMercado(
  avaliacaoId: string,
  pesquisaId: string,
): Promise<void> {
  const idAvaliacao =
    avaliacaoId.trim();

  const idPesquisa =
    pesquisaId.trim();

  if (!idAvaliacao) {
    throw new Error(
      "O identificador da avaliação não foi informado.",
    );
  }

  if (!idPesquisa) {
    throw new Error(
      "O identificador da pesquisa não foi informado.",
    );
  }

  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: idPesquisa,
        avaliacaoId: idAvaliacao,
      },

      select: {
        id: true,
        status: true,
      },
    });

  if (!pesquisa) {
    throw new Error(
      "Pesquisa de mercado não encontrada.",
    );
  }

  if (
    pesquisa.status === "CANCELADA"
  ) {
    revalidarRotasFinalizacao(
      idAvaliacao,
      idPesquisa,
    );

    return;
  }

  await prisma.pesquisaMercado.update({
    where: {
      id: idPesquisa,
    },

    data: {
      status: "CANCELADA",
      principal: false,
    },
  });

  revalidarRotasFinalizacao(
    idAvaliacao,
    idPesquisa,
  );
}

export async function finalizarPesquisaMercado(
  avaliacaoId: string,
  pesquisaId: string,
): Promise<void> {
  const idAvaliacao =
    avaliacaoId.trim();

  const idPesquisa =
    pesquisaId.trim();

  if (!idAvaliacao) {
    throw new Error(
      "O identificador da avaliação não foi informado.",
    );
  }

  if (!idPesquisa) {
    throw new Error(
      "O identificador da pesquisa não foi informado.",
    );
  }

  /*
   * Busca a pesquisa, suas amostras
   * e os dados necessários da avaliação.
   */
  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: idPesquisa,
        avaliacaoId: idAvaliacao,
      },

      select: {
        id: true,
        status: true,
        principal: true,

        amostras: {
          select: {
            id: true,
            valorHomogeneizado: true,
          },
        },

        avaliacao: {
          select: {
            id: true,
            metodoAvaliacao: true,

            imovel: {
              select: {
                id: true,
                tipo: true,
                areaTerreno: true,
                areaConstruida: true,
                areaPrivativa: true,
              },
            },
          },
        },
      },
    });

  if (!pesquisa) {
    throw new Error(
      "Pesquisa de mercado não encontrada.",
    );
  }

  if (
    pesquisa.status === "CANCELADA"
  ) {
    throw new Error(
      "Uma pesquisa cancelada não pode ser finalizada.",
    );
  }

  if (
    pesquisa.amostras.length < 1
  ) {
    throw new Error(
      "Cadastre pelo menos uma amostra antes de finalizar a pesquisa.",
    );
  }

  if (!pesquisa.avaliacao) {
    throw new Error(
      "A avaliação vinculada à pesquisa não foi encontrada.",
    );
  }

  /*
   * Se a avaliação NÃO estiver usando
   * o Método Comparativo, preservamos
   * o comportamento existente:
   *
   * apenas concluímos a pesquisa.
   *
   * Isso evita interferir no Evolutivo,
   * Renda, Involutivo ou Misto.
   */
  const ehMetodoComparativo =
    pesquisa.avaliacao.metodoAvaliacao ===
    METODO_COMPARATIVO;

  if (!ehMetodoComparativo) {
    if (
      pesquisa.status !== "CONCLUIDA"
    ) {
      await prisma.pesquisaMercado.update({
        where: {
          id: pesquisa.id,
        },

        data: {
          status: "CONCLUIDA",
        },
      });
    }

    revalidarRotasFinalizacao(
      idAvaliacao,
      idPesquisa,
    );

    redirect(
      `/avaliacoes/${idAvaliacao}`,
    );
  }

  /*
   * No Método Comparativo, somente
   * a pesquisa principal deve definir
   * o valor oficial da avaliação.
   */
  if (!pesquisa.principal) {
    throw new Error(
      "Esta pesquisa não é a pesquisa principal da avaliação. Defina-a como principal antes de utilizá-la para concluir o Método Comparativo.",
    );
  }

  const imovel =
    pesquisa.avaliacao.imovel;

  if (!imovel) {
    throw new Error(
      "A avaliação não possui um imóvel vinculado.",
    );
  }

  /*
   * 1. Tratamento estatístico
   * das amostras.
   */
  const analise =
    analisarPesquisaMercado(
      pesquisa.amostras,
    );

  if (
    analise.quantidadeValida < 1
  ) {
    throw new Error(
      "Nenhuma amostra possui valor homogeneizado válido. Revise as amostras antes de finalizar a pesquisa.",
    );
  }

  if (
    analise.valorUnitarioAdotado ===
    null
  ) {
    throw new Error(
      "Não foi possível determinar o valor unitário da avaliação.",
    );
  }

  /*
   * 2. Determinação automática
   * da área avaliável.
   */
  const areaAvaliavel =
    obterAreaAvaliavel({
      tipoImovel:
        imovel.tipo,

      areaTerreno:
        converterDecimalParaNumero(
          imovel.areaTerreno,
        ),

      areaConstruida:
        converterDecimalParaNumero(
          imovel.areaConstruida,
        ),

      areaPrivativa:
        converterDecimalParaNumero(
          imovel.areaPrivativa,
        ),
    });

  if (
    areaAvaliavel.area === null
  ) {
    throw new Error(
      areaAvaliavel.justificativa ??
        "Não foi possível determinar a área utilizada no cálculo da avaliação.",
    );
  }

  /*
   * 3. Cálculo da conclusão
   * do Método Comparativo.
   */
  const conclusao =
    calcularConclusaoComparativo({
      valorUnitario:
        analise.valorUnitarioAdotado,

      areaImovel:
        areaAvaliavel.area,
    });

  if (
    conclusao.valorCalculado ===
    null
  ) {
    const erroCritico =
      conclusao.alertas.find(
        (alerta) =>
          alerta.severidade ===
          "critico",
      );

    throw new Error(
      erroCritico?.mensagem ??
        "Não foi possível calcular o valor final do imóvel.",
    );
  }

  /*
   * 4. Persistência.
   *
   * Pesquisa e avaliação são atualizadas
   * na mesma transação.
   */
  await prisma.$transaction(
    async (transaction) => {
      await transaction
        .pesquisaMercado
        .update({
          where: {
            id: pesquisa.id,
          },

          data: {
            status: "CONCLUIDA",
          },
        });

      await transaction
        .avaliacao
        .update({
          where: {
            id: pesquisa.avaliacao!.id,
          },

          data: {
            valorMetroQuadrado:
              analise.valorUnitarioAdotado,

            valorAvaliado:
              conclusao.valorCalculado,
          },
        });
    },
  );

  revalidarRotasFinalizacao(
    idAvaliacao,
    idPesquisa,
  );

  redirect(
    `/avaliacoes/${idAvaliacao}`,
  );
}