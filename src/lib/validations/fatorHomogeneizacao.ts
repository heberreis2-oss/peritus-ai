import { z } from "zod";

import {
  CATALOGO_FATORES_HOMOGENEIZACAO,
  obterFatorHomogeneizacaoPorCodigo,
} from "@/lib/avaliacoes/homogeneizacao/catalogo";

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

const codigosPermitidos =
  new Set<string>(
    CATALOGO_FATORES_HOMOGENEIZACAO.map(
      (fator) => fator.codigo,
    ),
  );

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
  )
  .refine(
    (valor) =>
      codigosPermitidos.has(
        valor,
      ),
    "O fator informado não existe no catálogo oficial do PERITUS.",
  );

export const fatorHomogeneizacaoSchema =
  z
    .object({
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
    })
    .superRefine(
      (dados, contexto) => {
        /*
         * O código não pode ser criado
         * livremente pelo navegador ou
         * por uma requisição manual.
         *
         * Além disso, o nome recebido
         * deve corresponder exatamente
         * ao fator oficial do catálogo.
         *
         * Isso impede combinações como:
         * codigo = VAGAS
         * nome = Piscina
         */
        const fatorCatalogo =
          obterFatorHomogeneizacaoPorCodigo(
            dados.codigo,
          );

        if (!fatorCatalogo) {
          /*
           * Normalmente esta condição já
           * será capturada pelo refine do
           * codigoSchema. Mantemos esta
           * proteção também no objeto
           * completo por segurança.
           */
          contexto.addIssue({
            code:
              z.ZodIssueCode.custom,
            path: ["codigo"],
            message:
              "O fator informado não existe no catálogo oficial do PERITUS.",
          });

          return;
        }

        if (
          dados.nome.trim() !==
          fatorCatalogo.nome
        ) {
          contexto.addIssue({
            code:
              z.ZodIssueCode.custom,
            path: ["nome"],
            message:
              "O nome do fator não corresponde ao catálogo oficial do PERITUS.",
          });
        }
      },
    );

export type FatorHomogeneizacaoInput =
  z.infer<
    typeof fatorHomogeneizacaoSchema
  >;