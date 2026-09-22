import { z } from "zod";

const campoOpcional = z
  .string()
  .trim()
  .optional()
  .transform((valor) => valor || undefined);

export const clienteSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(3, "O nome deve possuir pelo menos 3 caracteres."),

  cpfCnpj: z
    .string()
    .trim()
    .min(11, "Informe um CPF ou CNPJ válido."),

  rg: campoOpcional,

  telefone: z
    .string()
    .trim()
    .min(8, "Informe um telefone válido."),

  whatsapp: campoOpcional,

  email: z
    .string()
    .trim()
    .email("Informe um e-mail válido.")
    .optional()
    .or(z.literal(""))
    .transform((valor) => valor || undefined),

  cep: campoOpcional,
  rua: campoOpcional,
  numero: campoOpcional,
  complemento: campoOpcional,
  bairro: campoOpcional,
  cidade: campoOpcional,

  estado: z
    .string()
    .trim()
    .max(2, "Use a sigla do estado com 2 letras.")
    .optional()
    .transform((valor) => valor?.toUpperCase() || undefined),

  observacoes: campoOpcional,
});

export type ClienteInput = z.infer<typeof clienteSchema>;