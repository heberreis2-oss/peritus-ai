import {
  analisarPesquisaMercado,
  type AmostraPesquisaMercado,
} from "@/lib/calculos/analiseMercado";

import {
  determinarValorImovel,
  type ResultadoDeterminacaoValor,
} from "@/lib/calculos/determinacaoValor";

export type EntradaConclusaoAvaliacao = {
  areaAvalianda: number;
  amostras: AmostraPesquisaMercado[];

  /*
   * Valor opcional escolhido conscientemente pelo
   * avaliador para fins de arredondamento.
   *
   * Quando não informado, o valor matemático
   * permanece como valor adotado.
   */
  valorPretendido?: number | null;
};

export type ResultadoConclusaoAvaliacao = {
  valorUnitarioAdotado: number | null;

  areaAvalianda: number;

  valorCalculado: number | null;
  valorArredondado: number | null;
  valorFinal: number | null;

  valorPretendido: number | null;

  arredondamentoSolicitado: boolean;
  arredondamentoValido: boolean;

  diferencaArredondamentoValor: number | null;
  diferencaArredondamentoPercentual: number | null;

  limiteArredondamentoPercentual: number;

  motivoArredondamentoInvalido: string | null;

  limiteInferior: number | null;
  limiteSuperior: number | null;

  quantidadeAmostras: number;
  quantidadeAceitas: number;
  quantidadeExcluidas: number;
  quantidadeIgnoradas: number;

  coeficienteVariacao: number | null;

  houveSaneamento: boolean;

  analise: ReturnType<
    typeof analisarPesquisaMercado
  >;

  determinacao: ResultadoDeterminacaoValor;

  conclusaoTextual: string;
};

function formatarMoeda(
  valor: number,
) {
  return valor.toLocaleString(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );
}

function formatarNumero(
  valor: number,
) {
  return valor.toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );
}

function gerarConclusao(
  resultado: ResultadoDeterminacaoValor,
  quantidadeAceitas: number,
  quantidadeExcluidas: number,
  houveSaneamento: boolean,
) {
  if (!resultado.calculado) {
    return (
      resultado.motivoNaoCalculado ??
      ""
    );
  }

  const partes: string[] = [];

  partes.push(
    `Foram consideradas ${quantidadeAceitas} amostras válidas após o tratamento matemático da pesquisa.`,
  );

  if (houveSaneamento) {
    partes.push(
      `${quantidadeExcluidas} amostra(s) foram excluídas por apresentarem valor unitário fora do intervalo de tolerância de ±20% em relação à média aritmética inicial.`,
    );
  } else {
    partes.push(
      "Todas as amostras válidas permaneceram dentro do intervalo de tolerância de ±20% em relação à média aritmética inicial.",
    );
  }

  if (
    resultado.valorUnitarioAdotado !==
    null
  ) {
    partes.push(
      `O valor unitário adotado, correspondente à média final das amostras aceitas, foi de ${formatarMoeda(
        resultado.valorUnitarioAdotado,
      )}/m².`,
    );
  }

  if (
    resultado.valorCalculado !== null
  ) {
    partes.push(
      `Aplicando-se este valor à área avalianda de ${formatarNumero(
        resultado.areaAvalianda,
      )} m², obtém-se o valor matematicamente calculado de ${formatarMoeda(
        resultado.valorCalculado,
      )}.`,
    );
  }

  if (
    resultado.arredondamentoSolicitado
  ) {
    if (
      resultado.arredondamentoValido &&
      resultado.valorAdotado !== null &&
      resultado.diferencaArredondamentoPercentual !==
        null
    ) {
      const sinal =
        resultado
          .diferencaArredondamentoPercentual >
        0
          ? "+"
          : "";

      partes.push(
        `Por decisão do avaliador, foi adotado o valor arredondado de ${formatarMoeda(
          resultado.valorAdotado,
        )}, correspondente a uma diferença de ${sinal}${resultado.diferencaArredondamentoPercentual.toLocaleString(
          "pt-BR",
          {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          },
        )}% em relação ao valor matematicamente calculado, dentro do limite de ±${resultado.limiteArredondamentoPercentual.toLocaleString(
          "pt-BR",
          {
            minimumFractionDigits: 0,
            maximumFractionDigits: 2,
          },
        )}%.`,
      );
    } else {
      partes.push(
        "O valor pretendido para arredondamento não foi adotado por ultrapassar os critérios de validação do sistema; permaneceu como valor de mercado o resultado matematicamente calculado.",
      );
    }
  }

  return partes.join(" ");
}

export function concluirAvaliacao({
  areaAvalianda,
  amostras,
  valorPretendido = null,
}: EntradaConclusaoAvaliacao): ResultadoConclusaoAvaliacao {
  const analise =
    analisarPesquisaMercado(
      amostras,
    );

  const determinacaoCalculada =
    determinarValorImovel({
      areaAvalianda,

      valorUnitarioAdotado:
        analise.valorUnitarioAdotado,

      valorPretendido,
    });

  const determinacao = analise.motivoBloqueio
    ? { ...determinacaoCalculada, motivoNaoCalculado: analise.motivoBloqueio }
    : determinacaoCalculada;

  return {
    valorUnitarioAdotado:
      analise.valorUnitarioAdotado,

    areaAvalianda,

    valorCalculado:
      determinacao.valorCalculado,

    valorArredondado:
      determinacao.valorArredondado,

    valorFinal:
      determinacao.valorAdotado,

    valorPretendido:
      determinacao.valorPretendido,

    arredondamentoSolicitado:
      determinacao.arredondamentoSolicitado,

    arredondamentoValido:
      determinacao.arredondamentoValido,

    diferencaArredondamentoValor:
      determinacao
        .diferencaArredondamentoValor,

    diferencaArredondamentoPercentual:
      determinacao
        .diferencaArredondamentoPercentual,

    limiteArredondamentoPercentual:
      determinacao
        .limiteArredondamentoPercentual,

    motivoArredondamentoInvalido:
      determinacao
        .motivoArredondamentoInvalido,

    limiteInferior:
      determinacao.limiteInferior,

    limiteSuperior:
      determinacao.limiteSuperior,

    quantidadeAmostras:
      analise.quantidadeInicial,

    quantidadeAceitas:
      analise.quantidadeFinal,

    quantidadeExcluidas:
      analise.quantidadeExcluida,

    quantidadeIgnoradas:
      analise.quantidadeIgnorada,

    coeficienteVariacao:
      analise.estatisticasSaneadas
        .coeficienteVariacao,

    houveSaneamento:
      analise.houveSaneamento,

    analise,

    determinacao,

    conclusaoTextual: gerarConclusao(
      determinacao,
      analise.quantidadeFinal,
      analise.quantidadeExcluida,
      analise.houveSaneamento,
    ),
  };
}
