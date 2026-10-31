"use server";

import { exigirSessaoPagina } from "@/lib/auth";
import { obterPesquisaPrincipal } from "@/actions/pesquisaMercado";
import {
  analisarPesquisaMercado,
} from "@/lib/avaliacoes/comparativo";
import { concluirAvaliacao } from "@/lib/calculos/conclusaoAvaliacao";
import { prisma } from "@/lib/prisma";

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

function normalizar(
  valor: string | null | undefined,
) {
  return (
    valor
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
    converterNumero(imovel.areaTerreno);

  const areaConstruida =
    converterNumero(imovel.areaConstruida);

  const areaPrivativa =
    converterNumero(imovel.areaPrivativa);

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

export async function obterPendenciasEmissaoLaudo(
  avaliacaoId: string,
): Promise<string[]> {
  await exigirSessaoPagina();
  const [avaliacao, pesquisaPrincipal] =
    await Promise.all([
      prisma.avaliacao.findUnique({
        where: {
          id: avaliacaoId,
        },
        select: {
          id: true,
          finalidade: true,
          naturezaTrabalho: true,
          metodoAvaliacao: true,
          valorAvaliado: true,
          responsavelTecnico: true,
          registroProfissional: true,

          imovel: {
            select: {
              tipo: true,
              areaTerreno: true,
              areaConstruida: true,
              areaPrivativa: true,
            },
          },

          calculoValorLocativo: {
            select: {
              pesquisaMercadoId: true,
              areaAdotada: true,
              valorUnitarioReferencia: true,
              valorLocativoCalculado: true,
              valorAdotado: true,
            },
          },

          calculoEvolutivo: {
            select: {
              pesquisaMercadoId: true,
              valorCalculado: true,
              valorAdotado: true,
            },
          },

          calculoInvolutivo: {
            select: {
              pesquisaMercadoId: true,
              areaComercializavel: true,
              valorUnitarioReferencia: true,
              receitaGeralVendas: true,
              valorCalculado: true,
              valorAdotado: true,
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
            },
          },

          dadosJudiciais: {
            select: {
              numeroProcesso: true,
              tribunal: true,
              comarca: true,
              vara: true,
              objetoPericia: true,

              quesitos: {
                select: {
                  resposta: true,
                  naoAplicavel: true,
                },
              },
            },
          },

          vistorias: {
            orderBy: [
              {
                dataRealizada: "desc",
              },
              {
                criadoEm: "desc",
              },
            ],
            take: 1,
            select: {
              id: true,
              dataRealizada: true,

              fotos: {
                select: {
                  id: true,
                },
              },

              patologias: {
                select: {
                  id: true,

                  ambiente: {
                    select: {
                      id: true,
                    },
                  },

                  evidencias: {
                    select: {
                      id: true,
                    },
                  },
                },
              },
            },
          },
        },
      }),

      obterPesquisaPrincipal(
        avaliacaoId,
      ),
    ]);

  const pendencias: string[] = [];

  if (!avaliacao) {
    return [
      "Avaliação não encontrada.",
    ];
  }

  const vistoriaPrincipal =
    avaliacao.vistorias[0] ?? null;

  const imovelEhTerreno =
    avaliacao.imovel?.tipo ===
    "TERRENO";

  if (!vistoriaPrincipal) {
    pendencias.push(
      "Vistoria não vinculada à avaliação.",
    );
  } else if (
    !vistoriaPrincipal.dataRealizada
  ) {
    pendencias.push(
      "Vistoria ainda não marcada como realizada.",
    );
  }

  if (
    !imovelEhTerreno &&
    (vistoriaPrincipal?.fotos.length ?? 0) ===
      0
  ) {
    pendencias.push(
      "Nenhuma fotografia foi cadastrada na vistoria.",
    );
  }

  const patologias =
    vistoriaPrincipal?.patologias ?? [];

  const patologiasSemAmbiente =
    patologias.filter(
      (patologia) =>
        !patologia.ambiente,
    );

  if (
    patologiasSemAmbiente.length > 0
  ) {
    pendencias.push(
      `${patologiasSemAmbiente.length} manifestação(ões) patológica(s) sem ambiente vinculado.`,
    );
  }

  const patologiasSemEvidencia =
    patologias.filter(
      (patologia) =>
        patologia.evidencias.length === 0,
    );

  if (
    patologiasSemEvidencia.length > 0
  ) {
    pendencias.push(
      `${patologiasSemEvidencia.length} manifestação(ões) patológica(s) sem evidência fotográfica vinculada.`,
    );
  }

  const finalidadeNormalizada =
    normalizar(
      avaliacao.finalidade,
    );

  const ehLocacao =
    finalidadeNormalizada ===
    "LOCACAO";

  const metodoNormalizado =
    normalizar(
      avaliacao.metodoAvaliacao,
    );

  const metodoEvolutivo =
    metodoNormalizado.includes(
      "EVOLUTIVO",
    );

  const metodoInvolutivo =
    metodoNormalizado.includes(
      "INVOLUTIVO",
    );

  const metodoQuantificacaoCusto =
    metodoNormalizado.includes(
      "QUANTIFICACAO",
    ) ||
    metodoNormalizado.includes(
      "CUSTO",
    );

  let valorFinal: number | null =
    converterNumero(
      avaliacao.valorAvaliado,
    );

  // Reavaliar a pesquisa atualmente utilizada, inclusive quando já há valores salvos.
  const pesquisaUsadaId = ehLocacao
    ? avaliacao.calculoValorLocativo?.pesquisaMercadoId
    : metodoEvolutivo
      ? avaliacao.calculoEvolutivo?.pesquisaMercadoId
      : metodoInvolutivo
        ? avaliacao.calculoInvolutivo?.pesquisaMercadoId
        : metodoQuantificacaoCusto ? null : pesquisaPrincipal?.id;
  const pesquisaUsada = pesquisaUsadaId
    ? pesquisaPrincipal?.id === pesquisaUsadaId
      ? pesquisaPrincipal
      : await prisma.pesquisaMercado.findFirst({
          where: { id: pesquisaUsadaId, avaliacaoId: avaliacao.id },
          select: { amostras: { select: { id: true, valorHomogeneizado: true } } },
        })
    : null;
  const analisePesquisaUsada = pesquisaUsada ? analisarPesquisaMercado(pesquisaUsada.amostras) : null;
  if (analisePesquisaUsada?.motivoBloqueio) pendencias.push(analisePesquisaUsada.motivoBloqueio);

  if (ehLocacao) {
    const calculo =
      avaliacao.calculoValorLocativo;

    if (!calculo) {
      pendencias.push(
        "Cálculo do valor locativo ainda não preenchido.",
      );
    } else {
      const pesquisaLocacao =
        calculo.pesquisaMercadoId
          ? await prisma.pesquisaMercado.findFirst({
              where: {
                id:
                  calculo.pesquisaMercadoId,
                avaliacaoId:
                  avaliacao.id,
              },
              select: {
                id: true,
                amostras: {
                  select: {
                    id: true,
                    valorHomogeneizado:
                      true,
                  },
                },
              },
            })
          : null;

      if (!pesquisaLocacao) {
        pendencias.push(
          "Pesquisa de mercado de locação não localizada.",
        );
      }

      const areaAdotada =
        converterNumero(
          calculo.areaAdotada,
        );

      if (
        areaAdotada === null ||
        areaAdotada <= 0
      ) {
        pendencias.push(
          "Área adotada para o valor locativo não informada.",
        );
      }

      const analise =
        pesquisaLocacao
          ? analisarPesquisaMercado(
              pesquisaLocacao.amostras.map(
                (amostra) => ({
                  id: amostra.id,
                  valorHomogeneizado:
                    amostra.valorHomogeneizado,
                }),
              ),
            )
          : null;

      const valorUnitario =
        analise?.necessitaNovaColeta ? null : analise?.valorUnitarioAdotado ??
        converterNumero(
          calculo.valorUnitarioReferencia,
        );

      if (
        valorUnitario === null ||
        valorUnitario <= 0
      ) {
        pendencias.push(
          "Valor unitário locativo de referência não informado.",
        );
      }

      const valorCalculado =
        areaAdotada !== null &&
        areaAdotada > 0 &&
        valorUnitario !== null &&
        valorUnitario > 0
          ? Math.round(
              areaAdotada *
                valorUnitario *
                100,
            ) / 100
          : converterNumero(
              calculo.valorLocativoCalculado,
            );

      valorFinal =
        converterNumero(
          calculo.valorAdotado,
        ) ??
        valorCalculado ??
        valorFinal;

      if (
        valorFinal === null ||
        valorFinal <= 0
      ) {
        pendencias.push(
          "Valor locativo mensal ainda não calculado.",
        );
      }
    }
  } else if (metodoEvolutivo) {
    const calculo =
      avaliacao.calculoEvolutivo;

    if (!calculo) {
      pendencias.push(
        "Cálculo do Método Evolutivo ainda não preenchido.",
      );
    } else {
      valorFinal =
        converterNumero(
          calculo.valorAdotado,
        ) ??
        converterNumero(
          calculo.valorCalculado,
        ) ??
        valorFinal;

      if (valorFinal === null) {
        pendencias.push(
          "Valor do Método Evolutivo ainda não calculado.",
        );
      }
    }
  } else if (metodoInvolutivo) {
    const calculo =
      avaliacao.calculoInvolutivo;

    if (!calculo) {
      pendencias.push(
        "Cálculo do Método Involutivo ainda não preenchido.",
      );
    } else {
      const pesquisaInvolutivo =
        calculo.pesquisaMercadoId
          ? await prisma.pesquisaMercado.findFirst({
              where: {
                id:
                  calculo.pesquisaMercadoId,
                avaliacaoId:
                  avaliacao.id,
              },
              select: {
                id: true,
              },
            })
          : null;

      if (!pesquisaInvolutivo) {
        pendencias.push(
          "Pesquisa de mercado do empreendimento hipotético não localizada.",
        );
      }

      if (
        converterNumero(
          calculo.areaComercializavel,
        ) === null
      ) {
        pendencias.push(
          "Área comercializável do empreendimento hipotético não informada.",
        );
      }

      if (
        converterNumero(
          calculo.valorUnitarioReferencia,
        ) === null
      ) {
        pendencias.push(
          "Valor unitário de referência do Método Involutivo não informado.",
        );
      }

      if (
        converterNumero(
          calculo.receitaGeralVendas,
        ) === null
      ) {
        pendencias.push(
          "Receita Geral de Vendas do Método Involutivo não calculada.",
        );
      }

      valorFinal =
        converterNumero(
          calculo.valorAdotado,
        ) ??
        converterNumero(
          calculo.valorCalculado,
        ) ??
        valorFinal;

      if (valorFinal === null) {
        pendencias.push(
          "Valor do Método Involutivo ainda não calculado.",
        );
      }
    }
  } else if (
    metodoQuantificacaoCusto
  ) {
    const calculo =
      avaliacao.calculoQuantificacaoCusto;

    if (!calculo) {
      pendencias.push(
        "Cálculo do Método da Quantificação do Custo ainda não preenchido.",
      );
    } else {
      const areaConstruida =
        converterNumero(
          calculo.areaConstruida,
        );

      if (
        areaConstruida === null ||
        areaConstruida <= 0
      ) {
        pendencias.push(
          "Área construída da Quantificação do Custo não informada.",
        );
      }

      if (
        converterNumero(
          calculo.custoUnitario,
        ) === null
      ) {
        pendencias.push(
          "Custo unitário da Quantificação do Custo não informado.",
        );
      }

      if (
        converterNumero(
          calculo.custoReproducao,
        ) === null
      ) {
        pendencias.push(
          "Custo de reprodução ainda não calculado.",
        );
      }

      if (
        converterNumero(
          calculo.fatorDepreciacao,
        ) === null
      ) {
        pendencias.push(
          "Fator de depreciação não informado.",
        );
      }

      valorFinal =
        converterNumero(
          calculo.valorAdotado,
        ) ??
        converterNumero(
          calculo.valorCalculado,
        ) ??
        valorFinal;

      if (valorFinal === null) {
        pendencias.push(
          "Valor da Quantificação do Custo ainda não calculado.",
        );
      }
    }
  } else {
    if (!pesquisaPrincipal) {
      pendencias.push(
        "Pesquisa de mercado principal não definida.",
      );
    } else if (
      pesquisaPrincipal.amostras.length ===
      0
    ) {
      pendencias.push(
        "A pesquisa principal não possui amostras cadastradas.",
      );
    }

    let resultado = null;

    if (
      pesquisaPrincipal &&
      avaliacao.imovel
    ) {
      const areaAvalianda =
        obterAreaAvalianda(
          avaliacao.imovel,
        );

      resultado =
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

      valorFinal =
        valorFinal ??
        resultado?.valorFinal ??
        null;
    }

    if (resultado?.analise.motivoBloqueio) {
      pendencias.push(resultado.analise.motivoBloqueio);
    }

    if (!resultado) {
      pendencias.push(
        "Tratamento estatístico ainda não calculado.",
      );
    }
  }

  if (valorFinal === null) {
    pendencias.push(
      ehLocacao
        ? "Valor locativo mensal ainda não calculado."
        : "Valor de mercado ainda não calculado.",
    );
  }

  if (
    !avaliacao.responsavelTecnico?.trim()
  ) {
    pendencias.push(
      "Responsável técnico não informado.",
    );
  }

  if (
    !avaliacao.registroProfissional?.trim()
  ) {
    pendencias.push(
      "Registro profissional não informado.",
    );
  }

  const ehJudicial =
    avaliacao.naturezaTrabalho ===
    "JUDICIAL";

  if (ehJudicial) {
    const dadosJudiciais =
      avaliacao.dadosJudiciais;

    if (!dadosJudiciais) {
      pendencias.push(
        "Dados judiciais não preenchidos.",
      );
    } else {
      if (
        !dadosJudiciais.numeroProcesso?.trim()
      ) {
        pendencias.push(
          "Número do processo judicial não informado.",
        );
      }

      if (
        !dadosJudiciais.tribunal?.trim() ||
        !dadosJudiciais.comarca?.trim() ||
        !dadosJudiciais.vara?.trim()
      ) {
        pendencias.push(
          "Tribunal, comarca e vara devem ser informados no modo judicial.",
        );
      }

      if (
        !dadosJudiciais.objetoPericia?.trim()
      ) {
        pendencias.push(
          "Objeto da perícia judicial não informado.",
        );
      }

      const quesitosSemResposta =
        dadosJudiciais.quesitos.filter(
          (quesito) =>
            !quesito.naoAplicavel &&
            !quesito.resposta?.trim(),
        );

      if (
        quesitosSemResposta.length > 0
      ) {
        pendencias.push(
          `${quesitosSemResposta.length} quesito(s) judicial(is) ainda sem resposta.`,
        );
      }
    }
  }

  return Array.from(
    new Set(pendencias),
  );
}
