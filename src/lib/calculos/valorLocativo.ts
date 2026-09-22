export type EntradaValorLocativo = {
    areaAdotada: number;
    valorUnitarioReferencia: number;
    valorAdotado?: number | null;
  };
  
  export type ResultadoValorLocativo = {
    calculado: boolean;
    motivoNaoCalculado: string | null;
  
    areaAdotada: number;
    valorUnitarioReferencia: number;
  
    valorLocativoCalculado: number | null;
    valorAdotado: number | null;
  
    memoriaCalculo: {
      formula: string;
      expressao: string | null;
    };
  };
  
  function numeroValido(
    valor: number,
  ): boolean {
    return Number.isFinite(valor);
  }
  
  function arredondarDuasCasas(
    valor: number,
  ): number {
    return (
      Math.round(
        (valor + Number.EPSILON) * 100,
      ) / 100
    );
  }
  
  export function calcularValorLocativo({
    areaAdotada,
    valorUnitarioReferencia,
    valorAdotado,
  }: EntradaValorLocativo): ResultadoValorLocativo {
    const resultadoBase: ResultadoValorLocativo =
      {
        calculado: false,
        motivoNaoCalculado: null,
  
        areaAdotada,
        valorUnitarioReferencia,
  
        valorLocativoCalculado: null,
        valorAdotado: null,
  
        memoriaCalculo: {
          formula:
            "Valor locativo mensal = Área adotada × Valor unitário locativo de referência",
  
          expressao: null,
        },
      };
  
    if (
      !numeroValido(areaAdotada) ||
      areaAdotada <= 0
    ) {
      return {
        ...resultadoBase,
  
        motivoNaoCalculado:
          "A área adotada deve ser maior que zero.",
      };
    }
  
    if (
      !numeroValido(
        valorUnitarioReferencia,
      ) ||
      valorUnitarioReferencia <= 0
    ) {
      return {
        ...resultadoBase,
  
        motivoNaoCalculado:
          "O valor unitário locativo de referência deve ser maior que zero.",
      };
    }
  
    const valorLocativoCalculado =
      arredondarDuasCasas(
        areaAdotada *
          valorUnitarioReferencia,
      );
  
    const valorFinal =
      valorAdotado !== null &&
      valorAdotado !== undefined &&
      numeroValido(valorAdotado) &&
      valorAdotado > 0
        ? arredondarDuasCasas(
            valorAdotado,
          )
        : valorLocativoCalculado;
  
    return {
      calculado: true,
      motivoNaoCalculado: null,
  
      areaAdotada:
        arredondarDuasCasas(
          areaAdotada,
        ),
  
      valorUnitarioReferencia:
        arredondarDuasCasas(
          valorUnitarioReferencia,
        ),
  
      valorLocativoCalculado,
  
      valorAdotado:
        valorFinal,
  
      memoriaCalculo: {
        formula:
          "Valor locativo mensal = Área adotada × Valor unitário locativo de referência",
  
        expressao:
          `${areaAdotada.toFixed(
            2,
          )} m² × R$ ${valorUnitarioReferencia.toFixed(
            2,
          )}/m² = R$ ${valorLocativoCalculado.toFixed(
            2,
          )}`,
      },
    };
  }