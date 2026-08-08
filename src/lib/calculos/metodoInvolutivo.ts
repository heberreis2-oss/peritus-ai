export type EntradaMetodoInvolutivo = {
    receitaGeralVendas: number;
    custosUrbanizacao: number;
    custosConstrucao: number;
    despesasAdicionais: number;
    lucroEmpreendedor: number;
    valorAdotado?: number | null;
  };
  
  export type ResultadoMetodoInvolutivo = {
    calculado: boolean;
    motivoNaoCalculado: string | null;
  
    receitaGeralVendas: number;
    custosUrbanizacao: number;
    custosConstrucao: number;
    despesasAdicionais: number;
  
    lucroEmpreendedor: number;
    valorLucroEmpreendedor: number | null;
  
    custosTotais: number | null;
  
    valorCalculado: number | null;
    valorAdotado: number | null;
  
    memoriaCalculo: {
      formulaCustosTotais: string;
      expressaoCustosTotais: string | null;
  
      formulaLucro: string;
      expressaoLucro: string | null;
  
      formulaValorTerreno: string;
      expressaoValorTerreno: string | null;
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
        (valor + Number.EPSILON) *
          100,
      ) / 100
    );
  }
  
  export function calcularMetodoInvolutivo({
    receitaGeralVendas,
    custosUrbanizacao,
    custosConstrucao,
    despesasAdicionais,
    lucroEmpreendedor,
    valorAdotado,
  }: EntradaMetodoInvolutivo): ResultadoMetodoInvolutivo {
    const resultadoBase: ResultadoMetodoInvolutivo =
      {
        calculado: false,
        motivoNaoCalculado: null,
  
        receitaGeralVendas,
        custosUrbanizacao,
        custosConstrucao,
        despesasAdicionais,
  
        lucroEmpreendedor,
        valorLucroEmpreendedor: null,
  
        custosTotais: null,
  
        valorCalculado: null,
        valorAdotado: null,
  
        memoriaCalculo: {
          formulaCustosTotais:
            "Custos totais = Custos de urbanização + Custos de construção + Despesas adicionais",
  
          expressaoCustosTotais:
            null,
  
          formulaLucro:
            "Lucro do empreendedor = Receita geral de vendas × Taxa de lucro",
  
          expressaoLucro: null,
  
          formulaValorTerreno:
            "Valor do terreno = Receita geral de vendas - Custos totais - Lucro do empreendedor",
  
          expressaoValorTerreno:
            null,
        },
      };
  
    if (
      !numeroValido(
        receitaGeralVendas,
      ) ||
      receitaGeralVendas <= 0
    ) {
      return {
        ...resultadoBase,
  
        motivoNaoCalculado:
          "A receita geral de vendas deve ser maior que zero.",
      };
    }
  
    if (
      !numeroValido(
        custosUrbanizacao,
      ) ||
      custosUrbanizacao < 0
    ) {
      return {
        ...resultadoBase,
  
        motivoNaoCalculado:
          "Os custos de urbanização devem ser um número válido e não negativo.",
      };
    }
  
    if (
      !numeroValido(
        custosConstrucao,
      ) ||
      custosConstrucao < 0
    ) {
      return {
        ...resultadoBase,
  
        motivoNaoCalculado:
          "Os custos de construção devem ser um número válido e não negativo.",
      };
    }
  
    if (
      !numeroValido(
        despesasAdicionais,
      ) ||
      despesasAdicionais < 0
    ) {
      return {
        ...resultadoBase,
  
        motivoNaoCalculado:
          "As despesas adicionais devem ser um número válido e não negativo.",
      };
    }
  
    if (
      !numeroValido(
        lucroEmpreendedor,
      ) ||
      lucroEmpreendedor < 0 ||
      lucroEmpreendedor >= 1
    ) {
      return {
        ...resultadoBase,
  
        motivoNaoCalculado:
          "A taxa de lucro do empreendedor deve ser maior ou igual a zero e menor que 1.",
      };
    }
  
    const custosTotais =
      arredondarDuasCasas(
        custosUrbanizacao +
          custosConstrucao +
          despesasAdicionais,
      );
  
    const valorLucroEmpreendedor =
      arredondarDuasCasas(
        receitaGeralVendas *
          lucroEmpreendedor,
      );
  
    const valorCalculado =
      arredondarDuasCasas(
        receitaGeralVendas -
          custosTotais -
          valorLucroEmpreendedor,
      );
  
    if (valorCalculado <= 0) {
      return {
        ...resultadoBase,
  
        custosTotais,
  
        valorLucroEmpreendedor,
  
        motivoNaoCalculado:
          "O resultado residual do Método Involutivo não foi positivo. Revise a receita, os custos e a taxa de lucro.",
      };
    }
  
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
  
      receitaGeralVendas:
        arredondarDuasCasas(
          receitaGeralVendas,
        ),
  
      custosUrbanizacao:
        arredondarDuasCasas(
          custosUrbanizacao,
        ),
  
      custosConstrucao:
        arredondarDuasCasas(
          custosConstrucao,
        ),
  
      despesasAdicionais:
        arredondarDuasCasas(
          despesasAdicionais,
        ),
  
      lucroEmpreendedor,
  
      valorLucroEmpreendedor,
  
      custosTotais,
  
      valorCalculado,
  
      valorAdotado:
        valorFinal,
  
      memoriaCalculo: {
        formulaCustosTotais:
          "Custos totais = Custos de urbanização + Custos de construção + Despesas adicionais",
  
        expressaoCustosTotais:
          `R$ ${custosUrbanizacao.toFixed(
            2,
          )} + R$ ${custosConstrucao.toFixed(
            2,
          )} + R$ ${despesasAdicionais.toFixed(
            2,
          )} = R$ ${custosTotais.toFixed(
            2,
          )}`,
  
        formulaLucro:
          "Lucro do empreendedor = Receita geral de vendas × Taxa de lucro",
  
        expressaoLucro:
          `R$ ${receitaGeralVendas.toFixed(
            2,
          )} × ${lucroEmpreendedor.toFixed(
            4,
          )} = R$ ${valorLucroEmpreendedor.toFixed(
            2,
          )}`,
  
        formulaValorTerreno:
          "Valor do terreno = Receita geral de vendas - Custos totais - Lucro do empreendedor",
  
        expressaoValorTerreno:
          `R$ ${receitaGeralVendas.toFixed(
            2,
          )} - R$ ${custosTotais.toFixed(
            2,
          )} - R$ ${valorLucroEmpreendedor.toFixed(
            2,
          )} = R$ ${valorCalculado.toFixed(
            2,
          )}`,
      },
    };
  }