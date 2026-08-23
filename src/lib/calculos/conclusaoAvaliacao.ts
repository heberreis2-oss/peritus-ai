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
};

export type ResultadoConclusaoAvaliacao = {
  valorUnitarioAdotado: number | null;

  areaAvalianda: number;

  valorCalculado: number | null;
  valorArredondado: number | null;
  valorFinal: number | null;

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

function gerarConclusao(
  resultado: ResultadoDeterminacaoValor,
  quantidadeAceitas: number,
  quantidadeExcluidas: number,
  houveSaneamento: boolean,
) {
  if (!resultado.calculado) {
    return resultado.motivoNaoCalculado ?? "";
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

  partes.push(
    `O valor unitário adotado, correspondente à média final das amostras aceitas, foi de R$ ${resultado.valorUnitarioAdotado?.toLocaleString(
      "pt-BR",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      },
    )}/m².`,
  );

  partes.push(
    `Aplicando-se este valor à área avalianda de ${resultado.areaAvalianda.toLocaleString(
      "pt-BR",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      },
    )} m², obtém-se o valor matematicamente calculado de R$ ${resultado.valorAdotado?.toLocaleString(
      "pt-BR",
      {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      },
    )}.`,
  );

  return partes.join(" ");
}

export function concluirAvaliacao({
  areaAvalianda,
  amostras,
}: EntradaConclusaoAvaliacao): ResultadoConclusaoAvaliacao {
  const analise =
    analisarPesquisaMercado(amostras);

  const determinacao =
    determinarValorImovel({
      areaAvalianda,
      valorUnitarioAdotado:
        analise.valorUnitarioAdotado,
    });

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