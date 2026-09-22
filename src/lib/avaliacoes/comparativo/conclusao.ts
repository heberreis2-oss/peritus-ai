export type EntradaConclusaoComparativo = {
    valorUnitario: number | null;
    areaImovel: number | null;
  };
  
  export type ResultadoConclusaoComparativo = {
    valorUnitario: number | null;
    areaImovel: number | null;
  
    valorCalculado: number | null;
  
    memoriaCalculo: string | null;
  
    conclusaoTecnica: string | null;
  
    alertas: {
      codigo: string;
      severidade:
        | "informativo"
        | "atencao"
        | "critico";
      mensagem: string;
    }[];
  };
  
  function arredondar(
    valor: number,
    casasDecimais = 2,
  ): number {
    const fator =
      10 ** casasDecimais;
  
    return (
      Math.round(
        (valor + Number.EPSILON) *
          fator,
      ) / fator
    );
  }
  
  function formatarNumero(
    valor: number,
    casasDecimais = 2,
  ): string {
    return new Intl.NumberFormat(
      "pt-BR",
      {
        minimumFractionDigits:
          casasDecimais,
        maximumFractionDigits:
          casasDecimais,
      },
    ).format(valor);
  }
  
  function formatarMoeda(
    valor: number,
  ): string {
    return new Intl.NumberFormat(
      "pt-BR",
      {
        style: "currency",
        currency: "BRL",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      },
    ).format(valor);
  }
  
  export function calcularConclusaoComparativo({
    valorUnitario,
    areaImovel,
  }: EntradaConclusaoComparativo): ResultadoConclusaoComparativo {
    const alertas: ResultadoConclusaoComparativo["alertas"] =
      [];
  
    if (
      valorUnitario === null ||
      !Number.isFinite(
        valorUnitario,
      ) ||
      valorUnitario <= 0
    ) {
      alertas.push({
        codigo:
          "VALOR_UNITARIO_INVALIDO",
        severidade: "critico",
        mensagem:
          "Não foi possível calcular o valor do imóvel porque o valor unitário do tratamento comparativo é inválido.",
      });
    }
  
    if (
      areaImovel === null ||
      !Number.isFinite(
        areaImovel,
      ) ||
      areaImovel <= 0
    ) {
      alertas.push({
        codigo:
          "AREA_IMOVEL_INVALIDA",
        severidade: "critico",
        mensagem:
          "Não foi possível calcular o valor do imóvel porque a área adotada é inválida.",
      });
    }
  
    const possuiBloqueio =
      alertas.some(
        (alerta) =>
          alerta.severidade ===
          "critico",
      );
  
    if (possuiBloqueio) {
      return {
        valorUnitario,
        areaImovel,
        valorCalculado: null,
        memoriaCalculo: null,
        conclusaoTecnica: null,
        alertas,
      };
    }
  
    const valorCalculado =
      arredondar(
        valorUnitario! *
          areaImovel!,
        2,
      );
  
    const memoriaCalculo =
      [
        "MEMÓRIA DE CÁLCULO — MÉTODO COMPARATIVO DIRETO DE DADOS DE MERCADO",
        "",
        `Valor unitário adotado: ${formatarMoeda(
          valorUnitario!,
        )}/m²`,
        `Área considerada: ${formatarNumero(
          areaImovel!,
          2,
        )} m²`,
        "",
        "Cálculo:",
        `${formatarMoeda(
          valorUnitario!,
        )}/m² × ${formatarNumero(
          areaImovel!,
          2,
        )} m²`,
        "",
        `Valor calculado: ${formatarMoeda(
          valorCalculado,
        )}`,
      ].join("\n");
  
    const conclusaoTecnica =
      `Com base no tratamento dos dados de mercado e no valor unitário adotado de ${formatarMoeda(
        valorUnitario!,
      )}/m², aplicado à área considerada de ${formatarNumero(
        areaImovel!,
        2,
      )} m², resulta o valor calculado de ${formatarMoeda(
        valorCalculado,
      )} para o imóvel avaliando.`;
  
    return {
      valorUnitario,
      areaImovel,
      valorCalculado,
      memoriaCalculo,
      conclusaoTecnica,
      alertas,
    };
  }