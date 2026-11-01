import { z } from "zod";

const tiposImovel = [
  "APARTAMENTO",
  "CASA",
  "SOBRADO",
  "TERRENO",
  "SALA_COMERCIAL",
  "LOJA",
  "GALPAO",
  "PREDIO",
  "RURAL",
  "OUTRO",
] as const;

function textoOpcional() {
  return z
    .string()
    .trim()
    .transform((valor) => {
      return valor === ""
        ? undefined
        : valor;
    })
    .optional();
}

function dataOpcional(
  nomeCampo: string,
) {
  return z
    .string()
    .trim()
    .transform((valor) => {
      return valor === ""
        ? undefined
        : valor;
    })
    .refine(
      (valor) => {
        if (!valor) {
          return true;
        }

        return /^\d{4}-\d{2}-\d{2}$/.test(
          valor,
        );
      },
      `${nomeCampo} deve ser uma data válida.`,
    )
    .optional();
}

function numeroOpcional(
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

      const texto =
        valor.trim();

      if (texto === "") {
        return undefined;
      }

      const normalizado =
        texto
          .replace(/\s/g, "")
          .replace(/\./g, "")
          .replace(",", ".");

      return Number(
        normalizado,
      );
    },
    z
      .number({
        message:
          `${nomeCampo} deve ser um número válido.`,
      })
      .finite(
        `${nomeCampo} deve ser um número válido.`,
      )
      .nonnegative(
        `${nomeCampo} não pode ser negativo.`,
      )
      .optional(),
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

      const texto =
        valor.trim();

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

export const amostraMercadoSchema =
  z.object({
    pesquisaId: z
      .string()
      .trim()
      .min(
        1,
        "A pesquisa de mercado é obrigatória.",
      ),

    avaliacaoId: z
      .string()
      .trim()
      .min(
        1,
        "A avaliação é obrigatória.",
      ),

    fonte:
      textoOpcional(),

    codigoFonte:
      textoOpcional(),

    situacaoFonte: z
      .enum([
        "OFERTA_ATIVA",
        "TRANSACAO_CONFIRMADA",
        "INDISPONIVEL",
        "SEM_PRECO_CONFIRMADO",
        "NAO_CONFIRMADA",
      ])
      .optional()
      .or(z.literal("").transform(() => undefined)),

    dataVerificacaoFonte:
      dataOpcional(
        "A data de verificação da fonte",
      ),

    dataColeta:
      dataOpcional(
        "A data da coleta",
      ),

    endereco:
      textoOpcional(),

    bairro:
      textoOpcional(),

    cidade:
      textoOpcional(),

    estado: z
      .string()
      .trim()
      .transform((valor) => {
        const estado =
          valor.toUpperCase();

        return estado === ""
          ? undefined
          : estado;
      })
      .refine(
        (valor) =>
          valor === undefined ||
          valor.length === 2,
        "O estado deve possuir 2 letras.",
      )
      .optional(),

    tipoImovel: z
      .union([
        z.enum(
          tiposImovel,
        ),
        z.literal(""),
      ])
      .transform(
        (valor) =>
          valor === ""
            ? undefined
            : valor,
      )
      .optional(),

    quartos:
      numeroInteiroOpcional(
        "A quantidade de quartos",
      ),

    suites:
      numeroInteiroOpcional(
        "A quantidade de suítes",
      ),

    banheiros:
      numeroInteiroOpcional(
        "A quantidade de banheiros",
      ),

    vagas:
      numeroInteiroOpcional(
        "A quantidade de vagas",
      ),

    area:
      numeroOpcional(
        "A área",
      ),

    areaTerreno: numeroOpcional("A área do terreno"),
    areaConstruida: numeroOpcional("A área construída"),

    valorOferta:
      numeroOpcional(
        "O valor da oferta",
      ),

    valorMetroQuadrado:
      numeroOpcional(
        "O valor por metro quadrado",
      ),

    fatorOferta:
      numeroOpcional(
        "O fator de oferta",
      ),

    valorHomogeneizado:
      numeroOpcional(
        "O valor homogeneizado",
      ),

    link: z
      .string()
      .trim()
      .transform(
        (valor) =>
          valor === ""
            ? undefined
            : valor,
      )
      .refine(
        (valor) => {
          if (!valor) {
            return true;
          }

          try {
            new URL(valor);
            return true;
          } catch {
            return false;
          }
        },
        "Informe um link válido.",
      )
      .optional(),

    telefoneContato:
      textoOpcional(),

    papelComparativo: textoOpcional(),

    decisaoUso: z
      .enum(["ADOTADA", "APOIO", "DESCARTADA"])
      .default("ADOTADA"),

    motivoExclusao: textoOpcional(),
    analiseComparativa: textoOpcional(),

    observacoes:
      textoOpcional(),
  }).superRefine((dados, contexto) => {
    if (dados.decisaoUso === "DESCARTADA" && !dados.motivoExclusao) {
      contexto.addIssue({
        code: "custom",
        path: ["motivoExclusao"],
        message: "Informe por que esta fonte foi examinada e descartada.",
      });
    }
  });

export type AmostraMercadoInput =
  z.infer<
    typeof amostraMercadoSchema
  >;

export const tiposImovelOptions = [
  {
    value: "APARTAMENTO",
    label: "Apartamento",
  },
  {
    value: "CASA",
    label: "Casa",
  },
  {
    value: "SOBRADO",
    label: "Sobrado",
  },
  {
    value: "TERRENO",
    label: "Terreno",
  },
  {
    value: "SALA_COMERCIAL",
    label: "Sala comercial",
  },
  {
    value: "LOJA",
    label: "Loja",
  },
  {
    value: "GALPAO",
    label: "Galpão",
  },
  {
    value: "PREDIO",
    label: "Prédio",
  },
  {
    value: "RURAL",
    label: "Rural",
  },
  {
    value: "OUTRO",
    label: "Outro",
  },
] as const;
