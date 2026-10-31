import {
  analisarPesquisaMercado,
} from "./analiseMercado";

import type {
  AlertaComparativo,
  AmostraComparativoEntrada,
  AmostraComparativoValida,
  ResultadoComparativo,
} from "./tipos";

export function executarEngineComparativo(
  amostras: AmostraComparativoEntrada[],
): ResultadoComparativo {
  const alertas: AlertaComparativo[] = [];

  const analise =
    analisarPesquisaMercado(
      amostras.map((amostra) => ({
        id: amostra.id,

        valorHomogeneizado:
          amostra.valorHomogeneizado,
      })),
    );

  if (amostras.length === 0) {
    alertas.push({
      codigo: "SEM_AMOSTRAS",
      severidade: "critico",
      mensagem:
        "Não existem amostras para realização do tratamento comparativo.",
    });
  }

  if (analise.motivoBloqueio) {
    alertas.push({ codigo: "NOVA_COLETA_NECESSARIA", severidade: "critico", mensagem: analise.motivoBloqueio });
  }

  if (
    analise.quantidadeIgnorada > 0
  ) {
    alertas.push({
      codigo:
        "AMOSTRAS_SEM_VALOR_HOMOGENEIZADO",
      severidade: "atencao",
      mensagem:
        `${analise.quantidadeIgnorada} amostra(s) foram desconsideradas do cálculo por não possuírem valor homogeneizado válido.`,
    });
  }

  if (
    analise.quantidadeValida > 0 &&
    analise.quantidadeValida < 3
  ) {
    alertas.push({
      codigo:
        "QUANTIDADE_REDUZIDA_AMOSTRAS",
      severidade: "atencao",
      mensagem:
        "A quantidade de amostras válidas é reduzida. O resultado estatístico deve ser analisado com cautela.",
    });
  }

  if (
    analise.houveSaneamento
  ) {
    alertas.push({
      codigo:
        "SANEAMENTO_APLICADO",
      severidade: "informativo",
      mensagem:
        `${analise.quantidadeExcluida} amostra(s) foram excluídas por estarem fora do intervalo de tolerância de ±20% em relação à média aritmética inicial.`,
    });
  }

  const amostrasValidas:
    AmostraComparativoValida[] =
      analise.amostrasAceitas.map(
        (amostra) => ({
          id: amostra.id,

          valorHomogeneizado:
            amostra.valor,
        }),
      );

  return {
    amostrasRecebidas:
      analise.quantidadeCadastrada,

    amostrasValidas,

    amostrasIgnoradas:
      analise.amostrasIgnoradas.map(
        (amostra) => amostra.id,
      ),

    estatistica: {
      quantidade:
        analise.estatisticasSaneadas
          .quantidade,

      menorValor:
        analise.estatisticasSaneadas
          .menorValor,

      maiorValor:
        analise.estatisticasSaneadas
          .maiorValor,

      media:
        analise.estatisticasSaneadas
          .media,

      mediana:
        analise.estatisticasSaneadas
          .mediana,

      desvioPadrao:
        analise.estatisticasSaneadas
          .desvioPadraoAmostral,

      coeficienteVariacao:
        analise.estatisticasSaneadas
          .coeficienteVariacao,
    },

    valorUnitarioCalculado:
      analise.valorUnitarioAdotado,

    alertas,
  };
}
