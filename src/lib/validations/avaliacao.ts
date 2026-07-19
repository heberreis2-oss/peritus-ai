import {
    FinalidadeAvaliacao,
    StatusAvaliacao,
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
  
  export const avaliacaoSchema = z.object({
    clienteId: textoOpcional,
    imovelId: textoOpcional,
  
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
  
    finalidade: z.nativeEnum(
      FinalidadeAvaliacao,
      {
        message:
          "Selecione a finalidade da avaliação.",
      },
    ),
  
    dataVistoria: dataOpcional,
    dataReferencia: dataOpcional,
  
    valorAvaliado: valorDecimalOpcional,
    valorMetroQuadrado: valorDecimalOpcional,
  
    metodoAvaliacao: textoOpcional,
    grauFundamentacao: textoOpcional,
    grauPrecisao: textoOpcional,
  
    responsavelTecnico: textoOpcional,
    registroProfissional: textoOpcional,
  
    observacoes: textoOpcional,
  
    status: z.nativeEnum(StatusAvaliacao, {
      message:
        "Selecione um status válido para a avaliação.",
    }),
  });
  
  export type AvaliacaoFormInput = z.input<
    typeof avaliacaoSchema
  >;
  
  export type AvaliacaoFormData = z.output<
    typeof avaliacaoSchema
  >;
  
  export type AvaliacaoFormField =
    keyof AvaliacaoFormInput;