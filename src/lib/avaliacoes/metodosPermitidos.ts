export const METODO_COMPARATIVO =
  "Método comparativo direto de dados de mercado";

export const METODO_EVOLUTIVO =
  "Método evolutivo";

export const METODO_INVOLUTIVO =
  "Método involutivo";

export const METODO_QUANTIFICACAO_CUSTO =
  "Método da quantificação do custo";

export const METODO_RENDA =
  "Método da capitalização da renda";

export const METODO_MISTO =
  "Método misto";

export type MetodoAvaliacao =
  | typeof METODO_COMPARATIVO
  | typeof METODO_EVOLUTIVO
  | typeof METODO_INVOLUTIVO
  | typeof METODO_QUANTIFICACAO_CUSTO
  | typeof METODO_RENDA
  | typeof METODO_MISTO;

export type OpcaoMetodoAvaliacao = {
  value: MetodoAvaliacao;
  label: string;
  recomendado?: boolean;
};

export const CATALOGO_METODOS = {
  comparativo: {
    value: METODO_COMPARATIVO,
    label:
      "Método Comparativo Direto de Dados de Mercado",
  },

  evolutivo: {
    value: METODO_EVOLUTIVO,
    label:
      "Método Evolutivo",
  },

  involutivo: {
    value: METODO_INVOLUTIVO,
    label:
      "Método Involutivo",
  },

  quantificacaoCusto: {
    value:
      METODO_QUANTIFICACAO_CUSTO,

    label:
      "Método da Quantificação do Custo",
  },

  renda: {
    value: METODO_RENDA,
    label:
      "Método da Capitalização da Renda",
  },

  misto: {
    value: METODO_MISTO,
    label:
      "Método Misto",
  },
} as const satisfies Record<
  string,
  OpcaoMetodoAvaliacao
>;

const matrizMetodos: Record<
  string,
  OpcaoMetodoAvaliacao[]
> = {
  APARTAMENTO: [
    {
      ...CATALOGO_METODOS.comparativo,
      recomendado: true,
    },

    CATALOGO_METODOS.quantificacaoCusto,

    CATALOGO_METODOS.renda,
  ],

  CASA: [
    {
      ...CATALOGO_METODOS.comparativo,
      recomendado: true,
    },

    CATALOGO_METODOS.evolutivo,

    CATALOGO_METODOS.quantificacaoCusto,

    CATALOGO_METODOS.misto,
  ],

  SOBRADO: [
    {
      ...CATALOGO_METODOS.comparativo,
      recomendado: true,
    },

    CATALOGO_METODOS.evolutivo,

    CATALOGO_METODOS.quantificacaoCusto,

    CATALOGO_METODOS.misto,
  ],

  TERRENO: [
    {
      ...CATALOGO_METODOS.comparativo,
      recomendado: true,
    },

    CATALOGO_METODOS.involutivo,
  ],

  SALA_COMERCIAL: [
    {
      ...CATALOGO_METODOS.comparativo,
      recomendado: true,
    },

    CATALOGO_METODOS.quantificacaoCusto,

    CATALOGO_METODOS.renda,
  ],

  LOJA: [
    {
      ...CATALOGO_METODOS.comparativo,
      recomendado: true,
    },

    CATALOGO_METODOS.quantificacaoCusto,

    CATALOGO_METODOS.renda,
  ],

  GALPAO: [
    {
      ...CATALOGO_METODOS.comparativo,
      recomendado: true,
    },

    CATALOGO_METODOS.evolutivo,

    CATALOGO_METODOS.quantificacaoCusto,

    CATALOGO_METODOS.renda,

    CATALOGO_METODOS.misto,
  ],

  PREDIO: [
    CATALOGO_METODOS.comparativo,

    CATALOGO_METODOS.evolutivo,

    CATALOGO_METODOS.quantificacaoCusto,

    {
      ...CATALOGO_METODOS.renda,
      recomendado: true,
    },

    CATALOGO_METODOS.misto,
  ],

  RURAL: [
    {
      ...CATALOGO_METODOS.comparativo,
      recomendado: true,
    },

    CATALOGO_METODOS.evolutivo,

    CATALOGO_METODOS.quantificacaoCusto,

    CATALOGO_METODOS.renda,

    CATALOGO_METODOS.misto,
  ],

  OUTRO: [
    CATALOGO_METODOS.comparativo,

    CATALOGO_METODOS.evolutivo,

    CATALOGO_METODOS.involutivo,

    CATALOGO_METODOS.quantificacaoCusto,

    CATALOGO_METODOS.renda,

    CATALOGO_METODOS.misto,
  ],
};

const metodosComFluxoCompleto = new Set<MetodoAvaliacao>([
  METODO_COMPARATIVO,
  METODO_EVOLUTIVO,
  METODO_INVOLUTIVO,
  METODO_QUANTIFICACAO_CUSTO,
]);

export function obterMetodosPermitidos(
  tipoImovel?: string | null,
): OpcaoMetodoAvaliacao[] {
  if (!tipoImovel?.trim()) {
    return [];
  }

  const tipo =
    tipoImovel
      .trim()
      .toUpperCase();

  return (
    matrizMetodos[tipo] ??
    matrizMetodos.OUTRO
  ).filter((metodo) =>
    metodosComFluxoCompleto.has(metodo.value),
  ).map((metodo) => ({
    ...metodo,

    label: metodo.recomendado
      ? `${metodo.label} — recomendado`
      : metodo.label,
  }));
}

export function metodoPermitidoParaImovel(
  tipoImovel?: string | null,
  metodo?: string | null,
): boolean {
  if (
    !tipoImovel?.trim() ||
    !metodo?.trim()
  ) {
    return false;
  }

  return obterMetodosPermitidos(
    tipoImovel,
  ).some(
    (opcao) =>
      opcao.value === metodo,
  );
}
