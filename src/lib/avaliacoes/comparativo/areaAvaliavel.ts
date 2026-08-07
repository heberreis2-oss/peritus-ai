export type EntradaAreaAvaliavel = {
    tipoImovel?: string | null;
  
    areaTerreno?: number | null;
  
    areaConstruida?: number | null;
  
    areaPrivativa?: number | null;
  };
  
  export type ResultadoAreaAvaliavel = {
    area: number | null;
  
    origem:
      | "areaTerreno"
      | "areaConstruida"
      | "areaPrivativa"
      | null;
  
    descricao: string | null;
  
    justificativa: string | null;
  };
  
  function numeroValido(
    valor: number | null | undefined,
  ): valor is number {
    return (
      typeof valor === "number" &&
      Number.isFinite(valor) &&
      valor > 0
    );
  }
  
  export function obterAreaAvaliavel({
    tipoImovel,
    areaTerreno,
    areaConstruida,
    areaPrivativa,
  }: EntradaAreaAvaliavel): ResultadoAreaAvaliavel {
    if (!tipoImovel?.trim()) {
      return {
        area: null,
        origem: null,
        descricao: null,
        justificativa:
          "Não foi possível definir a área avaliável porque o tipo do imóvel não foi informado.",
      };
    }
  
    const tipo = tipoImovel
      .trim()
      .toUpperCase();
  
    /**
     * Apartamentos e salas comerciais:
     * prioriza a área privativa.
     */
    if (
      [
        "APARTAMENTO",
        "SALA_COMERCIAL",
      ].includes(tipo)
    ) {
      if (
        numeroValido(
          areaPrivativa,
        )
      ) {
        return {
          area: areaPrivativa,
          origem: "areaPrivativa",
          descricao:
            "Área privativa",
          justificativa:
            "A área privativa foi adotada por representar a área diretamente relacionada ao bem avaliando nesta tipologia.",
        };
      }
  
      if (
        numeroValido(
          areaConstruida,
        )
      ) {
        return {
          area: areaConstruida,
          origem: "areaConstruida",
          descricao:
            "Área construída",
          justificativa:
            "A área construída foi adotada como alternativa porque a área privativa não está disponível.",
        };
      }
    }
  
    /**
     * Casas, sobrados, lojas,
     * galpões e prédios:
     * prioriza a área construída.
     */
    if (
      [
        "CASA",
        "SOBRADO",
        "LOJA",
        "GALPAO",
        "PREDIO",
      ].includes(tipo)
    ) {
      if (
        numeroValido(
          areaConstruida,
        )
      ) {
        return {
          area: areaConstruida,
          origem: "areaConstruida",
          descricao:
            "Área construída",
          justificativa:
            "A área construída foi adotada como referência principal para esta tipologia.",
        };
      }
  
      if (
        numeroValido(
          areaPrivativa,
        )
      ) {
        return {
          area: areaPrivativa,
          origem: "areaPrivativa",
          descricao:
            "Área privativa",
          justificativa:
            "A área privativa foi adotada como alternativa porque a área construída não está disponível.",
        };
      }
    }
  
    /**
     * Terrenos e imóveis rurais:
     * prioriza a área do terreno.
     */
    if (
      [
        "TERRENO",
        "RURAL",
      ].includes(tipo)
    ) {
      if (
        numeroValido(
          areaTerreno,
        )
      ) {
        return {
          area: areaTerreno,
          origem: "areaTerreno",
          descricao:
            "Área do terreno",
          justificativa:
            "A área do terreno foi adotada por ser a grandeza física de referência para esta tipologia.",
        };
      }
    }
  
    /**
     * Regra de fallback.
     *
     * Quando a tipologia não possui
     * uma regra específica ou a área
     * prioritária não está disponível,
     * tenta encontrar uma área válida.
     */
    if (
      numeroValido(
        areaPrivativa,
      )
    ) {
      return {
        area: areaPrivativa,
        origem: "areaPrivativa",
        descricao:
          "Área privativa",
        justificativa:
          "A área privativa foi adotada por ser a área válida disponível para o imóvel.",
      };
    }
  
    if (
      numeroValido(
        areaConstruida,
      )
    ) {
      return {
        area: areaConstruida,
        origem: "areaConstruida",
        descricao:
          "Área construída",
        justificativa:
          "A área construída foi adotada por ser a área válida disponível para o imóvel.",
      };
    }
  
    if (
      numeroValido(
        areaTerreno,
      )
    ) {
      return {
        area: areaTerreno,
        origem: "areaTerreno",
        descricao:
          "Área do terreno",
        justificativa:
          "A área do terreno foi adotada por ser a área válida disponível para o imóvel.",
      };
    }
  
    return {
      area: null,
      origem: null,
      descricao: null,
      justificativa:
        "Não foi encontrada uma área válida para utilização no cálculo do Método Comparativo.",
    };
  }