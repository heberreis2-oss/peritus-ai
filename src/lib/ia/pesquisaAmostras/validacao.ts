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

export const amostraCandidataIaSchema = z
  .object({
    id: z.string().trim().min(1),

    compatibilidade:
      compatibilidadeAmostraIaSchema,

    titulo: z.string().trim().min(1),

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

    dataColeta:
      textoOpcional,

    observacoesFonte:
      textoOpcional,
  })
  .strict();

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

export type AmostraCandidataIaValidada =
  z.infer<typeof amostraCandidataIaSchema>;

export type ResultadoPesquisaAmostrasIaValidado =
  z.infer<
    typeof resultadoPesquisaAmostrasIaSchema
  >;

export function validarResultadoPesquisaAmostrasIa(
  dados: unknown,
) {
  return resultadoPesquisaAmostrasIaSchema.safeParse(
    dados,
  );
}