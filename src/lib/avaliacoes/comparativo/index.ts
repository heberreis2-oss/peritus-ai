export {
  executarEngineComparativo,
} from "./engineComparativo";

export {
  calcularEstatisticas,
  calcularMedia,
  calcularMediana,
  calcularVarianciaAmostral,
  calcularDesvioPadraoAmostral,
  calcularCoeficienteVariacao,
  limparValoresEstatisticos,
} from "./estatistica";

export {
  analisarPesquisaMercado,
} from "./analiseMercado";

export {
  sanearAmostrasChauvenet,
  calcularLimiteChauvenet,
  sanearAmostrasIntervaloPercentual,
} from "./saneamento";

export {
  calcularConclusaoComparativo,
} from "./conclusao";

export {
  obterAreaAvaliavel,
} from "./areaAvaliavel";

export type {
  ResultadoEstatistico,
} from "./estatistica";

export type {
  ValorAmostral,
  AmostraSaneada,
  AmostraExcluida,
  IteracaoSaneamento,
  ResultadoSaneamento,
  AmostraAceitaIntervaloPercentual,
  AmostraExcluidaIntervaloPercentual,
  ResultadoSaneamentoIntervaloPercentual,
} from "./saneamento";

export type {
  EntradaConclusaoComparativo,
  ResultadoConclusaoComparativo,
} from "./conclusao";

export type {
  EntradaAreaAvaliavel,
  ResultadoAreaAvaliavel,
} from "./areaAvaliavel";

export type {
  AlertaComparativo,
  AmostraComparativoEntrada,
  AmostraComparativoValida,
  EstatisticaComparativo,
  ResultadoComparativo,
} from "./tipos";

export {
  justificativaTecnicaValida,
} from "./justificativaTecnica";
