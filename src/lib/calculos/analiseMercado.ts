import {
  calcularEstatisticas,
  type ResultadoEstatistico,
} from "@/lib/calculos/estatistica";

import {
  sanearAmostrasIntervaloPercentual,
  type AmostraAceitaIntervaloPercentual,
  type AmostraExcluidaIntervaloPercentual,
  type ResultadoSaneamentoIntervaloPercentual,
  type ValorAmostral,
} from "@/lib/calculos/saneamento";

type ValorDecimal = {
  toString(): string;
};

export type AmostraPesquisaMercado = {
  id: string;

  valorHomogeneizado:
    | number
    | ValorDecimal
    | null
    | undefined;
};

export type AmostraIgnorada = {
  id: string;
  motivo: string;
};

export type ResultadoAnaliseMercado = {
  percentualExcluido: number;
  necessitaNovaColeta: boolean;
  motivoBloqueio: string | null;
  quantidadeCadastrada: number;
  quantidadeValida: number;
  quantidadeIgnorada: number;

  quantidadeInicial: number;
  quantidadeFinal: number;
  quantidadeExcluida: number;

  houveSaneamento: boolean;

  valorUnitarioAdotado: number | null;

  estatisticasIniciais: ResultadoEstatistico;
  estatisticasSaneadas: ResultadoEstatistico;

  amostrasValidas: ValorAmostral[];

  amostrasAceitas:
    AmostraAceitaIntervaloPercentual[];

  amostrasExcluidas:
    AmostraExcluidaIntervaloPercentual[];

  amostrasIgnoradas: AmostraIgnorada[];

  iteracoes: [];

  saneamento:
    ResultadoSaneamentoIntervaloPercentual;
};

function converterParaNumero(
  valor:
    | number
    | ValorDecimal
    | null
    | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return null;
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(valor.toString());

  if (!Number.isFinite(numero)) {
    return null;
  }

  return numero;
}

function obterAmostrasValidas(
  amostras: AmostraPesquisaMercado[],
) {
  const amostrasValidas:
    ValorAmostral[] = [];

  const amostrasIgnoradas:
    AmostraIgnorada[] = [];

  const idsEncontrados =
    new Set<string>();

  for (const amostra of amostras) {
    if (!amostra.id) {
      amostrasIgnoradas.push({
        id: "",
        motivo:
          "A amostra não possui identificador válido.",
      });

      continue;
    }

    if (
      idsEncontrados.has(
        amostra.id,
      )
    ) {
      amostrasIgnoradas.push({
        id: amostra.id,
        motivo:
          "A amostra possui identificador duplicado.",
      });

      continue;
    }

    idsEncontrados.add(
      amostra.id,
    );

    const valorHomogeneizado =
      converterParaNumero(
        amostra.valorHomogeneizado,
      );

    if (
      valorHomogeneizado === null
    ) {
      amostrasIgnoradas.push({
        id: amostra.id,
        motivo:
          "O valor homogeneizado não foi informado ou não é numérico.",
      });

      continue;
    }

    if (
      valorHomogeneizado <= 0
    ) {
      amostrasIgnoradas.push({
        id: amostra.id,
        motivo:
          "O valor homogeneizado deve ser maior que zero.",
      });

      continue;
    }

    amostrasValidas.push({
      id: amostra.id,
      valor: valorHomogeneizado,
    });
  }

  return {
    amostrasValidas,
    amostrasIgnoradas,
  };
}

export function analisarPesquisaMercado(
  amostras:
    AmostraPesquisaMercado[],
  casasDecimais = 2,
): ResultadoAnaliseMercado {
  const {
    amostrasValidas,
    amostrasIgnoradas,
  } = obterAmostrasValidas(
    amostras,
  );

  const estatisticasIniciais =
    calcularEstatisticas(
      amostrasValidas.map(
        (amostra) =>
          amostra.valor,
      ),
      casasDecimais,
    );

  /*
   * Motor padrão do Método Comparativo.
   *
   * Procedimento:
   *
   * média aritmética inicial
   * → limite inferior -20%
   * → limite superior +20%
   * → exclusão das amostras fora da faixa
   * → nova média com as amostras restantes
   * → média final / valor unitário adotado
   */
  const saneamento =
    sanearAmostrasIntervaloPercentual(
      amostrasValidas,
      20,
      casasDecimais,
    );

  return {
    quantidadeCadastrada:
      amostras.length,

    percentualExcluido: saneamento.percentualExcluido,
    necessitaNovaColeta: saneamento.necessitaNovaColeta,
    motivoBloqueio: saneamento.motivoBloqueio,

    quantidadeValida:
      amostrasValidas.length,

    quantidadeIgnorada:
      amostrasIgnoradas.length,

    quantidadeInicial:
      saneamento.quantidadeInicial,

    quantidadeFinal:
      saneamento.quantidadeFinal,

    quantidadeExcluida:
      saneamento.quantidadeExcluida,

    houveSaneamento:
      saneamento.houveSaneamento,

    valorUnitarioAdotado:
      saneamento.valorUnitarioAdotado,

    estatisticasIniciais,

    estatisticasSaneadas:
      saneamento.estatisticasSaneadas,

    amostrasValidas,

    amostrasAceitas:
      saneamento.amostrasAceitas,

    amostrasExcluidas:
      saneamento.amostrasExcluidas,

    amostrasIgnoradas,

    /*
     * Mantido temporariamente por compatibilidade
     * estrutural com partes antigas do sistema.
     *
     * O saneamento por intervalo percentual
     * não utiliza iterações sucessivas como
     * o antigo critério de Chauvenet.
     */
    iteracoes: [],

    saneamento,
  };
}
