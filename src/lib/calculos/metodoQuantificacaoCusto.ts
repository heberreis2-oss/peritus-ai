export type EntradaMetodoQuantificacaoCusto = {
    areaConstruida: number;
    custoUnitario: number;
    fatorDepreciacao: number;
    valorAdotado?: number | null;
  };
  
  export type ResultadoMetodoQuantificacaoCusto = {
    calculado: boolean;
    motivoNaoCalculado: string | null;
  
    areaConstruida: number;
    custoUnitario: number;
    custoReproducao: number | null;
  
    fatorDepreciacao: number;
    valorCalculado: number | null;
    valorAdotado: number | null;
  
    memoriaCalculo: {
      formulaCustoReproducao: string;
      expressaoCustoReproducao: string | null;
  
      formulaValorDepreciado: string;
      expressaoValorDepreciado: string | null;
    };
  };
  
  function numeroValido(
    valor: number,
  ) {
    return Number.isFinite(valor);
  }
  
  function arredondarDuasCasas(
    valor: number,
  ) {
    return (
      Math.round(
        (valor + Number.EPSILON) * 100,
      ) / 100
    );
  }
  
  export function calcularMetodoQuantificacaoCusto({
    areaConstruida,
    custoUnitario,
    fatorDepreciacao,
    valorAdotado,
  }: EntradaMetodoQuantificacaoCusto): ResultadoMetodoQuantificacaoCusto {
    const resultadoBase: ResultadoMetodoQuantificacaoCusto = {
      calculado: false,
      motivoNaoCalculado: null,
  
      areaConstruida,
      custoUnitario,
      custoReproducao: null,
  
      fatorDepreciacao,
      valorCalculado: null,
      valorAdotado: null,
  
      memoriaCalculo: {
        formulaCustoReproducao:
          "Custo de reprodução = Área construída × Custo unitário",
  
        expressaoCustoReproducao:
          null,
  
        formulaValorDepreciado:
          "Valor das benfeitorias = Custo de reprodução × Fator de depreciação",
  
        expressaoValorDepreciado:
          null,
      },
    };
  
    if (
      !numeroValido(areaConstruida) ||
      areaConstruida <= 0
    ) {
      return {
        ...resultadoBase,
        motivoNaoCalculado:
          "A área construída deve ser maior que zero.",
      };
    }
  
    if (
      !numeroValido(custoUnitario) ||
      custoUnitario <= 0
    ) {
      return {
        ...resultadoBase,
        motivoNaoCalculado:
          "O custo unitário deve ser maior que zero.",
      };
    }
  
    if (
      !numeroValido(fatorDepreciacao) ||
      fatorDepreciacao < 0 ||
      fatorDepreciacao > 1
    ) {
      return {
        ...resultadoBase,
        motivoNaoCalculado:
          "O fator de depreciação deve estar entre 0 e 1.",
      };
    }
  
    const custoReproducao =
      arredondarDuasCasas(
        areaConstruida *
          custoUnitario,
      );
  
    const valorCalculado =
      arredondarDuasCasas(
        custoReproducao *
          fatorDepreciacao,
      );
  
    const valorFinal =
      valorAdotado !== null &&
      valorAdotado !== undefined &&
      numeroValido(valorAdotado) &&
      valorAdotado > 0
        ? arredondarDuasCasas(
            valorAdotado,
          )
        : valorCalculado;
  
    return {
      calculado: true,
      motivoNaoCalculado: null,
  
      areaConstruida:
        arredondarDuasCasas(
          areaConstruida,
        ),
  
      custoUnitario:
        arredondarDuasCasas(
          custoUnitario,
        ),
  
      custoReproducao,
  
      fatorDepreciacao,
  
      valorCalculado,
      valorAdotado:
        valorFinal,
  
      memoriaCalculo: {
        formulaCustoReproducao:
          "Custo de reprodução = Área construída × Custo unitário",
  
        expressaoCustoReproducao:
          `${areaConstruida.toFixed(
            2,
          )} m² × R$ ${custoUnitario.toFixed(
            2,
          )}/m² = R$ ${custoReproducao.toFixed(
            2,
          )}`,
  
        formulaValorDepreciado:
          "Valor das benfeitorias = Custo de reprodução × Fator de depreciação",
  
        expressaoValorDepreciado:
          `R$ ${custoReproducao.toFixed(
            2,
          )} × ${fatorDepreciacao.toFixed(
            4,
          )} = R$ ${valorCalculado.toFixed(
            2,
          )}`,
      },
    };
  }