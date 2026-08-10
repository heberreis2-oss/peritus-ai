import {
  METODO_COMPARATIVO,
} from "@/lib/avaliacoes/metodosPermitidos";

import type {
  EntradaEngineAvaliacao,
  ResultadoRecomendacaoMetodo,
} from "./tipos";

export function recomendarMetodo({
  tipoImovel,
  finalidade,
}: EntradaEngineAvaliacao): ResultadoRecomendacaoMetodo {
  if (!tipoImovel?.trim()) {
    return {
      metodo: null,
      justificativa: null,
      nivelConfianca: "baixo",
    };
  }

  const tipo = tipoImovel
    .trim()
    .toUpperCase();

  const finalidadeNormalizada =
    finalidade
      ?.trim()
      .toUpperCase() ?? "";

  /**
   * Locação / determinação do valor locativo
   *
   * Para estimar o aluguel mensal de mercado,
   * o PERITUS utiliza pesquisa de imóveis
   * comparáveis para locação, tratamento dos
   * valores unitários e aplicação do valor
   * unitário de referência à área adotada.
   *
   * O Método da Capitalização da Renda
   * permanece disponível separadamente para
   * situações em que se pretenda determinar
   * o valor do bem a partir da renda que ele
   * gera.
   */
  if (
    finalidadeNormalizada === "LOCACAO"
  ) {
    return {
      metodo: METODO_COMPARATIVO,
      justificativa:
        "Para a determinação do valor locativo, o Método Comparativo Direto de Dados de Mercado é recomendado quando existirem elementos comparáveis de locação disponíveis. O valor locativo é obtido a partir da análise dos valores unitários praticados no mercado e de sua aplicação à área adotada do imóvel avaliando.",
      nivelConfianca: "alto",
    };
  }

  /**
   * Terrenos
   */
  if (tipo === "TERRENO") {
    return {
      metodo: METODO_COMPARATIVO,
      justificativa:
        "O Método Comparativo Direto de Dados de Mercado é prioritário para terrenos inseridos em mercado ativo e com elementos comparáveis disponíveis.",
      nivelConfianca: "alto",
    };
  }

  /**
   * Casas e imóveis edificados
   */
  if (
    [
      "CASA",
      "SOBRADO",
      "GALPAO",
      "PREDIO",
      "RURAL",
    ].includes(tipo)
  ) {
    return {
      metodo: METODO_COMPARATIVO,
      justificativa:
        "O Método Comparativo Direto de Dados de Mercado é recomendado como método inicial. Outros métodos compatíveis permanecem disponíveis conforme a finalidade, as características do imóvel e a disponibilidade de dados.",
      nivelConfianca: "alto",
    };
  }

  /**
   * Regra padrão
   */
  return {
    metodo: METODO_COMPARATIVO,
    justificativa:
      "Na ausência de regra específica, o Método Comparativo Direto de Dados de Mercado é adotado como recomendação inicial, sujeito à confirmação pela disponibilidade e qualidade dos dados de mercado.",
    nivelConfianca: "medio",
  };
}