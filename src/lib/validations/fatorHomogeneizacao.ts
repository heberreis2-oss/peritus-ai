import { z } from "zod";

function textoObrigatorio(
  nomeCampo: string,
) {
  return z
    .string()
    .trim()
    .min(
      1,
      `${nomeCampo} é obrigatório.`,
    );
}

function numeroBrasileiroObrigatorio(
  nomeCampo: string,
) {
  return z.preprocess(
    (valor) => {
      if (
        valor === undefined ||
        valor === null ||
        valor === ""
      ) {
        return undefined;
      }

      if (typeof valor === "number") {
        return valor;
      }

      if (typeof valor !== "string") {
        return valor;
      }

      const texto = valor.trim();

      if (!texto) {
        return undefined;
      }

      const normalizado = texto
        .replace(/\s/g, "")
        .replace(/\./g, "")
        .replace(",", ".");

      return Number(normalizado);
    },
    z
      .number({
        message:
          `${nomeCampo} deve ser um número válido.`,
      })
      .finite(
        `${nomeCampo} deve ser um número válido.`,
      )
      .positive(
        `${nomeCampo} deve ser maior que zero.`,
      ),
  );
}

function numeroInteiroOpcional(
  nomeCampo: string,
) {
  return z.preprocess(
    (valor) => {
      if (
        valor === undefined ||
        valor === null ||
        valor === ""
      ) {
        return undefined;
      }

      if (typeof valor === "number") {
        return valor;
      }

      if (typeof valor !== "string") {
        return valor;
      }

      const texto = valor.trim();

      if (!texto) {
        return undefined;
      }

      return Number(texto);
    },
    z
      .number({
        message:
          `${nomeCampo} deve ser um número válido.`,
      })
      .int(
        `${nomeCampo} deve ser um número inteiro.`,
      )
      .nonnegative(
        `${nomeCampo} não pode ser negativo.`,
      )
      .optional(),
  );
}

const codigoSchema = textoObrigatorio(
  "O código",
)
  .transform((valor) =>
    valor
      .normalize("NFD")
      .replace(
        /[\u0300-\u036f]/g,
        "",
      )
      .toUpperCase()
      .replace(
        /[^A-Z0-9]+/g,
        "_",
      )
      .replace(
        /^_+|_+$/g,
        "",
      ),
  )
  .refine(
    (valor) =>
      valor.length > 0,
    "Informe um código válido.",
  );

export const fatorHomogeneizacaoSchema =
  z.object({
    avaliacaoId: textoObrigatorio(
      "A avaliação",
    ),

    pesquisaId: textoObrigatorio(
      "A pesquisa de mercado",
    ),

    amostraId: textoObrigatorio(
      "A amostra de mercado",
    ),

    codigo: codigoSchema,

    nome: textoObrigatorio(
      "O nome do fator",
    ),

    valor:
      numeroBrasileiroObrigatorio(
        "O valor do fator",
      ),

    ordem:
      numeroInteiroOpcional(
        "A ordem",
      ).default(0),

    /*
     * Todo fator adicional altera a
     * homogeneização da amostra.
     * Por isso, sua adoção deve ficar
     * tecnicamente justificada.
     */
    observacoes:
      textoObrigatorio(
        "A justificativa técnica",
      ),
  });

export type FatorHomogeneizacaoInput =
  z.infer<
    typeof fatorHomogeneizacaoSchema
  >;