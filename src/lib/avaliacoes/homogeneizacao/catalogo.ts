export type FatorHomogeneizacaoCatalogo = {
  codigo: string;
  nome: string;
  tiposImovel: readonly string[];
};

const TODOS = [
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

const RESIDENCIAIS = [
  "APARTAMENTO",
  "CASA",
  "SOBRADO",
] as const;

const EDIFICADOS = [
  "APARTAMENTO",
  "CASA",
  "SOBRADO",
  "SALA_COMERCIAL",
  "LOJA",
  "GALPAO",
  "PREDIO",
] as const;

export const CATALOGO_FATORES_HOMOGENEIZACAO = [
  {
    codigo: "LOCALIZACAO",
    nome: "Localização",
    tiposImovel: TODOS,
  },

  {
    codigo: "AREA",
    nome: "Área",
    tiposImovel: TODOS,
  },

  /*
   * =========================================================
   * CARACTERÍSTICAS RESIDENCIAIS
   * =========================================================
   *
   * Esses fatores foram incluídos porque
   * o próprio módulo de comparabilidade
   * confronta esses atributos entre o
   * imóvel avaliando e as amostras.
   *
   * O catálogo apenas disponibiliza a
   * característica para tratamento.
   * Nenhum coeficiente é definido
   * automaticamente pelo PERITUS.
   */

  {
    codigo: "QUARTOS",
    nome: "Quartos",
    tiposImovel: RESIDENCIAIS,
  },

  {
    codigo: "SUITES",
    nome: "Suítes",
    tiposImovel: RESIDENCIAIS,
  },

  {
    codigo: "BANHEIROS",
    nome: "Banheiros",
    tiposImovel: RESIDENCIAIS,
  },

  {
    codigo: "VAGAS",
    nome: "Vagas de garagem",
    tiposImovel: [
      "APARTAMENTO",
      "CASA",
      "SOBRADO",
      "SALA_COMERCIAL",
    ],
  },

  {
    codigo: "PADRAO_CONSTRUTIVO",
    nome: "Padrão construtivo",
    tiposImovel: EDIFICADOS,
  },

  {
    codigo: "CONSERVACAO",
    nome: "Estado de conservação",
    tiposImovel: EDIFICADOS,
  },

  {
    codigo: "ANDAR",
    nome: "Andar",
    tiposImovel: [
      "APARTAMENTO",
      "SALA_COMERCIAL",
    ],
  },

  {
    codigo: "IDADE_APARENTE",
    nome: "Idade aparente",
    tiposImovel: EDIFICADOS,
  },

  /*
   * =========================================================
   * TERRENOS / IMÓVEIS RURAIS
   * =========================================================
   */

  {
    codigo: "TOPOGRAFIA",
    nome: "Topografia",
    tiposImovel: [
      "TERRENO",
      "RURAL",
    ],
  },

  {
    codigo: "TESTADA",
    nome: "Testada",
    tiposImovel: [
      "TERRENO",
      "RURAL",
    ],
  },

  {
    codigo: "PROFUNDIDADE",
    nome: "Profundidade",
    tiposImovel: [
      "TERRENO",
      "RURAL",
    ],
  },

  {
    codigo: "ESQUINA",
    nome: "Situação de esquina",
    tiposImovel: [
      "TERRENO",
      "CASA",
      "SOBRADO",
      "LOJA",
    ],
  },

  {
    codigo: "FORMA",
    nome: "Forma do terreno",
    tiposImovel: [
      "TERRENO",
      "RURAL",
    ],
  },
] as const satisfies readonly FatorHomogeneizacaoCatalogo[];

export function obterFatoresHomogeneizacaoPorTipo(
  tipoImovel?: string | null,
) {
  if (!tipoImovel?.trim()) {
    return CATALOGO_FATORES_HOMOGENEIZACAO;
  }

  const tipo =
    tipoImovel
      .trim()
      .toUpperCase();

  return CATALOGO_FATORES_HOMOGENEIZACAO.filter(
    (fator) =>
      fator.tiposImovel.some(
        (tipoPermitido) =>
          tipoPermitido === tipo,
      ),
  );
}

export function obterFatorHomogeneizacaoPorCodigo(
  codigo?: string | null,
) {
  if (!codigo?.trim()) {
    return null;
  }

  return (
    CATALOGO_FATORES_HOMOGENEIZACAO.find(
      (fator) =>
        fator.codigo ===
        codigo
          .trim()
          .toUpperCase(),
    ) ?? null
  );
}