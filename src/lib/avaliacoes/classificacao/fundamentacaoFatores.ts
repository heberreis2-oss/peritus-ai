import type {
    AmostraClassificacao,
    EntradaFundamentacaoFatores,
    GrauClassificacao,
    ResultadoCriterioFundamentacao,
    ResultadoFundamentacao,
  } from "./tipos";
  
  function textoPreenchido(
    valor: string | null | undefined,
  ) {
    return Boolean(valor?.trim());
  }
  
  function numeroPositivo(
    valor: number | null | undefined,
  ): valor is number {
    return (
      typeof valor === "number" &&
      Number.isFinite(valor) &&
      valor > 0
    );
  }
  
  function calcularProdutoFatores(
    amostra: AmostraClassificacao,
  ) {
    const fatorOferta =
      numeroPositivo(amostra.fatorOferta)
        ? amostra.fatorOferta
        : 1;
  
    const fatores =
      amostra.fatoresHomogeneizacao ?? [];
  
    let produto = fatorOferta;
  
    for (const fator of fatores) {
      if (!numeroPositivo(fator.valor)) {
        return null;
      }
  
      produto *= fator.valor;
    }
  
    return produto;
  }
  
  function classificarCaracterizacao(
    entrada: EntradaFundamentacaoFatores,
  ): ResultadoCriterioFundamentacao {
    if (
      entrada
        .caracterizacaoCompletaTodosFatores
    ) {
      return {
        codigo: "CARACTERIZACAO_AVALIANDO",
        nome:
          "Caracterização do imóvel avaliando",
        grau: "Grau III",
        pontos: 3,
        atendido: true,
        justificativa:
          "O imóvel avaliando possui caracterização completa para todos os fatores analisados.",
      };
    }
  
    if (
      entrada
        .caracterizacaoCompletaFatoresUtilizados
    ) {
      return {
        codigo: "CARACTERIZACAO_AVALIANDO",
        nome:
          "Caracterização do imóvel avaliando",
        grau: "Grau II",
        pontos: 2,
        atendido: true,
        justificativa:
          "O imóvel avaliando possui caracterização completa para os fatores efetivamente utilizados no tratamento.",
      };
    }
  
    return {
      codigo: "CARACTERIZACAO_AVALIANDO",
      nome:
        "Caracterização do imóvel avaliando",
      grau: "Grau I",
      pontos: 1,
      atendido: true,
      justificativa:
        "Não foi comprovada caracterização suficiente para enquadramento nos níveis superiores; o critério permanece no nível mínimo.",
    };
  }
  
  function classificarQuantidadeDados(
    quantidade: number,
  ): ResultadoCriterioFundamentacao {
    if (quantidade >= 12) {
      return {
        codigo: "QUANTIDADE_DADOS",
        nome:
          "Quantidade de dados de mercado efetivamente utilizados",
        grau: "Grau III",
        pontos: 3,
        atendido: true,
        justificativa:
          `Foram utilizados ${quantidade} dados de mercado.`,
      };
    }
  
    if (quantidade >= 5) {
      return {
        codigo: "QUANTIDADE_DADOS",
        nome:
          "Quantidade de dados de mercado efetivamente utilizados",
        grau: "Grau II",
        pontos: 2,
        atendido: true,
        justificativa:
          `Foram utilizados ${quantidade} dados de mercado.`,
      };
    }
  
    if (quantidade >= 3) {
      return {
        codigo: "QUANTIDADE_DADOS",
        nome:
          "Quantidade de dados de mercado efetivamente utilizados",
        grau: "Grau I",
        pontos: 1,
        atendido: true,
        justificativa:
          `Foram utilizados ${quantidade} dados de mercado.`,
      };
    }
  
    return {
      codigo: "QUANTIDADE_DADOS",
      nome:
        "Quantidade de dados de mercado efetivamente utilizados",
      grau: null,
      pontos: 0,
      atendido: false,
      justificativa:
        `Foram utilizados apenas ${quantidade} dados de mercado; quantidade insuficiente para o enquadramento mínimo.`,
    };
  }
  
  function possuiIdentificacaoBasica(
    amostra: AmostraClassificacao,
  ) {
    return (
      textoPreenchido(amostra.fonte) &&
      textoPreenchido(amostra.endereco) &&
      textoPreenchido(amostra.bairro) &&
      textoPreenchido(amostra.cidade) &&
      textoPreenchido(amostra.estado) &&
      numeroPositivo(amostra.area) &&
      numeroPositivo(amostra.valorOferta)
    );
  }
  
  function possuiCaracteristicasAnalisadas(
    amostra: AmostraClassificacao,
  ) {
    return (
      possuiIdentificacaoBasica(amostra) &&
      textoPreenchido(amostra.tipoImovel) &&
      numeroPositivo(
        amostra.valorMetroQuadrado,
      )
    );
  }
  
  function classificarIdentificacaoDados(
    entrada: EntradaFundamentacaoFatores,
  ): ResultadoCriterioFundamentacao {
    const { amostras } = entrada;
  
    if (amostras.length === 0) {
      return {
        codigo: "IDENTIFICACAO_DADOS",
        nome:
          "Identificação dos dados de mercado",
        grau: null,
        pontos: 0,
        atendido: false,
        justificativa:
          "Não existem dados de mercado para verificar a identificação das amostras.",
      };
    }
  
    const todasComIdentificacaoBasica =
      amostras.every(
        possuiIdentificacaoBasica,
      );
  
    if (!todasComIdentificacaoBasica) {
      return {
        codigo: "IDENTIFICACAO_DADOS",
        nome:
          "Identificação dos dados de mercado",
        grau: null,
        pontos: 0,
        atendido: false,
        justificativa:
          "Uma ou mais amostras não possuem identificação mínima suficiente para comprovação automática do requisito.",
      };
    }
  
    const todasComCaracteristicas =
      amostras.every(
        possuiCaracteristicasAnalisadas,
      );
  
    const possuiFotos =
      entrada.possuiFotosTodasAmostras ===
      true;
  
    if (
      todasComCaracteristicas &&
      possuiFotos
    ) {
      return {
        codigo: "IDENTIFICACAO_DADOS",
        nome:
          "Identificação dos dados de mercado",
        grau: "Grau III",
        pontos: 3,
        atendido: true,
        justificativa:
          "Todas as amostras possuem identificação, características analisadas e comprovação de registro fotográfico.",
      };
    }
  
    if (todasComCaracteristicas) {
      return {
        codigo: "IDENTIFICACAO_DADOS",
        nome:
          "Identificação dos dados de mercado",
        grau: "Grau II",
        pontos: 2,
        atendido: true,
        justificativa:
          "Todas as amostras possuem identificação e características analisadas. O Grau III não foi comprovado automaticamente porque não há comprovação de fotografia para todas as amostras.",
      };
    }
  
    return {
      codigo: "IDENTIFICACAO_DADOS",
      nome:
        "Identificação dos dados de mercado",
      grau: "Grau I",
      pontos: 1,
      atendido: true,
      justificativa:
        "As amostras possuem identificação básica suficiente para o nível mínimo, mas não foram comprovados os requisitos adicionais dos níveis superiores.",
    };
  }
  
  function todosDentroIntervalo(
    valores: number[],
    minimo: number,
    maximo: number,
  ) {
    return valores.every(
      (valor) =>
        valor >= minimo &&
        valor <= maximo,
    );
  }
  
  function classificarAjusteFatores(
    amostras: AmostraClassificacao[],
  ): ResultadoCriterioFundamentacao {
    if (amostras.length === 0) {
      return {
        codigo: "AJUSTE_FATORES",
        nome:
          "Intervalo de ajuste dos fatores",
        grau: null,
        pontos: 0,
        atendido: false,
        justificativa:
          "Não existem amostras para verificar o ajuste conjunto dos fatores.",
      };
    }
  
    const produtos =
      amostras.map(
        calcularProdutoFatores,
      );
  
    if (
      produtos.some(
        (produto) =>
          produto === null,
      )
    ) {
      return {
        codigo: "AJUSTE_FATORES",
        nome:
          "Intervalo de ajuste dos fatores",
        grau: null,
        pontos: 0,
        atendido: false,
        justificativa:
          "Um ou mais fatores possuem valor inválido, impossibilitando verificar o ajuste conjunto.",
      };
    }
  
    const valores =
      produtos as number[];
  
    /*
     * Com menos de cinco dados, o intervalo
     * de ajuste deve permanecer entre
     * 0,80 e 1,25.
     */
    if (amostras.length < 5) {
      if (
        todosDentroIntervalo(
          valores,
          0.8,
          1.25,
        )
      ) {
        return {
          codigo: "AJUSTE_FATORES",
          nome:
            "Intervalo de ajuste dos fatores",
          grau: "Grau III",
          pontos: 3,
          atendido: true,
          justificativa:
            "Todas as amostras apresentam ajuste conjunto entre 0,80 e 1,25.",
        };
      }
  
      return {
        codigo: "AJUSTE_FATORES",
        nome:
          "Intervalo de ajuste dos fatores",
        grau: null,
        pontos: 0,
        atendido: false,
        justificativa:
          "Com menos de cinco dados, uma ou mais amostras ficaram fora do intervalo de ajuste entre 0,80 e 1,25.",
      };
    }
  
    if (
      todosDentroIntervalo(
        valores,
        0.8,
        1.25,
      )
    ) {
      return {
        codigo: "AJUSTE_FATORES",
        nome:
          "Intervalo de ajuste dos fatores",
        grau: "Grau III",
        pontos: 3,
        atendido: true,
        justificativa:
          "Todas as amostras apresentam ajuste conjunto entre 0,80 e 1,25.",
      };
    }
  
    if (
      todosDentroIntervalo(
        valores,
        0.5,
        2,
      )
    ) {
      return {
        codigo: "AJUSTE_FATORES",
        nome:
          "Intervalo de ajuste dos fatores",
        grau: "Grau II",
        pontos: 2,
        atendido: true,
        justificativa:
          "Todas as amostras apresentam ajuste conjunto entre 0,50 e 2,00.",
      };
    }
  
    if (
      todosDentroIntervalo(
        valores,
        0.4,
        2.5,
      )
    ) {
      return {
        codigo: "AJUSTE_FATORES",
        nome:
          "Intervalo de ajuste dos fatores",
        grau: "Grau I",
        pontos: 1,
        atendido: true,
        justificativa:
          "Todas as amostras apresentam ajuste conjunto entre 0,40 e 2,50.",
      };
    }
  
    return {
      codigo: "AJUSTE_FATORES",
      nome:
        "Intervalo de ajuste dos fatores",
      grau: null,
      pontos: 0,
      atendido: false,
      justificativa:
        "Uma ou mais amostras apresentam ajuste conjunto fora do intervalo admissível para o enquadramento mínimo.",
    };
  }
  
  function possuiGrauMinimo(
    criterio:
      ResultadoCriterioFundamentacao,
    minimo: GrauClassificacao,
  ) {
    const ordem: Record<
      GrauClassificacao,
      number
    > = {
      "Grau I": 1,
      "Grau II": 2,
      "Grau III": 3,
    };
  
    if (!criterio.grau) {
      return false;
    }
  
    return (
      ordem[criterio.grau] >=
      ordem[minimo]
    );
  }
  
  export function classificarFundamentacaoFatores(
    entrada: EntradaFundamentacaoFatores,
  ): ResultadoFundamentacao {
    const criterios = [
      classificarCaracterizacao(
        entrada,
      ),
  
      classificarQuantidadeDados(
        entrada.amostras.length,
      ),
  
      classificarIdentificacaoDados(
        entrada,
      ),
  
      classificarAjusteFatores(
        entrada.amostras,
      ),
    ];
  
    const pontuacaoTotal =
      criterios.reduce(
        (total, criterio) =>
          total + criterio.pontos,
        0,
      );
  
    const [
      caracterizacao,
      quantidadeDados,
      identificacao,
      ajusteFatores,
    ] = criterios;
  
    /*
     * Requisitos adicionais do Grau III.
     *
     * Eles precisam estar explicitamente
     * comprovados pelo sistema.
     *
     * undefined NÃO é tratado como true.
     */
    const requisitosAdicionaisGrauIII =
      entrada.laudoCompleto === true &&
      entrada.enderecosFontesCompletos ===
        true &&
      entrada
        .valorAdotadoCoincideEstimativaCentral ===
        true;
  
    const atendeGrauIII =
      pontuacaoTotal >= 10 &&
      possuiGrauMinimo(
        quantidadeDados,
        "Grau III",
      ) &&
      possuiGrauMinimo(
        ajusteFatores,
        "Grau III",
      ) &&
      possuiGrauMinimo(
        caracterizacao,
        "Grau II",
      ) &&
      possuiGrauMinimo(
        identificacao,
        "Grau II",
      ) &&
      requisitosAdicionaisGrauIII;
  
    const atendeGrauII =
      pontuacaoTotal >= 6 &&
      possuiGrauMinimo(
        quantidadeDados,
        "Grau II",
      ) &&
      possuiGrauMinimo(
        ajusteFatores,
        "Grau II",
      ) &&
      possuiGrauMinimo(
        caracterizacao,
        "Grau I",
      ) &&
      possuiGrauMinimo(
        identificacao,
        "Grau I",
      );
  
    const atendeGrauI =
      pontuacaoTotal >= 4 &&
      criterios.every(
        (criterio) =>
          possuiGrauMinimo(
            criterio,
            "Grau I",
          ),
      );
  
    let grau:
      | GrauClassificacao
      | null = null;
  
    if (atendeGrauIII) {
      grau = "Grau III";
    } else if (atendeGrauII) {
      grau = "Grau II";
    } else if (atendeGrauI) {
      grau = "Grau I";
    }
  
    const observacoes: string[] =
      [];
  
    if (
      entrada.possuiFotosTodasAmostras !==
      true
    ) {
      observacoes.push(
        "O PERITUS ainda não possui comprovação automática de fotografias vinculadas às amostras de mercado; por isso esse requisito não pode ser presumido.",
      );
    }
  
    /*
     * Explica por que o Grau III foi
     * bloqueado quando algum requisito
     * adicional ainda não foi comprovado.
     */
    if (
      entrada.laudoCompleto !== true
    ) {
      observacoes.push(
        "O requisito adicional de laudo completo necessário ao Grau III ainda não foi comprovado.",
      );
    }
  
    if (
      entrada.enderecosFontesCompletos !==
      true
    ) {
      observacoes.push(
        "A apresentação completa dos endereços e fontes dos dados de mercado necessária ao Grau III ainda não foi comprovada.",
      );
    }
  
    if (
      entrada
        .valorAdotadoCoincideEstimativaCentral !==
      true
    ) {
      observacoes.push(
        "A coincidência entre o valor adotado e a estimativa pontual de tendência central necessária ao Grau III ainda não foi comprovada.",
      );
    }
  
    if (!grau) {
      observacoes.push(
        "Os requisitos mínimos necessários para enquadramento em Grau I não foram integralmente comprovados.",
      );
    }
  
    return {
      classificavel: grau !== null,
  
      grau,
  
      pontuacaoTotal,
  
      criterios,
  
      observacoes,
    };
  }