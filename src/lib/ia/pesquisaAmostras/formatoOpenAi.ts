import { z } from "zod";
import { zodTextFormat } from "openai/helpers/zod";

import { dadosAmostraEncontradaIaSchema } from "./validacao";

/**
 * Contrato de saída estruturada da OpenAI.
 *
 * A OpenAI não controla:
 * - id da amostra;
 * - data de coleta;
 * - fator de oferta;
 * - fatores de homogeneização;
 * - valor homogeneizado;
 * - justificativas técnicas;
 * - valor adotado.
 *
 * Esses elementos continuam sob controle exclusivo do PERITUS
 * e/ou do avaliador.
 *
 * Para Structured Outputs, os campos são exigidos na resposta.
 * Informações que não forem encontradas devem retornar null,
 * nunca ser inventadas.
 */
export const dadosAmostraOpenAiSchema =
  dadosAmostraEncontradaIaSchema.required();

/**
 * Estrutura que o modelo deverá devolver após a pesquisa.
 *
 * Mesmo depois da validação automática feita pelo SDK da OpenAI,
 * a resposta continuará passando pela barreira de validação
 * independente do PERITUS antes de chegar à interface.
 */
export const resultadoPesquisaOpenAiSchema = dadosAmostraOpenAiSchema
  .array()
  .max(50);

/**
 * Formato utilizado futuramente em:
 *
 * client.responses.parse({
 *   ...
 *   text: {
 *     format: FORMATO_PESQUISA_AMOSTRAS_OPENAI,
 *   },
 * });
 *
 * Nenhuma chamada à API acontece neste arquivo.
 */
export const FORMATO_PESQUISA_AMOSTRAS_OPENAI = zodTextFormat(
  resultadoPesquisaOpenAiSchema,
  "peritus_pesquisa_amostras",
  {
    description:
      "Amostras imobiliárias encontradas em fontes públicas para análise posterior pelo PERITUS e pelo avaliador.",
  },
);

export type ResultadoPesquisaOpenAi = z.infer<
  typeof resultadoPesquisaOpenAiSchema
>;