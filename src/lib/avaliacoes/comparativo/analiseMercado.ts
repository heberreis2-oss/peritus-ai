import {
  calcularEstatisticas,
  type ResultadoEstatistico,
} from "./estatistica";
  
import {
  sanearAmostrasChauvenet,
  type AmostraExcluida,
  type AmostraSaneada,
  type IteracaoSaneamento,
  type ResultadoSaneamento,
  type ValorAmostral,
} from "./saneamento";
  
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
    amostrasAceitas: AmostraSaneada[];
    amostrasExcluidas: AmostraExcluida[];
    amostrasIgnoradas: AmostraIgnorada[];
  
    iteracoes: IteracaoSaneamento[];
  
    saneamento: ResultadoSaneamento;
  };
  
  function converterParaNumero(
    valor:
      | number
      | ValorDecimal
      | null
      | undefined,
  ): number | null {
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
    const amostrasValidas: ValorAmostral[] =
      [];
  
    const amostrasIgnoradas: AmostraIgnorada[] =
      [];
  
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
        valor:
          valorHomogeneizado,
      });
    }
  
    return {
      amostrasValidas,
      amostrasIgnoradas,
    };
  }
  
  export function analisarPesquisaMercado(
    amostras: AmostraPesquisaMercado[],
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
  
    const saneamento =
      sanearAmostrasChauvenet(
        amostrasValidas,
        casasDecimais,
      );
  
    return {
      quantidadeCadastrada:
        amostras.length,
  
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
  
      iteracoes:
        saneamento.iteracoes,
  
      saneamento,
    };
  }