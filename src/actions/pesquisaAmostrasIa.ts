"use server";

import { obterUsuarioSessao } from "@/lib/auth";
import { METODO_INVOLUTIVO } from "@/lib/avaliacoes/metodosPermitidos";
import { pesquisarAmostrasIa } from "@/lib/ia/pesquisaAmostras/servico";
import { prisma } from "@/lib/prisma";

import type {
  ContextoPesquisaAmostrasIa,
  ImovelReferenciaPesquisaIa,
  ResultadoPesquisaAmostrasIa,
} from "@/lib/ia/pesquisaAmostras/tipos";

export type PesquisaAmostrasIaActionResultado =
  ResultadoPesquisaAmostrasIa;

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

function converterParaNumero(
  valor:
    | {
        toString(): string;
      }
    | number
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

function montarImovelReferencia(
  imovel: {
    tipo: string;

    cep: string | null;
    logradouro: string | null;
    numero: string | null;
    complemento: string | null;

    bairro: string | null;
    cidade: string | null;
    estado: string | null;

    areaTerreno:
      | {
          toString(): string;
        }
      | null;

    areaConstruida:
      | {
          toString(): string;
        }
      | null;

    areaPrivativa:
      | {
          toString(): string;
        }
      | null;

    quartos: number | null;
    suites: number | null;
    banheiros: number | null;
    vagas: number | null;
  },
): ImovelReferenciaPesquisaIa {
  return {
    tipo: imovel.tipo,

    cep: imovel.cep,
    logradouro: imovel.logradouro,
    numero: imovel.numero,
    complemento: imovel.complemento,

    bairro: imovel.bairro,
    cidade: imovel.cidade,
    estado: imovel.estado,

    areaTerreno:
      converterParaNumero(
        imovel.areaTerreno,
      ),

    areaConstruida:
      converterParaNumero(
        imovel.areaConstruida,
      ),

    areaPrivativa:
      converterParaNumero(
        imovel.areaPrivativa,
      ),

    quartos: imovel.quartos,
    suites: imovel.suites,
    banheiros: imovel.banheiros,
    vagas: imovel.vagas,
  };
}

function montarContextoPesquisa(
  finalidadePesquisa: string | null,
  finalidadeAvaliacao: string | null,
): ContextoPesquisaAmostrasIa {
  const finalidade =
    finalidadePesquisa?.trim() ||
    finalidadeAvaliacao?.trim() ||
    null;

  if (finalidade === "LOCACAO") {
    return {
      finalidade,
      tipoOferta: "LOCACAO",
    };
  }

  if (
    finalidade &&
    [
      "COMPRA_VENDA",
      "FINANCIAMENTO",
      "GARANTIA",
      "JUDICIAL",
      "INVENTARIO",
      "DESAPROPRIACAO",
    ].includes(finalidade)
  ) {
    return {
      finalidade,
      tipoOferta: "VENDA",
    };
  }

  return {
    finalidade,
    tipoOferta: null,
  };
}
export async function executarPesquisaAmostrasIa(
  avaliacaoId: string,
  pesquisaId: string,
): Promise<PesquisaAmostrasIaActionResultado> {
  await exigirUsuarioAutenticado();

  const avaliacaoIdNormalizado =
    avaliacaoId?.trim();

  const pesquisaIdNormalizado =
    pesquisaId?.trim();

  if (
    !avaliacaoIdNormalizado ||
    !pesquisaIdNormalizado
  ) {
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar a avaliação ou a pesquisa de mercado.",
      candidatos: [],
    };
  }

  try {
    const pesquisa =
      await prisma.pesquisaMercado.findFirst({
        where: {
          id: pesquisaIdNormalizado,
          avaliacaoId:
            avaliacaoIdNormalizado,
        },

        select: {
          id: true,
          avaliacaoId: true,
          finalidade: true,

          avaliacao: {
            select: {
              id: true,
              finalidade: true,
              metodoAvaliacao: true,

              imovel: {
                select: {
                  tipo: true,

                  cep: true,
                  logradouro: true,
                  numero: true,
                  complemento: true,

                  bairro: true,
                  cidade: true,
                  estado: true,

                  areaTerreno: true,
                  areaConstruida: true,
                  areaPrivativa: true,

                  quartos: true,
                  suites: true,
                  banheiros: true,
                  vagas: true,
                },
              },
            },
          },
        },
      });

    if (!pesquisa) {
      return {
        sucesso: false,
        mensagem:
          "A pesquisa de mercado não foi encontrada para esta avaliação.",
        candidatos: [],
      };
    }

    if (!pesquisa.avaliacao) {
      return {
        sucesso: false,
        mensagem:
          "A avaliação vinculada à pesquisa não foi encontrada.",
        candidatos: [],
      };
    }

    if (
      pesquisa.avaliacao.metodoAvaliacao?.trim() ===
      METODO_INVOLUTIVO
    ) {
      return {
        sucesso: false,
        mensagem:
          "A pesquisa inteligente de amostras não é utilizada no Método Involutivo.",
        candidatos: [],
      };
    }

    const imovel =
      pesquisa.avaliacao.imovel;

    if (!imovel) {
      return {
        sucesso: false,
        mensagem:
          "O imóvel avaliando não foi encontrado.",
        candidatos: [],
      };
    }

    const imovelReferencia =
      montarImovelReferencia(imovel);

    const contextoPesquisa =
      montarContextoPesquisa(
        pesquisa.finalidade,
        pesquisa.avaliacao.finalidade,
      );

    if (!contextoPesquisa.tipoOferta) {
      return {
        sucesso: false,
        mensagem:
          "A finalidade selecionada não permite identificar se a pesquisa deve buscar anúncios de venda ou locação. Defina uma finalidade compatível antes de utilizar a PERITUS IA.",
        candidatos: [],
      };
    }

    return await pesquisarAmostrasIa(
      imovelReferencia,
      contextoPesquisa,
    );
  } catch (erro) {
    console.error(
      "Erro ao executar pesquisa da PERITUS IA:",
      erro instanceof Error
        ? erro.message
        : "Erro desconhecido",
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível executar a pesquisa da PERITUS IA neste momento.",
      candidatos: [],
    };
  }
}
