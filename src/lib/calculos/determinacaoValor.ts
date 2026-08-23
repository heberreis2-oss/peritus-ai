export type EntradaDeterminacaoValor = {
  areaAvalianda: number;
  valorUnitarioAdotado: number | null;

  /*
   * Faixa indicativa complementar.
   *
   * Não existe percentual automático.
   * Quando nenhum percentual é informado,
   * o valor do imóvel é calculado normalmente,
   * mas os limites indicativos permanecem nulos.
   *
   * A definição da faixa deve ser consciente
   * e tecnicamente justificada pelo avaliador.
   */
  percentualInferior?: number | null;
  percentualSuperior?: number | null;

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

  percentualInferior: number | null;
  percentualSuperior: number | null;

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

function percentualValido(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return true;
  }

  return (
    Number.isFinite(valor) &&
    valor >= 0 &&
    valor <= 100
  );
}

/**
 * Arredondamento comercial apenas informativo.
 *
 * Ele NÃO altera automaticamente o valor
 * de mercado adotado.
 */
export function arredondarValorAvaliacao(
  valor: number,
) {
  if (!Number.isFinite(valor)) {
    return 0;
  }

  const valorAbsoluto =
    Math.abs(valor);

  let unidadeArredondamento = 1;

  if (valorAbsoluto >= 1_000_000) {
    unidadeArredondamento = 1_000;
  } else if (
    valorAbsoluto >= 100_000
  ) {
    unidadeArredondamento = 1_000;
  } else if (
    valorAbsoluto >= 10_000
  ) {
    unidadeArredondamento = 100;
  } else if (
    valorAbsoluto >= 1_000
  ) {
    unidadeArredondamento = 10;
  }

  return (
    Math.round(
      valor /
        unidadeArredondamento,
    ) *
    unidadeArredondamento
  );
}

export function determinarValorImovel({
  areaAvalianda,
  valorUnitarioAdotado,
  percentualInferior = null,
  percentualSuperior = null,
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
    !valorNumericoValido(
      areaAvalianda,
    ) ||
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
    !percentualValido(
      percentualInferior,
    ) ||
    !percentualValido(
      percentualSuperior,
    )
  ) {
    return {
      ...resultadoBase,

      calculado: false,

      motivoNaoCalculado:
        "Os percentuais da faixa indicativa devem estar entre 0% e 100%.",

      valorCalculado: null,
      valorArredondado: null,
      valorAdotado: null,

      limiteInferior: null,
      limiteSuperior: null,
    };
  }

  /*
   * Não permitimos apenas um dos lados da faixa.
   *
   * A faixa final deve ser simétrica e consciente.
   */
  const somenteUmPercentualInformado =
    (percentualInferior === null) !==
    (percentualSuperior === null);

  if (somenteUmPercentualInformado) {
    return {
      ...resultadoBase,

      calculado: false,

      motivoNaoCalculado:
        "Para utilizar a faixa indicativa, informe os percentuais inferior e superior.",

      valorCalculado: null,
      valorArredondado: null,
      valorAdotado: null,

      limiteInferior: null,
      limiteSuperior: null,
    };
  }

  const valorCalculado =
    arredondar(
      areaAvalianda *
        valorUnitarioAdotado,
      casasDecimais,
    );

  const valorArredondado =
    arredondarValorAvaliacao(
      valorCalculado,
    );

  /*
   * O valor matematicamente calculado permanece
   * como valor adotado por padrão.
   *
   * O sistema não arredonda nem altera a
   * conclusão silenciosamente.
   */
  const valorAdotado =
    valorCalculado;

  let limiteInferior:
    number | null = null;

  let limiteSuperior:
    number | null = null;

  /*
   * A faixa indicativa só é calculada quando
   * o avaliador fornecer explicitamente
   * os percentuais.
   */
  if (
    percentualInferior !== null &&
    percentualSuperior !== null
  ) {
    limiteInferior =
      arredondar(
        valorAdotado *
          (
            1 -
            percentualInferior /
              100
          ),
        casasDecimais,
      );

    limiteSuperior =
      arredondar(
        valorAdotado *
          (
            1 +
            percentualSuperior /
              100
          ),
        casasDecimais,
      );
  }

  return {
    ...resultadoBase,

    calculado: true,
    motivoNaoCalculado: null,

    valorCalculado,
    valorArredondado,
    valorAdotado,

    limiteInferior,
    limiteSuperior,

    memoriaCalculo: {
      formula:
        "Valor do imóvel = Área avalianda × Valor unitário adotado",

      expressao:
        `${areaAvalianda.toLocaleString(
          "pt-BR",
          {
            minimumFractionDigits:
              casasDecimais,

            maximumFractionDigits:
              casasDecimais,
          },
        )} m² × ${valorUnitarioAdotado.toLocaleString(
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