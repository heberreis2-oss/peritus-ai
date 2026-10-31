import {
  calcularEstatisticas,
  type ResultadoEstatistico,
} from "@/lib/calculos/estatistica";

export type ValorAmostral = {
  id: string;
  valor: number;
};

export type AmostraSaneada = ValorAmostral & {
  indiceDesvio: number | null;
  limiteChauvenet: number | null;
};

export type AmostraExcluida = ValorAmostral & {
  indiceDesvio: number;
  limiteChauvenet: number;
  iteracao: number;
  mediaAntesExclusao: number;
  desvioPadraoAntesExclusao: number;
};

export type IteracaoSaneamento = {
  numero: number;
  quantidadeAntes: number;
  media: number;
  desvioPadrao: number;
  limiteChauvenet: number;
  maiorIndiceDesvio: number;
  amostraExcluidaId: string | null;
  amostraExcluidaValor: number | null;
};

export type ResultadoSaneamento = {
  quantidadeInicial: number;
  quantidadeFinal: number;
  quantidadeExcluida: number;
  houveSaneamento: boolean;
  valorUnitarioAdotado: number | null;
  estatisticasIniciais: ResultadoEstatistico;
  estatisticasSaneadas: ResultadoEstatistico;
  amostrasAceitas: AmostraSaneada[];
  amostrasExcluidas: AmostraExcluida[];
  iteracoes: IteracaoSaneamento[];
};

function arredondar(
  valor: number,
  casasDecimais = 6,
) {
  const fator = 10 ** casasDecimais;

  return (
    Math.round(
      (valor + Number.EPSILON) * fator,
    ) / fator
  );
}

function valorValido(valor: unknown): valor is number {
  return (
    typeof valor === "number" &&
    Number.isFinite(valor)
  );
}

function aproximarInversaNormal(
  probabilidade: number,
) {
  if (
    probabilidade <= 0 ||
    probabilidade >= 1
  ) {
    throw new Error(
      "A probabilidade deve estar entre 0 e 1.",
    );
  }

  const a1 = -39.6968302866538;
  const a2 = 220.946098424521;
  const a3 = -275.928510446969;
  const a4 = 138.357751867269;
  const a5 = -30.6647980661472;
  const a6 = 2.50662827745924;

  const b1 = -54.4760987982241;
  const b2 = 161.585836858041;
  const b3 = -155.698979859887;
  const b4 = 66.8013118877197;
  const b5 = -13.2806815528857;

  const c1 = -0.00778489400243029;
  const c2 = -0.322396458041136;
  const c3 = -2.40075827716184;
  const c4 = -2.54973253934373;
  const c5 = 4.37466414146497;
  const c6 = 2.93816398269878;

  const d1 = 0.00778469570904146;
  const d2 = 0.32246712907004;
  const d3 = 2.445134137143;
  const d4 = 3.75440866190742;

  const limiteInferior = 0.02425;
  const limiteSuperior =
    1 - limiteInferior;

  if (probabilidade < limiteInferior) {
    const q = Math.sqrt(
      -2 * Math.log(probabilidade),
    );

    return (
      (
        (
          (
            (
              (
                c1 * q +
                c2
              ) *
                q +
              c3
            ) *
              q +
            c4
          ) *
            q +
          c5
        ) *
          q +
        c6
      ) /
      (
        (
          (
            (
              d1 * q +
              d2
            ) *
              q +
            d3
          ) *
            q +
          d4
        ) *
          q +
        1
      )
    );
  }

  if (probabilidade <= limiteSuperior) {
    const q = probabilidade - 0.5;
    const r = q * q;

    return (
      (
        (
          (
            (
              (
                a1 * r +
                a2
              ) *
                r +
              a3
            ) *
              r +
            a4
          ) *
            r +
          a5
        ) *
          r +
        a6
      ) *
      q /
      (
        (
          (
            (
              (
                b1 * r +
                  b2
              ) *
                r +
              b3
            ) *
              r +
            b4
          ) *
            r +
          b5
        ) *
          r +
        1
      )
    );
  }

  const q = Math.sqrt(
    -2 * Math.log(1 - probabilidade),
  );

  return -(
    (
      (
        (
          (
            (
              c1 * q +
              c2
            ) *
              q +
            c3
          ) *
            q +
          c4
        ) *
          q +
        c5
      ) *
        q +
      c6
    ) /
    (
      (
        (
          (
            d1 * q +
              d2
          ) *
            q +
          d3
        ) *
          q +
        d4
      ) *
        q +
      1
    )
  );
}

