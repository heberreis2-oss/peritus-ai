import { prisma } from "@/lib/prisma";
import { calcularExclusaoDefinitiva } from "@/lib/retencao/config";
import { removerArquivoFoto } from "@/lib/arquivos/fotos";

async function removerArquivos(arquivos: string[]) {
  await Promise.allSettled(arquivos.map(async (arquivo) => {
    try { await removerArquivoFoto(arquivo); } catch {
      console.error("Não foi possível remover uma fotografia expirada.");
    }
  }));
}

export async function enviarExpiradosParaLixeira(
  agora = new Date(),
) {
  const resultado =
    await prisma.avaliacao.updateMany({
      where: {
        excluidoEm: null,
        status: { not: "CONCLUIDA" },
        laudos: { none: { OR: [{ status: "CONCLUIDO" }, { arquivoUrl: { startsWith: "/api/arquivos/laudos/" } }] } },
        retencaoAte: {
          lte: agora,
        },
      },
      data: {
        excluidoEm: agora,
        excluirDefinitivamenteEm:
          calcularExclusaoDefinitiva(agora),
      },
    });

  return resultado.count;
}

export async function excluirAvaliacaoDefinitivamente(
  id: string,
) {
  const arquivosParaRemover: string[] = [];

  const resultado = await prisma.$transaction(
    async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Avaliacao" WHERE id = ${id} FOR UPDATE`;
      const avaliacao =
        await tx.avaliacao.findUnique({
          where: { id },
          select: {
            id: true,
            clienteId: true,
            imovelId: true,
            vistorias: {
              select: {
                id: true,
                fotos: {
                  select: {
                    arquivo: true,
                  },
                },
              },
            },
          },
        });

      if (!avaliacao) {
        return {
          excluida: false,
          clienteExcluido: false,
          imovelExcluido: false,
        };
      }

      const emitidos = await tx.laudo.count({ where: {
        avaliacaoId: id,
        OR: [{ status: "CONCLUIDO" }, { arquivoUrl: { startsWith: "/api/arquivos/laudos/" } }],
      } });
      if (emitidos > 0) {
        throw new Error("O trabalho possui laudo emitido e deve ser preservado no acervo.");
      }

      for (const vistoria of avaliacao.vistorias) {
        arquivosParaRemover.push(
          ...vistoria.fotos.map(
            (foto) => foto.arquivo,
          ),
        );
      }

      await tx.movimentacaoFinanceira.deleteMany({
        where: { avaliacaoId: id },
      });
      await tx.laudo.deleteMany({
        where: { avaliacaoId: id },
      });
      await tx.pesquisaMercado.deleteMany({
        where: { avaliacaoId: id },
      });
      await tx.vistoria.deleteMany({
        where: { avaliacaoId: id },
      });
      await tx.avaliacao.delete({
        where: { id },
      });

      let imovelExcluido = false;

      if (avaliacao.imovelId) {
        const imovel =
          await tx.imovel.findUnique({
            where: {
              id: avaliacao.imovelId,
            },
            select: {
              fotos: {
                select: {
                  arquivo: true,
                },
              },
              _count: {
                select: {
                  avaliacoes: true,
                  laudos: true,
                  vistorias: true,
                },
              },
            },
          });

        if (
          imovel &&
          imovel._count.avaliacoes === 0 &&
          imovel._count.laudos === 0 &&
          imovel._count.vistorias === 0
        ) {
          arquivosParaRemover.push(
            ...imovel.fotos.map(
              (foto) => foto.arquivo,
            ),
          );
          await tx.imovel.delete({
            where: {
              id: avaliacao.imovelId,
            },
          });
          imovelExcluido = true;
        }
      }

      let clienteExcluido = false;

      if (avaliacao.clienteId) {
        const cliente =
          await tx.cliente.findUnique({
            where: {
              id: avaliacao.clienteId,
            },
            select: {
              _count: {
                select: {
                  imoveis: true,
                  avaliacoes: true,
                  laudos: true,
                  movimentacoes: true,
                },
              },
            },
          });

        if (
          cliente &&
          cliente._count.imoveis === 0 &&
          cliente._count.avaliacoes === 0 &&
          cliente._count.laudos === 0 &&
          cliente._count.movimentacoes === 0
        ) {
          await tx.cliente.delete({
            where: {
              id: avaliacao.clienteId,
            },
          });
          clienteExcluido = true;
        }
      }

      return {
        excluida: true,
        clienteExcluido,
        imovelExcluido,
      };
    },
  );

  await removerArquivos(
    arquivosParaRemover,
  );

  return resultado;
}

export async function removerLixeiraExpirada(
  agora = new Date(),
) {
  const expiradas =
    await prisma.avaliacao.findMany({
      where: {
        excluidoEm: {
          not: null,
        },
        excluirDefinitivamenteEm: {
          lte: agora,
        },
        laudos: { none: { OR: [{ status: "CONCLUIDO" }, { arquivoUrl: { startsWith: "/api/arquivos/laudos/" } }] } },
      },
      select: {
        id: true,
      },
    });

  for (const avaliacao of expiradas) {
    await excluirAvaliacaoDefinitivamente(
      avaliacao.id,
    );
  }

  return expiradas.length;
}

export async function processarRetencao(
  agora = new Date(),
) {
  const enviadosParaLixeira =
    await enviarExpiradosParaLixeira(agora);
  const removidosDefinitivamente =
    await removerLixeiraExpirada(agora);

  return {
    enviadosParaLixeira,
    removidosDefinitivamente,
  };
}
