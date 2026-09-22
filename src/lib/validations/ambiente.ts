import { z } from "zod";

export const ambienteSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, "Informe o nome do ambiente.")
    .max(100, "O nome deve ter no máximo 100 caracteres."),

  tipo: z
    .string()
    .trim()
    .max(100, "O tipo deve ter no máximo 100 caracteres."),

  ordem: z
    .string()
    .trim()
    .refine((valor) => valor !== "", {
      message: "Informe a ordem do ambiente.",
    })
    .refine((valor) => /^\d+$/.test(valor), {
      message: "A ordem deve ser um número inteiro.",
    })
    .transform((valor) => Number(valor))
    .refine((valor) => valor >= 0, {
      message: "A ordem não pode ser negativa.",
    }),

  descricao: z
    .string()
    .trim()
    .max(
      2000,
      "A descrição deve ter no máximo 2.000 caracteres.",
    ),
});