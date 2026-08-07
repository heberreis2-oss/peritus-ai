import {
  METODO_COMPARATIVO,
  METODO_RENDA,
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
   * Locação
   */
  if (
    finalidadeNormalizada === "LOCACAO" &&
    [
      "APARTAMENTO",
      "SALA_COMERCIAL",
      "LOJA",
      "GALPAO",
      "PREDIO",
    ].includes(tipo)
  ) {
    return {
      metodo: METODO_RENDA,
      justificativa:
        "Para imóveis destinados à geração de renda, o Método da Capitalização da Renda é tecnicamente prioritário quando existirem dados confiáveis de mercado.",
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