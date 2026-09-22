import {
    FinalidadeAvaliacao,
    StatusPesquisa,
    TipoImovel,
  } from "@/generated/prisma/client";
  import { z } from "zod";
  
  const textoOpcional = z
    .string()
    .trim()
    .transform((valor) =>
      valor === "" ? undefined : valor,
    )
    .optional();
  
  const dataOpcional = z
    .string()
    .trim()
    .transform((valor) =>
      valor === "" ? undefined : valor,
    )
    .refine(
      (valor) => {
        if (valor === undefined) {
          return true;
        }
  
        const data = new Date(`${valor}T00:00:00`);
  
        return !Number.isNaN(data.getTime());
      },
      {
        message: "Informe uma data válida.",
      },
    )
    .optional();
  
  const valorDecimalOpcional = z
    .string()
    .trim()
    .transform((valor) =>
      valor === "" ? undefined : valor,
    )
    .refine(
      (valor) => {
        if (valor === undefined) {
          return true;
        }
  
        const valorNormalizado = valor
          .replace(/\./g, "")
          .replace(",", ".");
  
        const numero = Number(valorNormalizado);
  
        return (
          Number.isFinite(numero) &&
          numero >= 0
        );
      },
      {
        message: "Informe um valor válido.",
      },
    )
    .optional();
  
  export const pesquisaMercadoSchema = z.object({
    avaliacaoId: textoOpcional,
  
    titulo: z
      .string()
      .trim()
      .min(
        3,
        "O título deve possuir pelo menos 3 caracteres.",
      )
      .max(
        150,
        "O título deve possuir no máximo 150 caracteres.",
      ),
  
    finalidade: z
      .nativeEnum(FinalidadeAvaliacao)
      .optional(),
  
    cidade: textoOpcional,
  
    estado: textoOpcional
      .refine(
        (valor) =>
          valor === undefined ||
          valor.length <= 2,
        {
          message:
            "O estado deve possuir no máximo 2 caracteres.",
        },
      ),
  
    bairroRegiao: textoOpcional,
  
    tipologia: z
      .nativeEnum(TipoImovel)
      .optional(),
  
    areaMinima: valorDecimalOpcional,
    areaMaxima: valorDecimalOpcional,
  
    valorMinimo: valorDecimalOpcional,
    valorMaximo: valorDecimalOpcional,
  
    dataPesquisa: dataOpcional,
  
    observacoes: textoOpcional,
  
    status: z.nativeEnum(StatusPesquisa, {
      message:
        "Selecione um status válido para a pesquisa.",
    }),
  });
  
  export type PesquisaMercadoFormInput =
    z.input<
      typeof pesquisaMercadoSchema
    >;
  
  export type PesquisaMercadoFormData =
    z.output<
      typeof pesquisaMercadoSchema
    >;
  
  export type PesquisaMercadoFormField =
    keyof PesquisaMercadoFormInput;