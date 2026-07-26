export type ResultadoEstatistico = {
    quantidade: number;
    menorValor: number | null;
    maiorValor: number | null;
    amplitude: number | null;
    media: number | null;
    mediana: number | null;
    varianciaAmostral: number | null;
    desvioPadraoAmostral: number | null;
    coeficienteVariacao: number | null;
  };
  
  function arredondar(
    valor: number,
    casasDecimais = 2,
  ) {
    const fator = 10 ** casasDecimais;
  
    return (
      Math.round(
        (valor + Number.EPSILON) * fator,
      ) / fator
    );
  }
  
  function valorNumericoValido(
    valor: unknown,
  ): valor is number {
    return (
      typeof valor === "number" &&
      Number.isFinite(valor)
    );
  }
  
  export function limparValoresEstatisticos(
    valores: Array<number | null | undefined>,
  ) {
    return valores.filter(
      valorNumericoValido,
    );
  }
  
  export function calcularMedia(
    valores: number[],
  ) {
    if (valores.length === 0) {
      return null;
    }
  
    const soma = valores.reduce(
      (acumulador, valor) =>
        acumulador + valor,
      0,
    );
  
    return soma / valores.length;
  }
  
  export function calcularMediana(
    valores: number[],
  ) {
    if (valores.length === 0) {
      return null;
    }
  
    const valoresOrdenados = [
      ...valores,
    ].sort((a, b) => a - b);
  
    const meio = Math.floor(
      valoresOrdenados.length / 2,
    );
  
    if (
      valoresOrdenados.length % 2 !== 0
    ) {
      return valoresOrdenados[meio];
    }
  
    const valorAnterior =
      valoresOrdenados[meio - 1];
  
    const valorPosterior =
      valoresOrdenados[meio];
  
    return (
      valorAnterior + valorPosterior
    ) / 2;
  }
  
  export function calcularVarianciaAmostral(
    valores: number[],
  ) {
    if (valores.length < 2) {
      return null;
    }
  
    const media = calcularMedia(valores);
  
    if (media === null) {
      return null;
    }
  
    const somaQuadrados = valores.reduce(
      (acumulador, valor) => {
        const diferenca = valor - media;
  
        return (
          acumulador +
          diferenca ** 2
        );
      },
      0,
    );
  
    return (
      somaQuadrados /
      (valores.length - 1)
    );
  }
  
  export function calcularDesvioPadraoAmostral(
    valores: number[],
  ) {
    const variancia =
      calcularVarianciaAmostral(valores);
  
    if (variancia === null) {
      return null;
    }
  
    return Math.sqrt(variancia);
  }
  
  export function calcularCoeficienteVariacao(
    valores: number[],
  ) {
    const media = calcularMedia(valores);
  
    const desvioPadrao =
      calcularDesvioPadraoAmostral(
        valores,
      );
  
    if (
      media === null ||
      desvioPadrao === null ||
      media === 0
    ) {
      return null;
    }
  
    return (
      desvioPadrao / Math.abs(media)
    ) * 100;
  }
  
  export function calcularEstatisticas(
    valoresRecebidos: Array<
      number | null | undefined
    >,
    casasDecimais = 2,
  ): ResultadoEstatistico {
    const valores =
      limparValoresEstatisticos(
        valoresRecebidos,
      );
  
    if (valores.length === 0) {
      return {
        quantidade: 0,
        menorValor: null,
        maiorValor: null,
        amplitude: null,
        media: null,
        mediana: null,
        varianciaAmostral: null,
        desvioPadraoAmostral: null,
        coeficienteVariacao: null,
      };
    }
  
    const menorValor = Math.min(
      ...valores,
    );
  
    const maiorValor = Math.max(
      ...valores,
    );
  
    const media = calcularMedia(valores);
  
    const mediana =
      calcularMediana(valores);
  
    const varianciaAmostral =
      calcularVarianciaAmostral(
        valores,
      );
  
    const desvioPadraoAmostral =
      calcularDesvioPadraoAmostral(
        valores,
      );
  
    const coeficienteVariacao =
      calcularCoeficienteVariacao(
        valores,
      );
  
    return {
      quantidade: valores.length,
  
      menorValor: arredondar(
        menorValor,
        casasDecimais,
      ),
  
      maiorValor: arredondar(
        maiorValor,
        casasDecimais,
      ),
  
      amplitude: arredondar(
        maiorValor - menorValor,
        casasDecimais,
      ),
  
      media:
        media === null
          ? null
          : arredondar(
              media,
              casasDecimais,
            ),
  
      mediana:
        mediana === null
          ? null
          : arredondar(
              mediana,
              casasDecimais,
            ),
  
      varianciaAmostral:
        varianciaAmostral === null
          ? null
          : arredondar(
              varianciaAmostral,
              casasDecimais,
            ),
  
      desvioPadraoAmostral:
        desvioPadraoAmostral === null
          ? null
          : arredondar(
              desvioPadraoAmostral,
              casasDecimais,
            ),
  
      coeficienteVariacao:
        coeficienteVariacao === null
          ? null
          : arredondar(
              coeficienteVariacao,
              casasDecimais,
            ),
    };
  }