import { prisma } from "@/lib/prisma";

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

export async function sincronizarStatusAvaliacao(
  avaliacaoId: string,
): Promise<"CONCLUIDA" | "EM_ANDAMENTO" | null> {
  const id =
    avaliacaoId.trim();

  if (!id) {
    return null;
  }

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
        titulo: true,
        finalidade: true,
        clienteId: true,
        imovelId: true,
        metodoAvaliacao: true,
        valorAvaliado: true,
        status: true,

        vistorias: {
          where: {
            status: {
              not: "CANCELADA",
            },
          },

          select: {
            status: true,
            dataRealizada: true,
          },
        },

        pesquisas: {
          where: {
            status: {
              not: "CANCELADA",
            },
          },

          select: {
            status: true,

            _count: {
              select: {
                amostras: true,
              },
            },
          },
        },

        laudos: {
          where: {
            status: {
              not: "CANCELADO",
            },
          },

          select: {
            status: true,
          },
        },

        movimentacoes: {
          where: {
            status: {
              not: "CANCELADO",
            },
          },

          select: {
            status: true,
          },
        },

        calculoQuantificacaoCusto: {
          select: {
            valorCalculado: true,
            valorAdotado: true,
          },
        },
      },
    });

  if (!avaliacao) {
    return null;
  }

  if (
    avaliacao.status ===
    "CANCELADA"
  ) {
    return null;
  }

  const temDadosBasicos =
    Boolean(
      avaliacao.titulo,
    ) &&
    Boolean(
      avaliacao.finalidade,
    ) &&
    Boolean(
      avaliacao.clienteId,
    ) &&
    Boolean(
      avaliacao.imovelId,
    );

  const vistoriaConcluida =
    avaliacao.vistorias.some(
      (vistoria) =>
        vistoria.status ===
          "REALIZADA" ||
        vistoria.dataRealizada !==
          null,
    );

  const pesquisaConcluida =
    avaliacao.pesquisas.some(
      (pesquisa) =>
        pesquisa.status ===
          "CONCLUIDA",
    );

  const quantidadeAmostras =
    avaliacao.pesquisas.reduce(
      (
        total,
        pesquisa,
      ) =>
        total +
        pesquisa._count.amostras,
      0,
    );

  const laudoConcluido =
    avaliacao.laudos.some(
      (laudo) =>
        laudo.status ===
        "CONCLUIDO",
    );

  const financeiroConcluido =
    avaliacao.movimentacoes.some(
      (movimentacao) =>
        movimentacao.status ===
        "PAGO",
    );

  const metodoNormalizado =
    normalizarMetodo(
      avaliacao.metodoAvaliacao,
    );

  const usaQuantificacaoCusto =
    metodoNormalizado.includes(
      "QUANTIFICACAO",
    ) ||
    metodoNormalizado.includes(
      "CUSTO",
    );

  const exigePesquisaMercado =
    !usaQuantificacaoCusto;

  const calculoQuantificacaoConcluido =
    Boolean(
      avaliacao
        .calculoQuantificacaoCusto &&
      (
        avaliacao
          .calculoQuantificacaoCusto
          .valorAdotado !== null ||
        avaliacao
          .calculoQuantificacaoCusto
          .valorCalculado !== null
      ),
    );

  const resultadoConcluido =
    usaQuantificacaoCusto
      ? calculoQuantificacaoConcluido
      : avaliacao.valorAvaliado !==
        null;

  const pesquisaObrigatoriaConcluida =
    !exigePesquisaMercado ||
    (
      pesquisaConcluida &&
      quantidadeAmostras >= 1
    );

  const avaliacaoFinalizada =
    temDadosBasicos &&
    vistoriaConcluida &&
    pesquisaObrigatoriaConcluida &&
    resultadoConcluido &&
    laudoConcluido &&
    financeiroConcluido;

  const novoStatus =
    avaliacaoFinalizada
      ? "CONCLUIDA"
      : "EM_ANDAMENTO";

  if (
    avaliacao.status !==
    novoStatus
  ) {
    await prisma.avaliacao.update({
      where: {
        id: avaliacao.id,
      },

      data: {
        status: novoStatus,
      },
    });
  }

  return novoStatus;
}