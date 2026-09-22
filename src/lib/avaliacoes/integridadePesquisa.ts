import { prisma } from "@/lib/prisma";
import {
  sincronizarStatusAvaliacao,
} from "@/lib/avaliacoes/statusAvaliacao";

function normalizarMetodo(
  metodo:
    | string
    | null
    | undefined,
) {
  return (metodo ?? "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    );
}

/**
 * Invalida uma conclusão de pesquisa
 * quando os dados que a fundamentam
 * são alterados.
 *
 * Regras:
 *
 * 1. Pesquisa já concluída volta para
 *    EM_ANDAMENTO.
 *
 * 2. Se ela for a pesquisa principal
 *    de uma avaliação pelo Método
 *    Comparativo, os valores oficiais
 *    derivados da pesquisa são limpos.
 *
 * 3. A nova conclusão somente será
 *    gravada quando o usuário finalizar
 *    novamente a pesquisa e o motor
 *    recalcular todos os resultados.
 */
export async function invalidarConclusaoPesquisaMercado(
  pesquisaId: string,
  avaliacaoId: string,
): Promise<boolean> {
  const idPesquisa =
    pesquisaId.trim();

  const idAvaliacao =
    avaliacaoId.trim();

  if (
    !idPesquisa ||
    !idAvaliacao
  ) {
    return false;
  }

  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: idPesquisa,
        avaliacaoId:
          idAvaliacao,
      },

      select: {
        id: true,
        status: true,
        principal: true,

        avaliacao: {
          select: {
            id: true,
            metodoAvaliacao:
              true,
          },
        },
      },
    });

  if (!pesquisa) {
    return false;
  }

  if (
    pesquisa.status !==
    "CONCLUIDA"
  ) {
    return false;
  }

  const metodo =
    normalizarMetodo(
      pesquisa.avaliacao
        ?.metodoAvaliacao,
    );

  const ehComparativo =
    metodo.includes(
      "COMPARATIVO",
    );

  const limparResultadoOficial =
    Boolean(
      pesquisa.principal &&
      ehComparativo &&
      pesquisa.avaliacao,
    );

  await prisma.$transaction(
    async (transaction) => {
      await transaction
        .pesquisaMercado
        .update({
          where: {
            id: pesquisa.id,
          },

          data: {
            status:
              "EM_ANDAMENTO",
          },
        });

      if (
        limparResultadoOficial &&
        pesquisa.avaliacao
      ) {
        await transaction
          .avaliacao
          .update({
            where: {
              id:
                pesquisa
                  .avaliacao.id,
            },

            data: {
              valorMetroQuadrado:
                null,

              valorAvaliado:
                null,
            },
          });
      }
    },
  );

  await sincronizarStatusAvaliacao(
    idAvaliacao,
  );

  return true;
}