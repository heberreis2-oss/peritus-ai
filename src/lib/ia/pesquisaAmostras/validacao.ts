import { z } from "zod";

const textoOpcional = z
  .string()
  .trim()
  .min(1)
  .nullable()
  .optional();

const numeroNaoNegativoOpcional = z
  .number()
  .finite()
  .nonnegative()
  .nullable()
  .optional();

const numeroInteiroNaoNegativoOpcional = z
  .number()
  .int()
  .nonnegative()
  .nullable()
  .optional();

export const compatibilidadeAmostraIaSchema =
  z.enum(["Alta", "Média", "Baixa"]);

/*
 * =========================================================
 * DADOS ACEITOS DE UM PROVEDOR EXTERNO
 * =========================================================
 *
 * A OpenAI/Web Search poderá fornecer somente informações
 * encontradas nas fontes pesquisadas.
 *
 * ID temporário e data de coleta NÃO pertencem ao provedor.
 */
export const dadosAmostraEncontradaIaSchema = z
  .object({
    compatibilidade:
      compatibilidadeAmostraIaSchema,

    titulo: z
      .string()
      .trim()
      .min(1),

    tipoImovel: textoOpcional,

    endereco: textoOpcional,
    condominio: textoOpcional,
    bairro: textoOpcional,
    cidade: textoOpcional,
    estado: textoOpcional,

    areaTerreno:
      numeroNaoNegativoOpcional,

    areaConstruida:
      numeroNaoNegativoOpcional,

    areaPrivativa:
      numeroNaoNegativoOpcional,

    quartos:
      numeroInteiroNaoNegativoOpcional,

    suites:
      numeroInteiroNaoNegativoOpcional,

    banheiros:
      numeroInteiroNaoNegativoOpcional,

    vagas:
      numeroInteiroNaoNegativoOpcional,

    possuiPiscina: z
      .boolean()
      .nullable()
      .optional(),

    valorOferta:
      numeroNaoNegativoOpcional,

    fonte: z
      .string()
      .trim()
      .min(1),

    origem: textoOpcional,

    url: z
      .string()
      .trim()
      .url(),

    dataPublicacao:
      textoOpcional,

    observacoesFonte:
      textoOpcional,
  })
  .strict();

/*
 * Resultado bruto recebido de um provedor.
 *
 * O .strict() é importante:
 * se a IA tentar devolver campos como id, dataColeta,
 * fatorOferta, valorHomogeneizado ou qualquer outro campo
 * não previsto, a resposta será rejeitada.
 */
export const resultadoProvedorPesquisaAmostrasIaSchema =
  z
    .object({
      sucesso: z.boolean(),

      mensagem: z
        .string()
        .trim()
        .min(1)
        .optional(),

      candidatos: z
        .array(dadosAmostraEncontradaIaSchema)
        .max(50),
    })
    .strict();

/*
 * =========================================================
 * CANDIDATO INTERNO DO PERITUS
 * =========================================================
 *
 * Depois de validar o provedor, o próprio PERITUS adiciona:
 *
 * - id
 * - dataColeta
 */
export const amostraCandidataIaSchema =
  dadosAmostraEncontradaIaSchema.extend({
    id: z
      .string()
      .trim()
      .min(1),

    dataColeta: z
      .string()
      .trim()
      .min(1),
  });

/*
 * Resultado final que pode sair da camada de serviço
 * e chegar à interface da PERITUS IA.
 */
export const resultadoPesquisaAmostrasIaSchema =
  z
    .object({
      sucesso: z.boolean(),

      mensagem: z
        .string()
        .trim()
        .min(1)
        .optional(),

      candidatos: z
        .array(amostraCandidataIaSchema)
        .max(50),
    })
    .strict();

/*
 * Tipos inferidos diretamente dos schemas.
 */
export type DadosAmostraEncontradaIaValidada =
  z.infer<typeof dadosAmostraEncontradaIaSchema>;

export type ResultadoProvedorPesquisaAmostrasIaValidado =
  z.infer<
    typeof resultadoProvedorPesquisaAmostrasIaSchema
  >;

export type AmostraCandidataIaValidada =
  z.infer<typeof amostraCandidataIaSchema>;

export type ResultadoPesquisaAmostrasIaValidado =
  z.infer<
    typeof resultadoPesquisaAmostrasIaSchema
  >;

/*
 * Valida dados recebidos de OpenAI, Web Search
 * ou qualquer outro provedor externo futuro.
 */
export function validarResultadoProvedorPesquisaAmostrasIa(
  dados: unknown,
) {
  return resultadoProvedorPesquisaAmostrasIaSchema.safeParse(
    dados,
  );
}

/*
 * Valida o resultado já preparado internamente
 * pelo PERITUS antes de chegar à interface.
 */
export function validarResultadoPesquisaAmostrasIa(
  dados: unknown,
) {
  return resultadoPesquisaAmostrasIaSchema.safeParse(
    dados,
  );
}