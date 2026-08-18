export type EntradaDeterminacaoValor = {
  areaAvalianda: number;
  valorUnitarioAdotado: number | null;

  percentualInferior?: number;
  percentualSuperior?: number;

  casasDecimais?: number;
};

export type ResultadoDeterminacaoValor = {
  calculado: boolean;
  motivoNaoCalculado: string | null;

  areaAvalianda: number;
  valorUnitarioAdotado: number | null;

  valorCalculado: number | null;
  valorArredondado: number | null;
  valorAdotado: number | null;

  percentualInferior: number;
  percentualSuperior: number;

  limiteInferior: number | null;
  limiteSuperior: number | null;

  memoriaCalculo: {
    formula: string;
    expressao: string | null;
  };
};

function arredondar(
  valor: number,
  casasDecimais: number,
) {
  const fator = 10 ** casasDecimais;

  return (
    Math.round(
      (valor + Number.EPSILON) * fator,
    ) / fator
  );
}

function valorNumericoValido(
  valor: number | null | undefined,
) {
  return (
    typeof valor === "number" &&
    Number.isFinite(valor)
  );
}

function percentualValido(valor: number) {
  return (
    Number.isFinite(valor) &&
    valor >= 0 &&
    valor <= 100
  );
}

/**
 * Arredonda o valor final de maneira comercial.
 *
 * Exemplos:
 *  R$ 348.245,78 → R$ 348.000,00
 *  R$ 1.263.840,00 → R$ 1.264.000,00
 */
export function arredondarValorAvaliacao(
  valor: number,
) {
  if (!Number.isFinite(valor)) {
    return 0;
  }

  const valorAbsoluto = Math.abs(valor);

  let unidadeArredondamento = 1;

  if (valorAbsoluto >= 1_000_000) {
    unidadeArredondamento = 1_000;
  } else if (valorAbsoluto >= 100_000) {
    unidadeArredondamento = 1_000;
  } else if (valorAbsoluto >= 10_000) {
    unidadeArredondamento = 100;
  } else if (valorAbsoluto >= 1_000) {
    unidadeArredondamento = 10;
  }

  return (
    Math.round(
      valor / unidadeArredondamento,
    ) * unidadeArredondamento
  );
}

export function determinarValorImovel({
  areaAvalianda,
  valorUnitarioAdotado,
  percentualInferior = 10,
  percentualSuperior = 10,
  casasDecimais = 2,
}: EntradaDeterminacaoValor): ResultadoDeterminacaoValor {
  const resultadoBase = {
    areaAvalianda,
    valorUnitarioAdotado,
    percentualInferior,
    percentualSuperior,

    memoriaCalculo: {
      formula:
        "Valor do imóvel = Área avalianda × Valor unitário adotado",
      expressao: null,
    },
  };

  if (
    !valorNumericoValido(areaAvalianda) ||
    areaAvalianda <= 0
  ) {
    return {
      ...resultadoBase,

      calculado: false,
      motivoNaoCalculado:
        "A área avalianda deve ser maior que zero.",

      valorCalculado: null,
      valorArredondado: null,
      valorAdotado: null,

      limiteInferior: null,
      limiteSuperior: null,
    };
  }

  if (
    !valorNumericoValido(
      valorUnitarioAdotado,
    ) ||
    valorUnitarioAdotado === null ||
    valorUnitarioAdotado <= 0
  ) {
    return {
      ...resultadoBase,

      calculado: false,
      motivoNaoCalculado:
        "O valor unitário adotado deve ser maior que zero.",

      valorCalculado: null,
      valorArredondado: null,
      valorAdotado: null,

      limiteInferior: null,
      limiteSuperior: null,
    };
  }

  if (
    !percentualValido(percentualInferior) ||
    !percentualValido(percentualSuperior)
  ) {
    return {
      ...resultadoBase,

      calculado: false,
      motivoNaoCalculado:
        "Os percentuais dos limites devem estar entre 0% e 100%.",

      valorCalculado: null,
      valorArredondado: null,
      valorAdotado: null,

      limiteInferior: null,
      limiteSuperior: null,
    };
  }

  const valorCalculado = arredondar(
    areaAvalianda * valorUnitarioAdotado,
    casasDecimais,
  );

  const valorArredondado =
    arredondarValorAvaliacao(
      valorCalculado,
    );

  const limiteInferior = arredondar(
    valorCalculado *
      (1 - percentualInferior / 100),
    casasDecimais,
  );

  const limiteSuperior = arredondar(
    valorCalculado *
      (1 + percentualSuperior / 100),
    casasDecimais,
  );

  return {
    ...resultadoBase,

    calculado: true,
    motivoNaoCalculado: null,

    valorCalculado,
    valorArredondado,

    // O valor exato calculado é o valor adotado por padrão.
    // O arredondamento permanece apenas como referência informativa
    // e não altera silenciosamente a conclusão da avaliação.
    valorAdotado: valorCalculado,

    limiteInferior,
    limiteSuperior,

    memoriaCalculo: {
      formula:
        "Valor do imóvel = Área avalianda × Valor unitário adotado",

      expressao:
        `${areaAvalianda.toLocaleString("pt-BR", {
          minimumFractionDigits:
            casasDecimais,
          maximumFractionDigits:
            casasDecimais,
        })} m² × ${valorUnitarioAdotado.toLocaleString(
          "pt-BR",
          {
            style: "currency",
            currency: "BRL",
            minimumFractionDigits:
              casasDecimais,
            maximumFractionDigits:
              casasDecimais,
          },
        )}/m² = ${valorCalculado.toLocaleString(
          "pt-BR",
          {
            style: "currency",
            currency: "BRL",
            minimumFractionDigits:
              casasDecimais,
            maximumFractionDigits:
              casasDecimais,
          },
        )}`,
    },
  };
}