export function calcularLimiteChauvenet(
  quantidade: number,
) {
  if (quantidade < 3) {
    return null;
  }

  const probabilidadeAcumulada =
    1 - 1 / (4 * quantidade);

  return aproximarInversaNormal(
    probabilidadeAcumulada,
  );
}

function calcularIndiceDesvio(
  valor: number,
  media: number,
  desvioPadrao: number,
) {
  if (desvioPadrao === 0) {
    return 0;
  }

  return (
    Math.abs(valor - media) /
    desvioPadrao
  );
}

function normalizarAmostras(
  amostras: ValorAmostral[],
) {
  const ids = new Set<string>();

  return amostras.filter((amostra) => {
    if (
      !amostra.id ||
      ids.has(amostra.id) ||
      !valorValido(amostra.valor)
    ) {
      return false;
    }

    ids.add(amostra.id);

    return true;
  });
}

export function sanearAmostrasChauvenet(
  amostrasRecebidas: ValorAmostral[],
  casasDecimais = 2,
): ResultadoSaneamento {
  const amostrasIniciais =
    normalizarAmostras(
      amostrasRecebidas,
    );

  const estatisticasIniciais =
    calcularEstatisticas(
      amostrasIniciais.map(
        (amostra) => amostra.valor,
      ),
      casasDecimais,
    );

  let amostrasEmAnalise = [
    ...amostrasIniciais,
  ];

  const amostrasExcluidas:
    AmostraExcluida[] = [];

  const iteracoes:
    IteracaoSaneamento[] = [];

  let numeroIteracao = 1;

  while (amostrasEmAnalise.length >= 3) {
    const valores =
      amostrasEmAnalise.map(
        (amostra) => amostra.valor,
      );

    const estatisticas =
      calcularEstatisticas(
        valores,
        10,
      );

    const media =
      estatisticas.media;

    const desvioPadrao =
      estatisticas.desvioPadraoAmostral;

    const limiteChauvenet =
      calcularLimiteChauvenet(
        amostrasEmAnalise.length,
      );

    if (
      media === null ||
      desvioPadrao === null ||
      limiteChauvenet === null ||
      desvioPadrao === 0
    ) {
      break;
    }

    const amostrasComIndice =
      amostrasEmAnalise.map(
        (amostra) => ({
          ...amostra,

          indiceDesvio:
            calcularIndiceDesvio(
              amostra.valor,
              media,
              desvioPadrao,
            ),
        }),
      );

    const maisDiscrepante =
      amostrasComIndice.reduce(
        (maior, atual) =>
          atual.indiceDesvio >
          maior.indiceDesvio
            ? atual
            : maior,
      );

    const deveExcluir =
      maisDiscrepante.indiceDesvio >
      limiteChauvenet;

    iteracoes.push({
      numero: numeroIteracao,
      quantidadeAntes:
        amostrasEmAnalise.length,

      media: arredondar(media),

      desvioPadrao: arredondar(
        desvioPadrao,
      ),

      limiteChauvenet: arredondar(
        limiteChauvenet,
      ),

      maiorIndiceDesvio: arredondar(
        maisDiscrepante.indiceDesvio,
      ),

      amostraExcluidaId:
        deveExcluir
          ? maisDiscrepante.id
          : null,

      amostraExcluidaValor:
        deveExcluir
          ? maisDiscrepante.valor
          : null,
    });

    if (!deveExcluir) {
      break;
    }

    amostrasExcluidas.push({
      id: maisDiscrepante.id,
      valor: maisDiscrepante.valor,

      indiceDesvio: arredondar(
        maisDiscrepante.indiceDesvio,
      ),

      limiteChauvenet: arredondar(
        limiteChauvenet,
      ),

      iteracao: numeroIteracao,

      mediaAntesExclusao:
        arredondar(media),

      desvioPadraoAntesExclusao:
        arredondar(desvioPadrao),
    });

    amostrasEmAnalise =
      amostrasEmAnalise.filter(
        (amostra) =>
          amostra.id !==
          maisDiscrepante.id,
      );

    numeroIteracao += 1;
  }

  const estatisticasSaneadas =
    calcularEstatisticas(
      amostrasEmAnalise.map(
        (amostra) => amostra.valor,
      ),
      casasDecimais,
    );

  const limiteFinal =
    calcularLimiteChauvenet(
      amostrasEmAnalise.length,
    );

  const mediaFinal =
    estatisticasSaneadas.media;

  const desvioPadraoFinal =
    estatisticasSaneadas
      .desvioPadraoAmostral;

  const amostrasAceitas:
    AmostraSaneada[] =
      amostrasEmAnalise.map(
        (amostra) => ({
          ...amostra,

          indiceDesvio:
            mediaFinal !== null &&
            desvioPadraoFinal !== null
              ? arredondar(
                  calcularIndiceDesvio(
                    amostra.valor,
                    mediaFinal,
                    desvioPadraoFinal,
                  ),
                )
              : null,

          limiteChauvenet:
            limiteFinal !== null
              ? arredondar(
                  limiteFinal,
                )
              : null,
        }),
      );

  return {
    quantidadeInicial:
      amostrasIniciais.length,

    quantidadeFinal:
      amostrasEmAnalise.length,

    quantidadeExcluida:
      amostrasExcluidas.length,

    houveSaneamento:
      amostrasExcluidas.length > 0,

    valorUnitarioAdotado:
      estatisticasSaneadas.media,

    estatisticasIniciais,
    estatisticasSaneadas,
    amostrasAceitas,
    amostrasExcluidas,
    iteracoes,
  };
}
/**
* ============================================================
* SANEAMENTO PELO INTERVALO DE TOLERÂNCIA DA MÉDIA
* ============================================================
*
* Procedimento adotado no motor padrão do Método Comparativo:
*
* 1. calcula a média aritmética inicial;
* 2. calcula limite inferior = média × (1 - tolerância);
* 3. calcula limite superior = média × (1 + tolerância);
* 4. elimina, em uma única etapa, as amostras fora do intervalo;
* 5. recalcula a média com as amostras restantes;
* 6. a nova média corresponde à média final.
*
* O percentual padrão é 20%.
*
* IMPORTANTE:
* Esta implementação é independente do critério de Chauvenet.
* O código de Chauvenet permanece preservado para compatibilidade
* até que todas as chamadas do sistema sejam migradas.
*/

