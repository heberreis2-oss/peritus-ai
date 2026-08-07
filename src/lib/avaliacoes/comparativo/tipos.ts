export type AmostraComparativoEntrada = {
  id: string;
  valorHomogeneizado?: number | null;
};

export type AmostraComparativoValida = {
  id: string;
  valorHomogeneizado: number;
};

export type EstatisticaComparativo = {
  quantidade: number;

  menorValor: number | null;

  maiorValor: number | null;

  media: number | null;

  mediana: number | null;

  desvioPadrao: number | null;

  coeficienteVariacao: number | null;
};

export type SeveridadeAlertaComparativo =
  | "informativo"
  | "atencao"
  | "critico";

export type AlertaComparativo = {
  codigo: string;

  severidade: SeveridadeAlertaComparativo;

  mensagem: string;
};

export type ResultadoComparativo = {
  /**
   * Quantidade total de amostras recebidas
   * pelo Engine Comparativo.
   */
  amostrasRecebidas: number;

  /**
   * Amostras que permaneceram válidas
   * após validação e saneamento.
   */
  amostrasValidas: AmostraComparativoValida[];

  /**
   * IDs das amostras ignoradas por não
   * possuírem valor homogeneizado válido.
   */
  amostrasIgnoradas: string[];

  /**
   * Estatística calculada sobre o conjunto
   * saneado de amostras.
   */
  estatistica: EstatisticaComparativo;

  /**
   * Valor unitário resultante do tratamento
   * estatístico das amostras.
   */
  valorUnitarioCalculado: number | null;

  /**
   * Alertas técnicos produzidos pelo Engine.
   */
  alertas: AlertaComparativo[];
};