export type EntradaDeterminacaoValor = {
  areaAvalianda: number;
  valorUnitarioAdotado: number | null;

  /*
   * Faixa indicativa complementar.
   *
   * Não existe percentual automático.
   * Quando nenhum percentual é informado,
   * os limites permanecem nulos.
   */
  percentualInferior?: number | null;
  percentualSuperior?: number | null;

  /*
   * Arredondamento opcional.
   *
   * O valor matemático é sempre o padrão.
   * O avaliador pode informar conscientemente
   * um valor de mercado pretendido.
   */
  valorPretendido?: number | null;

  /*
   * Limite máximo admitido para que uma
   * alteração seja tratada como arredondamento.
   *
   * Padrão: ±1%.
   */
  limiteArredondamentoPercentual?: number;

  casasDecimais?: number;
};

export type ResultadoDeterminacaoValor = {
  calculado: boolean;
  motivoNaoCalculado: string | null;

  areaAvalianda: number;
  valorUnitarioAdotado: number | null;

  /*
   * Resultado matemático puro:
   * área × valor unitário.
   */
  valorCalculado: number | null;

  /*
   * Referência automática de arredondamento.
   * Não é adotada silenciosamente.
   */
  valorArredondado: number | null;

  /*
   * Valor efetivamente adotado.
   *
   * Sem solicitação de arredondamento:
   * = valorCalculado.
   *
   * Com arredondamento válido:
   * = valorPretendido.
   *
   * Com arredondamento inválido:
   * continua = valorCalculado.
   */
  valorAdotado: number | null;

  valorPretendido: number | null;

  arredondamentoSolicitado: boolean;
  arredondamentoValido: boolean;

  diferencaArredondamentoValor: number | null;
  diferencaArredondamentoPercentual: number | null;

  limiteArredondamentoPercentual: number;

  motivoArredondamentoInvalido: string | null;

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
 * Referência de arredondamento comercial.
 *
 * IMPORTANTE:
 * Esta função não altera automaticamente
 * o valor de mercado adotado.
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

  if (valorAbsoluto >= 100_000) {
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

function calcularDiferencaArredondamento(
  valorCalculado: number,
  valorPretendido: number,
  casasDecimais: number,
) {
  const diferencaValor =
    arredondar(
      valorPretendido -
        valorCalculado,
      casasDecimais,
    );

  const diferencaPercentual =
    valorCalculado === 0
      ? 0
      : arredondar(
          (
            diferencaValor /
            valorCalculado
          ) * 100,
          4,
        );

  return {
    diferencaValor,
    diferencaPercentual,
  };
}

export function determinarValorImovel({
  areaAvalianda,
  valorUnitarioAdotado,

  percentualInferior = null,
  percentualSuperior = null,

  valorPretendido = null,

  limiteArredondamentoPercentual = 1,

  casasDecimais = 2,
}: EntradaDeterminacaoValor): ResultadoDeterminacaoValor {
  const resultadoBase = {
    areaAvalianda,
    valorUnitarioAdotado,

    valorPretendido,

    percentualInferior,
    percentualSuperior,

    limiteArredondamentoPercentual,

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

      arredondamentoSolicitado: false,
      arredondamentoValido: false,

      diferencaArredondamentoValor: null,
      diferencaArredondamentoPercentual: null,

      motivoArredondamentoInvalido: null,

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

      arredondamentoSolicitado: false,
      arredondamentoValido: false,

      diferencaArredondamentoValor: null,
      diferencaArredondamentoPercentual: null,

      motivoArredondamentoInvalido: null,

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

      arredondamentoSolicitado: false,
      arredondamentoValido: false,

      diferencaArredondamentoValor: null,
      diferencaArredondamentoPercentual: null,

      motivoArredondamentoInvalido: null,

      limiteInferior: null,
      limiteSuperior: null,
    };
  }

  if (
    !Number.isFinite(
      limiteArredondamentoPercentual,
    ) ||
    limiteArredondamentoPercentual < 0 ||
    limiteArredondamentoPercentual > 100
  ) {
    return {
      ...resultadoBase,

      calculado: false,

      motivoNaoCalculado:
        "O limite percentual de arredondamento é inválido.",

      valorCalculado: null,
      valorArredondado: null,
      valorAdotado: null,

      arredondamentoSolicitado: false,
      arredondamentoValido: false,

      diferencaArredondamentoValor: null,
      diferencaArredondamentoPercentual: null,

      motivoArredondamentoInvalido: null,

      limiteInferior: null,
      limiteSuperior: null,
    };
  }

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

      arredondamentoSolicitado: false,
      arredondamentoValido: false,

      diferencaArredondamentoValor: null,
      diferencaArredondamentoPercentual: null,

      motivoArredondamentoInvalido: null,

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

  const arredondamentoSolicitado =
    valorPretendido !== null;

  let arredondamentoValido = true;

  let diferencaArredondamentoValor:
    number | null = null;

  let diferencaArredondamentoPercentual:
    number | null = null;

  let motivoArredondamentoInvalido:
    string | null = null;

  /*
   * Valor exato é sempre o padrão.
   */
  let valorAdotado =
    valorCalculado;

  if (arredondamentoSolicitado) {
    if (
      !valorNumericoValido(
        valorPretendido,
      ) ||
      valorPretendido === null ||
      valorPretendido <= 0
    ) {
      arredondamentoValido = false;

      motivoArredondamentoInvalido =
        "O valor pretendido para arredondamento deve ser maior que zero.";
    } else {
      const diferenca =
        calcularDiferencaArredondamento(
          valorCalculado,
          valorPretendido,
          casasDecimais,
        );

      diferencaArredondamentoValor =
        diferenca.diferencaValor;

      diferencaArredondamentoPercentual =
        diferenca.diferencaPercentual;

      const percentualAbsoluto =
        Math.abs(
          diferenca.diferencaPercentual,
        );

      if (
        percentualAbsoluto >
        limiteArredondamentoPercentual
      ) {
        arredondamentoValido = false;

        motivoArredondamentoInvalido =
          `O valor pretendido ultrapassa o limite de ±${limiteArredondamentoPercentual}% admitido para arredondamento.`;
      } else {
        /*
         * Só adotamos o valor pretendido
         * depois de confirmar que está
         * dentro da trava percentual.
         */
        valorAdotado =
          arredondar(
            valorPretendido,
            casasDecimais,
          );
      }
    }
  }

  let limiteInferior:
    number | null = null;

  let limiteSuperior:
    number | null = null;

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

    arredondamentoSolicitado,
    arredondamentoValido,

    diferencaArredondamentoValor,
    diferencaArredondamentoPercentual,

    motivoArredondamentoInvalido,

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