export type AmostraAceitaIntervaloPercentual =
ValorAmostral & {
  dentroDoIntervalo: true;
};

export type AmostraExcluidaIntervaloPercentual =
ValorAmostral & {
  dentroDoIntervalo: false;
  motivo: string;
  mediaInicial: number;
  limiteInferior: number;
  limiteSuperior: number;
  percentualDiferencaMedia: number;
};

export type ResultadoSaneamentoIntervaloPercentual = {
percentualTolerancia: number;
percentualExcluido: number;
necessitaNovaColeta: boolean;
motivoBloqueio: string | null;

quantidadeInicial: number;
quantidadeFinal: number;
quantidadeExcluida: number;

houveSaneamento: boolean;

mediaInicial: number | null;
limiteInferior: number | null;
limiteSuperior: number | null;

mediaFinal: number | null;
valorUnitarioAdotado: number | null;

estatisticasIniciais: ResultadoEstatistico;
estatisticasSaneadas: ResultadoEstatistico;

amostrasAceitas: AmostraAceitaIntervaloPercentual[];
amostrasExcluidas: AmostraExcluidaIntervaloPercentual[];
};

function calcularPercentualDiferencaMedia(
valor: number,
media: number,
) {
if (media === 0) {
  return 0;
}

return (
  (Math.abs(valor - media) /
    Math.abs(media)) *
  100
);
}

