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
 * Para Structured Outputs, todos os campos da amostra são exigidos
 * na resposta. Informações que não forem encontradas devem retornar
 * null, nunca ser inventadas.
 */
export const dadosAmostraOpenAiSchema =
  dadosAmostraEncontradaIaSchema
    .extend({
      url: z.string().trim().min(1),
    })
    .required();

/**
 * Estrutura raiz devolvida pela OpenAI.
 *
 * Usamos um objeto como raiz para manter o contrato explícito
 * e permitir evolução futura sem alterar o formato fundamental
 * da resposta.
 */
export const resultadoPesquisaOpenAiSchema = z
  .object({
    candidatos: z.array(dadosAmostraOpenAiSchema).max(50),
  })
  .strict();

/**
 * Formato utilizado em:
 *
 * client.responses.parse({
 *   ...
 *   text: {
 *     format: FORMATO_PESQUISA_AMOSTRAS_OPENAI,
 *   },
 * });
 *
 * Este arquivo apenas define o contrato.
 * Nenhuma chamada à API acontece aqui.
 */
export const FORMATO_PESQUISA_AMOSTRAS_OPENAI = zodTextFormat(
  resultadoPesquisaOpenAiSchema,
  "peritus_pesquisa_amostras",
  {
    description:
      "Resultado da pesquisa de amostras imobiliárias encontradas em fontes públicas para análise posterior pelo PERITUS e pelo avaliador.",
  },
);

export type ResultadoPesquisaOpenAi = z.infer<
  typeof resultadoPesquisaOpenAiSchema
>;
