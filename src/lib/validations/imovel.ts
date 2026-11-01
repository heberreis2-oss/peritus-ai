import { z } from "zod";

const campoOpcional = z
  .string()
  .trim()
  .optional()
  .transform((valor) => valor || undefined);

const numeroDecimalOpcional = z.preprocess(
  (valor) => {
    if (
      valor === null ||
      valor === undefined ||
      valor === ""
    ) {
      return undefined;
    }

    if (typeof valor === "string") {
      return Number(valor.replace(",", "."));
    }

    return valor;
  },
  z
    .number({
      message: "Informe um número válido.",
    })
    .nonnegative("O valor não pode ser negativo.")
    .optional(),
);

const numeroInteiroOpcional = z.preprocess(
  (valor) => {
    if (
      valor === null ||
      valor === undefined ||
      valor === ""
    ) {
      return undefined;
    }

    return Number(valor);
  },
  z
    .number({
      message: "Informe um número inteiro válido.",
    })
    .int("Informe um número inteiro.")
    .nonnegative("O valor não pode ser negativo.")
    .optional(),
);

export const imovelSchema = z.object({
  clienteId: campoOpcional,

  titulo: z
    .string()
    .trim()
    .min(3, "Informe um título com pelo menos 3 caracteres.")
    .max(150, "O título deve possuir no máximo 150 caracteres."),

  tipo: z.enum(
    [
      "APARTAMENTO",
      "CASA",
      "TERRENO",
      "SALA_COMERCIAL",
      "LOJA",
      "GALPAO",
      "PREDIO",
      "RURAL",
      "OUTRO",
    ],
    {
      message: "Selecione o tipo do imóvel.",
    },
  ),

  finalidade: campoOpcional,

  cep: campoOpcional,
  logradouro: campoOpcional,
  numero: campoOpcional,
  complemento: campoOpcional,
  bairro: campoOpcional,
  cidade: campoOpcional,

  estado: z
    .string()
    .trim()
    .max(2, "Selecione um estado válido.")
    .optional()
    .transform((valor) => valor || undefined),

  latitude: numeroDecimalOpcional,
  longitude: numeroDecimalOpcional,

  areaTerreno: numeroDecimalOpcional,
  areaConstruida: numeroDecimalOpcional,
  areaPrivativa: numeroDecimalOpcional,

  quartos: numeroInteiroOpcional,
  suites: numeroInteiroOpcional,
  banheiros: numeroInteiroOpcional,
  vagas: numeroInteiroOpcional,
  anoConstrucao: numeroInteiroOpcional,

  padraoConstrutivo: campoOpcional,
  conservacao: campoOpcional,
  matricula: campoOpcional,
  cnm: campoOpcional,
  cartorioRegistro: campoOpcional,
  titularDocumental: campoOpcional,
  cadastroMunicipal: campoOpcional,
  zonaFiscal: campoOpcional,
  quadra: campoOpcional,
  lote: campoOpcional,
  loteamento: campoOpcional,
  testada: numeroDecimalOpcional,
  fundos: numeroDecimalOpcional,
  lateralDireita: numeroDecimalOpcional,
  lateralEsquerda: numeroDecimalOpcional,
  areaConstrucaoPrincipal: numeroDecimalOpcional,
  areaConstrucaoComplementar: numeroDecimalOpcional,
  areaAverbada: numeroDecimalOpcional,
  numeroAverbacao: campoOpcional,
  dataAverbacao: campoOpcional,
  conciliacaoDocumental: campoOpcional,
  gravamesInformados: campoOpcional,
  descricao: campoOpcional,
  observacoes: campoOpcional,

  status: z
    .enum(["ATIVO", "INATIVO"])
    .default("ATIVO"),
});

export type ImovelFormData = z.infer<typeof imovelSchema>;