export function sanearAmostrasIntervaloPercentual(
amostrasRecebidas: ValorAmostral[],
percentualTolerancia = 20,
casasDecimais = 2,
): ResultadoSaneamentoIntervaloPercentual {
if (
  !Number.isFinite(percentualTolerancia) ||
  percentualTolerancia < 0 ||
  percentualTolerancia > 100
) {
  throw new Error(
    "O percentual de tolerância deve estar entre 0% e 100%.",
  );
}

const amostrasIniciais =
  normalizarAmostras(amostrasRecebidas);

const estatisticasIniciais =
  calcularEstatisticas(
    amostrasIniciais.map(
      (amostra) => amostra.valor,
    ),
    casasDecimais,
  );

const mediaInicial =
  estatisticasIniciais.media;

if (mediaInicial === null) {
  const estatisticasSaneadas =
    calcularEstatisticas(
      [],
      casasDecimais,
    );

  return {
    percentualTolerancia,
    percentualExcluido: 0,
    necessitaNovaColeta: false,
    motivoBloqueio: null,

    quantidadeInicial:
      amostrasIniciais.length,

    quantidadeFinal: 0,
    quantidadeExcluida: 0,

    houveSaneamento: false,

    mediaInicial: null,
    limiteInferior: null,
    limiteSuperior: null,

    mediaFinal: null,
    valorUnitarioAdotado: null,

    estatisticasIniciais,
    estatisticasSaneadas,

    amostrasAceitas: [],
    amostrasExcluidas: [],
  };
}

const fatorTolerancia =
  percentualTolerancia / 100;

const limiteInferior =
  mediaInicial *
  (1 - fatorTolerancia);

const limiteSuperior =
  mediaInicial *
  (1 + fatorTolerancia);

const amostrasAceitas:
  AmostraAceitaIntervaloPercentual[] =
    [];

const amostrasExcluidas:
  AmostraExcluidaIntervaloPercentual[] =
    [];

for (const amostra of amostrasIniciais) {
  const abaixoDoLimite =
    amostra.valor < limiteInferior;

  const acimaDoLimite =
    amostra.valor > limiteSuperior;

  if (
    abaixoDoLimite ||
    acimaDoLimite
  ) {
    const percentualDiferencaMedia =
      calcularPercentualDiferencaMedia(
        amostra.valor,
        mediaInicial,
      );

    amostrasExcluidas.push({
      ...amostra,

      dentroDoIntervalo: false,

      mediaInicial:
        arredondar(
          mediaInicial,
          casasDecimais,
        ),

      limiteInferior:
        arredondar(
          limiteInferior,
          casasDecimais,
        ),

      limiteSuperior:
        arredondar(
          limiteSuperior,
          casasDecimais,
        ),

      percentualDiferencaMedia:
        arredondar(
          percentualDiferencaMedia,
          casasDecimais,
        ),

      motivo: abaixoDoLimite
        ? `Valor unitário abaixo do limite inferior de -${percentualTolerancia}%.`
        : `Valor unitário acima do limite superior de +${percentualTolerancia}%.`,
    });

    continue;
  }

  amostrasAceitas.push({
    ...amostra,
    dentroDoIntervalo: true,
  });
}

const estatisticasSaneadas =
  calcularEstatisticas(
    amostrasAceitas.map(
      (amostra) => amostra.valor,
    ),
    casasDecimais,
  );

const mediaFinal =
  estatisticasSaneadas.media;

// Curso de Avaliação de Imóveis, módulo 3, p. 68: mais de 60% exige nova coleta.
// Usar contagens exatas, sem arredondar o percentual antes da decisão.
const percentualExcluido = (amostrasExcluidas.length / amostrasIniciais.length) * 100;
const necessitaNovaColeta = amostrasExcluidas.length * 100 > amostrasIniciais.length * 60;
const motivoBloqueio = necessitaNovaColeta
  ? `O saneamento por ±${percentualTolerancia}% excluiu ${amostrasExcluidas.length} de ${amostrasIniciais.length} amostras válidas (${percentualExcluido.toLocaleString("pt-BR", { maximumFractionDigits: 4 })}%). A exclusão supera 60%. Realize uma nova coleta de dados antes de concluir a avaliação ou emitir o laudo.`
  : null;

return {
  percentualTolerancia,
  percentualExcluido,
  necessitaNovaColeta,
  motivoBloqueio,

  quantidadeInicial:
    amostrasIniciais.length,

  quantidadeFinal:
    amostrasAceitas.length,

  quantidadeExcluida:
    amostrasExcluidas.length,

  houveSaneamento:
    amostrasExcluidas.length > 0,

  mediaInicial:
    arredondar(
      mediaInicial,
      casasDecimais,
    ),

  limiteInferior:
    arredondar(
      limiteInferior,
      casasDecimais,
    ),

  limiteSuperior:
    arredondar(
      limiteSuperior,
      casasDecimais,
    ),

  mediaFinal:
    mediaFinal === null
      ? null
      : arredondar(
          mediaFinal,
          casasDecimais,
        ),

  valorUnitarioAdotado:
    necessitaNovaColeta || mediaFinal === null
      ? null
      : arredondar(
          mediaFinal,
          casasDecimais,
        ),

  estatisticasIniciais,
  estatisticasSaneadas,

  amostrasAceitas,
  amostrasExcluidas,
};
}
