import {
    calcularDesvioPadraoAmostral,
    calcularMedia,
  } from "@/lib/calculos/estatistica";
  
  import type {
    EntradaPrecisao,
    GrauClassificacao,
    ResultadoPrecisao,
  } from "./tipos";
  
  /*
   * Valores críticos da distribuição t de Student
   * para intervalo bilateral de confiança de 80%.
   *
   * alfa = 0,20
   * alfa/2 = 0,10
   * quantil utilizado = 0,90
   */
  const T_STUDENT_80: Record<number, number> = {
    1: 3.078,
    2: 1.886,
    3: 1.638,
    4: 1.533,
    5: 1.476,
    6: 1.44,
    7: 1.415,
    8: 1.397,
    9: 1.383,
    10: 1.372,
    11: 1.363,
    12: 1.356,
    13: 1.35,
    14: 1.345,
    15: 1.341,
    16: 1.337,
    17: 1.333,
    18: 1.33,
    19: 1.328,
    20: 1.325,
    21: 1.323,
    22: 1.321,
    23: 1.319,
    24: 1.318,
    25: 1.316,
    26: 1.315,
    27: 1.314,
    28: 1.313,
    29: 1.311,
    30: 1.31,
  };
  
  function arredondar(
    valor: number,
    casasDecimais = 2,
  ) {
    const fator =
      10 ** casasDecimais;
  
    return (
      Math.round(
        (valor + Number.EPSILON) *
          fator,
      ) / fator
    );
  }
  
  function obterTStudent80(
    grausLiberdade: number,
  ) {
    if (grausLiberdade <= 0) {
      return null;
    }
  
    if (grausLiberdade <= 30) {
      return (
        T_STUDENT_80[
          grausLiberdade
        ] ?? null
      );
    }
  
    /*
     * Para amostras maiores, a distribuição t
     * converge para a normal.
     *
     * 1,2816 corresponde aproximadamente ao
     * quantil 0,90 da normal padrão.
     */
    return 1.2816;
  }
  
  function classificarAmplitude(
    amplitudePercentual: number,
  ): GrauClassificacao | null {
    if (amplitudePercentual <= 30) {
      return "Grau III";
    }
  
    if (amplitudePercentual <= 40) {
      return "Grau II";
    }
  
    if (amplitudePercentual <= 50) {
      return "Grau I";
    }
  
    return null;
  }
  
  export function classificarPrecisao(
    entrada: EntradaPrecisao,
  ): ResultadoPrecisao {
    const nivelConfiancaPercentual =
      entrada.nivelConfiancaPercentual ??
      80;
  
    /*
     * Esta primeira versão foi construída
     * especificamente para o intervalo
     * bilateral de confiança de 80%.
     */
    if (
      nivelConfiancaPercentual !== 80
    ) {
      return {
        classificavel: false,
        grau: null,
        nivelConfiancaPercentual,
        limiteInferior: null,
        limiteSuperior: null,
        amplitudeAbsoluta: null,
        amplitudePercentual: null,
        justificativa:
          "A classificação automática de precisão está configurada para intervalo de confiança bilateral de 80%.",
      };
    }
  
    const valores =
      entrada.valores.filter(
        (valor) =>
          Number.isFinite(valor) &&
          valor > 0,
      );
  
    if (valores.length < 2) {
      return {
        classificavel: false,
        grau: null,
        nivelConfiancaPercentual,
        limiteInferior: null,
        limiteSuperior: null,
        amplitudeAbsoluta: null,
        amplitudePercentual: null,
        justificativa:
          "São necessários pelo menos dois valores válidos para calcular o intervalo de confiança.",
      };
    }
  
    const media =
      calcularMedia(valores);
  
    const desvioPadrao =
      calcularDesvioPadraoAmostral(
        valores,
      );
  
    if (
      media === null ||
      media <= 0 ||
      desvioPadrao === null
    ) {
      return {
        classificavel: false,
        grau: null,
        nivelConfiancaPercentual,
        limiteInferior: null,
        limiteSuperior: null,
        amplitudeAbsoluta: null,
        amplitudePercentual: null,
        justificativa:
          "Não foi possível calcular média e desvio-padrão válidos para a amostra.",
      };
    }
  
    const grausLiberdade =
      valores.length - 1;
  
    const tStudent =
      obterTStudent80(
        grausLiberdade,
      );
  
    if (tStudent === null) {
      return {
        classificavel: false,
        grau: null,
        nivelConfiancaPercentual,
        limiteInferior: null,
        limiteSuperior: null,
        amplitudeAbsoluta: null,
        amplitudePercentual: null,
        justificativa:
          "Não foi possível determinar o valor crítico da distribuição t de Student.",
      };
    }
  
    const erroPadrao =
      desvioPadrao /
      Math.sqrt(valores.length);
  
    const margemErro =
      tStudent * erroPadrao;
  
    const limiteInferior =
      media - margemErro;
  
    const limiteSuperior =
      media + margemErro;
  
    const amplitudeAbsoluta =
      limiteSuperior -
      limiteInferior;
  
    /*
     * Amplitude relativa do intervalo em
     * relação à estimativa de tendência
     * central.
     */
    const amplitudePercentual =
      (amplitudeAbsoluta /
        media) *
      100;
  
    const grau =
      classificarAmplitude(
        amplitudePercentual,
      );
  
    const amplitudeFormatada =
      arredondar(
        amplitudePercentual,
        2,
      );
  
    return {
      classificavel:
        grau !== null,
  
      grau,
  
      nivelConfiancaPercentual,
  
      limiteInferior:
        arredondar(
          limiteInferior,
          2,
        ),
  
      limiteSuperior:
        arredondar(
          limiteSuperior,
          2,
        ),
  
      amplitudeAbsoluta:
        arredondar(
          amplitudeAbsoluta,
          2,
        ),
  
      amplitudePercentual:
        amplitudeFormatada,
  
      justificativa:
        grau !== null
          ? `A amplitude do intervalo de confiança de 80% foi de ${amplitudeFormatada.toLocaleString(
              "pt-BR",
              {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              },
            )}%, resultando em enquadramento ${grau}.`
          : `A amplitude do intervalo de confiança de 80% foi de ${amplitudeFormatada.toLocaleString(
              "pt-BR",
              {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              },
            )}%, superior ao limite de 50% para classificação quanto à precisão.`,
    };
  }