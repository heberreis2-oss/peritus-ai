export type EntradaMetodoEvolutivo = {
    valorTerreno: number;
    areaConstruida: number;
    custoUnitario: number;
    fatorDepreciacao: number;
    fatorComercializacao: number;
    valorAdotado?: number | null;
  };
  
  export type ResultadoMetodoEvolutivo = {
    calculado: boolean;
    motivoNaoCalculado: string | null;
  
    valorTerreno: number;
    areaConstruida: number;
    custoUnitario: number;
  
    custoReproducao: number | null;
    fatorDepreciacao: number;
    valorBenfeitorias: number | null;
  
    fatorComercializacao: number;
    valorCalculado: number | null;
    valorAdotado: number | null;
  
    memoriaCalculo: {
      formulaBenfeitorias: string;
      expressaoBenfeitorias: string | null;
  
      formulaValorImovel: string;
      expressaoValorImovel: string | null;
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
    return Math.round(
      (valor + Number.EPSILON) * 100,
    ) / 100;
  }
  
  export function calcularMetodoEvolutivo({
    valorTerreno,
    areaConstruida,
    custoUnitario,
    fatorDepreciacao,
    fatorComercializacao,
    valorAdotado,
  }: EntradaMetodoEvolutivo): ResultadoMetodoEvolutivo {
    const resultadoBase: ResultadoMetodoEvolutivo = {
      calculado: false,
      motivoNaoCalculado: null,
  
      valorTerreno,
      areaConstruida,
      custoUnitario,
  
      custoReproducao: null,
      fatorDepreciacao,
      valorBenfeitorias: null,
  
      fatorComercializacao,
      valorCalculado: null,
      valorAdotado: null,
  
      memoriaCalculo: {
        formulaBenfeitorias:
          "Valor das benfeitorias = Área construída × Custo unitário × Fator de depreciação",
  
        expressaoBenfeitorias: null,
  
        formulaValorImovel:
          "Valor do imóvel = (Valor do terreno + Valor das benfeitorias) × Fator de comercialização",
  
        expressaoValorImovel: null,
      },
    };
  
    if (
      !numeroValido(valorTerreno) ||
      valorTerreno < 0
    ) {
      return {
        ...resultadoBase,
        motivoNaoCalculado:
          "O valor do terreno deve ser um número válido e não negativo.",
      };
    }
  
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
  
    if (
      !numeroValido(fatorComercializacao) ||
      fatorComercializacao <= 0
    ) {
      return {
        ...resultadoBase,
        motivoNaoCalculado:
          "O fator de comercialização deve ser maior que zero.",
      };
    }
  
    const custoReproducao =
      arredondarDuasCasas(
        areaConstruida *
          custoUnitario,
      );
  
    const valorBenfeitorias =
      arredondarDuasCasas(
        custoReproducao *
          fatorDepreciacao,
      );
  
    const valorCalculado =
      arredondarDuasCasas(
        (
          valorTerreno +
          valorBenfeitorias
        ) *
          fatorComercializacao,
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
  
      valorTerreno:
        arredondarDuasCasas(
          valorTerreno,
        ),
  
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
      valorBenfeitorias,
  
      fatorComercializacao,
      valorCalculado,
      valorAdotado:
        valorFinal,
  
      memoriaCalculo: {
        formulaBenfeitorias:
          "Valor das benfeitorias = Área construída × Custo unitário × Fator de depreciação",
  
        expressaoBenfeitorias:
          `${areaConstruida.toFixed(
            2,
          )} m² × R$ ${custoUnitario.toFixed(
            2,
          )}/m² × ${fatorDepreciacao.toFixed(
            4,
          )} = R$ ${valorBenfeitorias.toFixed(
            2,
          )}`,
  
        formulaValorImovel:
          "Valor do imóvel = (Valor do terreno + Valor das benfeitorias) × Fator de comercialização",
  
        expressaoValorImovel:
          `(R$ ${valorTerreno.toFixed(
            2,
          )} + R$ ${valorBenfeitorias.toFixed(
            2,
          )}) × ${fatorComercializacao.toFixed(
            4,
          )} = R$ ${valorCalculado.toFixed(
            2,
          )}`,
      },
    };
  }