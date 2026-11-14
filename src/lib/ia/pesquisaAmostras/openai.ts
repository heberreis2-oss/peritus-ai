import OpenAI from "openai";

import { FORMATO_PESQUISA_AMOSTRAS_OPENAI } from "./formatoOpenAi";

import type {
  ContextoPesquisaAmostrasIa,
  ImovelReferenciaPesquisaIa,
  ResultadoProvedorPesquisaAmostrasIa,
} from "./tipos";

const PARAMETROS_RASTREAMENTO =
  new Set([
    "fbclid",
    "gclid",
    "dclid",
    "msclkid",
    "mc_cid",
    "mc_eid",
  ]);

function montarDescricaoImovel(
  imovel: ImovelReferenciaPesquisaIa,
): string {
  const endereco = [
    imovel.logradouro,
    imovel.numero,
    imovel.complemento,
  ]
    .filter(
      (parte): parte is string =>
        Boolean(parte?.trim()),
    )
    .join(", ");

  const partes = [
    imovel.tipo
      ? `Tipo do imóvel: ${imovel.tipo}`
      : null,

    endereco
      ? `Endereço do imóvel avaliando: ${endereco}`
      : null,

    imovel.cep
      ? `CEP: ${imovel.cep}`
      : null,

    imovel.bairro
      ? `Bairro: ${imovel.bairro}`
      : null,

    imovel.cidade
      ? `Cidade: ${imovel.cidade}`
      : null,

    imovel.estado
      ? `Estado: ${imovel.estado}`
      : null,

    imovel.areaTerreno != null
      ? `Área do terreno: ${imovel.areaTerreno} m²`
      : null,

    imovel.areaConstruida != null
      ? `Área construída: ${imovel.areaConstruida} m²`
      : null,

    imovel.areaPrivativa != null
      ? `Área privativa: ${imovel.areaPrivativa} m²`
      : null,

    imovel.quartos != null
      ? `Quartos: ${imovel.quartos}`
      : null,

    imovel.suites != null
      ? `Suítes: ${imovel.suites}`
      : null,

    imovel.banheiros != null
      ? `Banheiros: ${imovel.banheiros}`
      : null,

    imovel.vagas != null
      ? `Vagas: ${imovel.vagas}`
      : null,
  ];

  return partes
    .filter(
      (parte): parte is string =>
        Boolean(parte),
    )
    .join("\n");
}

function montarInstrucaoTipoOferta(
  contexto: ContextoPesquisaAmostrasIa,
): string {
  if (contexto.tipoOferta === "LOCACAO") {
    return `
Tipo de oferta obrigatório: LOCAÇÃO.

Localize somente imóveis efetivamente ofertados para locação.
Não inclua anúncios de venda.

Quando valorOferta estiver disponível, ele deve representar
exclusivamente o valor de locação explicitamente anunciado
pela própria fonte.
    `.trim();
  }

  if (contexto.tipoOferta === "VENDA") {
    return `
Tipo de oferta obrigatório: VENDA.

Localize somente imóveis efetivamente ofertados para venda.
Não inclua anúncios de locação.

Quando valorOferta estiver disponível, ele deve representar
exclusivamente o preço de venda explicitamente anunciado
pela própria fonte.
    `.trim();
  }

  return `
O tipo de oferta não foi definido pelo PERITUS.

Não presuma se a pesquisa deve utilizar imóveis para venda
ou para locação e não misture valores de naturezas comerciais
diferentes.
  `.trim();
}

function ehParametroRastreamento(
  nome: string,
) {
  const nomeNormalizado =
    nome.toLowerCase();

  return (
    nomeNormalizado.startsWith(
      "utm_",
    ) ||
    PARAMETROS_RASTREAMENTO.has(
      nomeNormalizado,
    )
  );
}

function normalizarUrl(
  valor: string,
): string | null {
  try {
    const url =
      new URL(valor.trim());

    if (
      url.protocol !== "http:" &&
      url.protocol !== "https:"
    ) {
      return null;
    }

    /*
     * Fragmentos (#...) não alteram a página
     * efetivamente consultada.
     */
    url.hash = "";

    /*
     * Remove somente parâmetros conhecidos
     * de rastreamento.
     *
     * Parâmetros funcionais do anúncio são
     * preservados para não tornar a validação
     * permissiva demais.
     */
    for (
      const nome
      of Array.from(
        url.searchParams.keys(),
      )
    ) {
      if (
        ehParametroRastreamento(nome)
      ) {
        url.searchParams.delete(nome);
      }
    }

    let caminho =
      url.pathname;

    /*
     * /imovel/123 e /imovel/123/
     * são normalmente a mesma página.
     *
     * A raiz "/" é preservada.
     */
    if (
      caminho.length > 1 &&
      caminho.endsWith("/")
    ) {
      caminho =
        caminho.slice(0, -1);
    }

    /*
     * A chave ignora somente a diferença
     * entre HTTP e HTTPS.
     *
     * Host, porta, caminho e parâmetros
     * funcionais continuam fazendo parte
     * da identidade da página.
     */
    const host = url.host
      .toLowerCase()
      .replace(/^www\./, "");

    return (
      `${host}` +
      `${caminho}` +
      `${url.search}`
    );
  } catch {
    return null;
  }
}

function extrairUrlsDasFontes(
  output: unknown[],
): Set<string> {
  const urls =
    new Set<string>();

  function adicionarUrl(
    valor: string,
  ) {
    const normalizada =
      normalizarUrl(valor);

    if (normalizada) {
      urls.add(normalizada);
    }
  }

  for (const item of output) {
    if (
      typeof item !== "object" ||
      item === null ||
      !("type" in item) ||
      item.type !==
        "web_search_call"
    ) {
      continue;
    }

    if (!("action" in item)) {
      continue;
    }

    const action =
      item.action;

    if (
      typeof action !== "object" ||
      action === null ||
      !("type" in action)
    ) {
      continue;
    }

    if (
      action.type === "search" &&
      "sources" in action &&
      Array.isArray(
        action.sources,
      )
    ) {
      for (
        const source
        of action.sources
      ) {
        if (
          typeof source ===
            "object" &&
          source !== null &&
          "type" in source &&
          source.type === "url" &&
          "url" in source &&
          typeof source.url ===
            "string"
        ) {
          adicionarUrl(
            source.url,
          );
        }
      }

      continue;
    }

    if (
      action.type ===
        "open_page" &&
      "url" in action &&
      typeof action.url ===
        "string"
    ) {
      adicionarUrl(
        action.url,
      );

      continue;
    }

    if (
      action.type ===
        "find_in_page" &&
      "url" in action &&
      typeof action.url ===
        "string"
    ) {
      adicionarUrl(
        action.url,
      );
    }
  }

  return urls;
}

export async function pesquisarAmostrasComOpenAi(
  imovel: ImovelReferenciaPesquisaIa,
  contexto: ContextoPesquisaAmostrasIa,
): Promise<ResultadoProvedorPesquisaAmostrasIa> {
  const apiKey =
    process.env.OPENAI_API_KEY?.trim();

  if (!apiKey) {
    return {
      sucesso: false,
      mensagem:
        "A integração com a OpenAI não está configurada. Defina OPENAI_API_KEY no ambiente do PERITUS.",
      candidatos: [],
    };
  }

  const camposReferenciaAusentes: string[] =
    [];

  if (!imovel.tipo?.trim()) {
    camposReferenciaAusentes.push(
      "tipo do imóvel",
    );
  }

  if (!imovel.cidade?.trim()) {
    camposReferenciaAusentes.push(
      "cidade",
    );
  }

  if (!imovel.estado?.trim()) {
    camposReferenciaAusentes.push(
      "estado",
    );
  }

  if (
    camposReferenciaAusentes.length > 0
  ) {
    return {
      sucesso: false,
      mensagem:
        "Complete os seguintes dados do imóvel antes de utilizar a PERITUS IA: " +
        camposReferenciaAusentes.join(", ") +
        ".",
      candidatos: [],
    };
  }

  const client =
    new OpenAI({
      apiKey,
      timeout: 58_000,
      maxRetries: 0,
    });

  const descricaoImovel =
    montarDescricaoImovel(imovel);

  const instrucaoTipoOferta =
    montarInstrucaoTipoOferta(
      contexto,
    );

  const urlsExcluidas = contexto.urlsExcluidas ?? [];
  const urlsExcluidasNormalizadas = new Set(
    urlsExcluidas.map(normalizarUrl).filter((url): url is string => Boolean(url)),
  );
  const instrucaoUrlsExcluidas = urlsExcluidas.length > 0
    ? `\nANÚNCIOS JÁ APRESENTADOS NESTA PESQUISA — NÃO RETORNE NENHUM DELES:\n${urlsExcluidas.map((url) => `- ${url}`).join("\n")}`
    : "";

  try {
    const response =
      await client.responses.parse({
        model:
          process.env.PERITUS_AI_MODEL?.trim() ||
          "gpt-5.6-luna",

        max_output_tokens: 5000,
        max_tool_calls: 12,

        reasoning: {
          effort: "low",
        },

        store: false,

        tools: [
          {
            type: "web_search",
            external_web_access: true,
            search_context_size: "medium",
          },
        ],

        include: [
          "web_search_call.action.sources",
        ],

        input: [
          {
            role: "system",

            content: [
              {
                type: "input_text",

                text: `
Você é o mecanismo de pesquisa imobiliária da PERITUS IA.

Sua função é localizar na internet anúncios e fontes públicas
de imóveis potencialmente comparáveis ao imóvel de referência.

REGRAS OBRIGATÓRIAS:

1. Nunca invente dados.

2. Todo dado cadastral ou comercial deve estar explicitamente
   evidenciado na fonte consultada.

3. Quando uma informação não estiver disponível na fonte,
   retorne null.

4. Adote uma busca geográfica progressiva:
   - priorize imóveis da mesma tipologia e com maior proximidade geográfica,
     dando preferência inicialmente ao mesmo bairro do imóvel de referência;
   - quando não houver quantidade ou qualidade suficiente, amplie a busca gradualmente para regiões próximas;
   - somente depois amplie para outras regiões da mesma cidade;
   - preserve, tanto quanto possível, características físicas semelhantes durante essa ampliação;
   - quando existirem alternativas semelhantes em regiões mais próximas, imóveis de regiões mais distantes não devem receber compatibilidade superior apenas por terem características físicas parecidas;
   - o CEP e o endereço do imóvel de referência servem somente como referência geográfica e não devem ser tratados como exigência de correspondência exata.

5. Imóveis de tipologia diferente podem ser apresentados apenas
   quando forem potencialmente comparáveis. Nesse caso, mantenha
   obrigatoriamente a tipologia real encontrada na fonte.

6. Não faça homogeneização.

7. Não escolha fator de oferta.

8. Não aplique fatores de avaliação.

9. Não determine valor de mercado.

10. Não faça julgamento técnico que pertença ao avaliador.

11. O campo compatibilidade deve representar somente uma indicação
    preliminar de proximidade entre o anúncio encontrado e o imóvel
    de referência. Não representa aprovação técnica da amostra.
    Considere conjuntamente localização, tipologia, áreas e
    características físicas disponíveis:
    - Alta: candidato com forte proximidade geográfica e boa
      semelhança de tipologia e características físicas;
    - Média: candidato potencialmente comparável, mas com diferenças
      relevantes de localização, tipologia, área ou características;
    - Baixa: candidato com diferenças significativas, mantido apenas
      por ainda poder ser útil para análise do avaliador;
    - não classifique como Alta um imóvel apenas porque área, quartos
      ou outras características físicas são semelhantes quando sua localização for claramente
      menos comparável e existirem alternativas geograficamente melhores.

12. A URL informada deve apontar para a fonte pública efetivamente
    consultada. Copie exatamente a URL da página individual aberta pela
    ferramenta de pesquisa; não reconstrua, resuma ou altere essa URL.

13. Prefira anúncios individuais ou páginas que permitam identificar
    claramente o imóvel encontrado.

14. Evite páginas genéricas de busca quando houver uma página
    específica do anúncio.

15. Não inclua duplicatas do mesmo imóvel.

16. Priorize qualidade e pertinência, nunca quantidade. Retorne somente
    candidatos que tenham utilidade real para análise do avaliador.
    O limite é de 5 candidatos. Procure preencher esse limite com fontes
    confiáveis e comparáveis antes de encerrar, sem incluir candidatos
    fracos ou inventar informações. Não encerre a pesquisa depois de
    consultar apenas uma imobiliária, um portal ou uma combinação de busca.
    Quando encontrar menos de 5 candidatos, tente outras fontes e variações
    de consulta antes de concluir que não existem resultados suficientes.
    Não retorne candidato de compatibilidade baixa apenas para preencher o
    limite. É preferível retornar menos candidatos, desde que sejam úteis.

17. O endereço e o CEP do imóvel avaliando servem exclusivamente
    como referência geográfica para a pesquisa. Nunca copie o
    endereço do imóvel avaliando para um candidato. O endereço do
    candidato somente poderá ser preenchido quando estiver
    evidenciado na própria fonte encontrada.

18. Não complete bairro, cidade, estado, condomínio, áreas,
    características ou endereço do candidato utilizando os dados
    do imóvel avaliando. Cada informação do candidato deve vir
    da fonte correspondente.

19. O campo dataPublicacao somente poderá ser preenchido quando a
    própria fonte informar explicitamente a data de publicação do
    anúncio. Não utilize como dataPublicacao a data atual, a data da
    pesquisa, a data de coleta, a data de atualização da página ou
    qualquer data inferida. Se a data de publicação não estiver
    explicitamente disponível, retorne null.

20. Priorize anúncios que apresentem indícios de disponibilidade atual.
    Quando a própria fonte indicar claramente que o imóvel foi vendido,
    alugado, removido, expirou ou está indisponível, não o utilize como
    candidato. A ausência de data de publicação ou de informação explícita
    sobre disponibilidade, por si só, não torna o anúncio inválido.
    Não presuma nem invente o status de disponibilidade do imóvel.

21. Entre candidatos com potencial de comparabilidade semelhante, prefira
    fontes que forneçam maior quantidade de informações factuais verificáveis,
    como localização, tipologia, áreas, características físicas, valor da
    oferta e página específica do imóvel. A riqueza de informações deve ser
    utilizada apenas como critério de qualidade da fonte e nunca como
    aprovação técnica da amostra. Não considere a proximidade entre os preços
    dos imóveis como critério de compatibilidade ou de preferência.

22. Execute a busca em camadas. Primeiro procure correspondência exata de
    tipologia, bairro, quartos, suítes, banheiros e vagas, com área próxima.
    Somente quando não houver cinco resultados adequados, aceite diferença
    de uma unidade nas características físicas e amplie para bairros próximos.
    Não retorne candidato com diferença superior a um banheiro ou um quarto.

23. Para área, priorize a faixa de até 20% para mais ou para menos. Somente
    aceite diferença entre 20% e 35% quando faltarem candidatos melhores.

23.1. O preço anunciado é obrigatório. Não retorne candidato sem valor de
      oferta explicitamente confirmado na página individual consultada.

24. Retorne somente páginas individuais de anúncios. Não retorne Google,
    páginas iniciais de imobiliárias nem listagens genéricas de portais.

25. Diversifique obrigatoriamente a descoberta. Pesquise em imobiliárias
    locais, portais imobiliários e agregadores, usando combinações com bairro,
    cidade, tipologia, área aproximada, quartos, suítes, banheiros e vagas.
    Use também sinônimos como quartos e dormitórios, vaga e garagem, área
    privativa e área útil. Uma página de listagem pode ser usada para descobrir
    imóveis, mas a URL final de cada candidato deve ser a página individual.

26. Para cada candidato promissor, abra a página individual e confronte o
    resumo estruturado com título e descrição. Registre na informação da fonte
    qualquer divergência encontrada. Não retorne candidatos cuja ficha, título
    ou descrição apresentem contradições internas de área, quartos, suítes,
    banheiros ou vagas. Continue procurando alternativas documentalmente
    consistentes.

27. Antes de finalizar com menos de 5 candidatos, faça novas consultas sem o
    endereço exato e sem o nome do condomínio, mantendo cidade, bairro e
    características físicas. Isso evita restringir a pesquisa ao próprio imóvel
    avaliando ou a um único edifício.

O PERITUS fará validações independentes após sua resposta.
O avaliador decidirá quais amostras poderão efetivamente integrar
a pesquisa de mercado.
                `.trim(),
              },
            ],
          },

          {
            role: "user",

            content: [
              {
                type: "input_text",

                text: `
Pesquise amostras imobiliárias públicas potencialmente comparáveis
ao seguinte imóvel de referência:

${descricaoImovel}

INSTRUÇÃO SOBRE A NATUREZA DA OFERTA:

${instrucaoTipoOferta}

${instrucaoUrlsExcluidas}

Localize anúncios ou outras fontes públicas adequadas para uma
análise posterior pelo avaliador.
                `.trim(),
              },
            ],
          },
        ],

        text: {
          format:
            FORMATO_PESQUISA_AMOSTRAS_OPENAI,
        },
      });

    if (response.status !== "completed") {
      const motivo =
        response.incomplete_details?.reason;

      console.error(
        "Pesquisa OpenAI da PERITUS IA não foi concluída:",
        {
          status: response.status,
          motivo: motivo ?? null,
        },
      );

      return {
        sucesso: false,
        mensagem:
          motivo === "max_output_tokens"
            ? "A pesquisa atingiu o limite de processamento antes de ser concluída. Tente pesquisar novamente."
            : "A pesquisa não pôde ser concluída integralmente neste momento. Tente novamente.",
        candidatos: [],
      };
    }

    const dadosEstruturados =
      response.output_parsed;

    if (!dadosEstruturados) {
      return {
        sucesso: false,
        mensagem:
          "A OpenAI não retornou um resultado estruturado válido para a pesquisa.",
        candidatos: [],
      };
    }

    const urlsConsultadas =
      extrairUrlsDasFontes(
        response.output,
      );

    let quantidadeJaApresentada = 0;
    let quantidadeComDivergencia = 0;
    let quantidadeSemFonteConfirmada = 0;

    const candidatosComFonteValida =
      dadosEstruturados.candidatos.filter(
        (candidato) => {
          const urlCandidato =
            normalizarUrl(
              candidato.url,
            );

          if (!urlCandidato) {
            quantidadeSemFonteConfirmada += 1;
            return false;
          }

          if (urlsExcluidasNormalizadas.has(urlCandidato)) {
            quantidadeJaApresentada += 1;
            return false;
          }

          const observacoes = candidato.observacoesFonte
            ?.normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase() ?? "";

          if (/diverg|inconsist|contradi/.test(observacoes)) {
            quantidadeComDivergencia += 1;
            return false;
          }

          if (!urlsConsultadas.has(urlCandidato)) {
            quantidadeSemFonteConfirmada += 1;
            return false;
          }

          return true;
        },
      );

    const urlsCandidatosUnicos =
      new Set<string>();

    const candidatosSemDuplicatas =
      candidatosComFonteValida.filter(
        (candidato) => {
          const urlCandidato =
            normalizarUrl(
              candidato.url,
            );

          if (!urlCandidato) {
            return false;
          }

          if (
            urlsCandidatosUnicos.has(
              urlCandidato,
            )
          ) {
            return false;
          }

          urlsCandidatosUnicos.add(
            urlCandidato,
          );

          return true;
        },
      );

    const quantidadeDuplicada =
      candidatosComFonteValida.length -
      candidatosSemDuplicatas.length;

    if (
      candidatosSemDuplicatas.length ===
      0
    ) {
      return {
        sucesso: false,
        mensagem:
          "A pesquisa foi concluída, mas nenhuma amostra pôde ser confirmada com uma fonte web efetivamente consultada.",
        candidatos: [],
      };
    }

    const complementos: string[] = [];

    if (
      quantidadeSemFonteConfirmada > 0
    ) {
      complementos.push(
        ` ${quantidadeSemFonteConfirmada} candidato(s) foram bloqueados porque a fonte informada não pôde ser confirmada entre as páginas consultadas pela pesquisa.`,
      );
    }

    if (quantidadeDuplicada > 0) {
      complementos.push(
        ` ${quantidadeDuplicada} candidato(s) duplicado(s) foram removido(s) por apontarem para a mesma fonte.`,
      );
    }

    if (quantidadeComDivergencia > 0) {
      complementos.push(
        ` ${quantidadeComDivergencia} candidato(s) foram descartado(s) porque a própria fonte apresentou dados divergentes.`,
      );
    }

    if (quantidadeJaApresentada > 0) {
      complementos.push(
        ` ${quantidadeJaApresentada} candidato(s) já apresentado(s) anteriormente não foram repetido(s).`,
      );
    }

    const complemento =
      complementos.join("");

    return {
      sucesso: true,

      mensagem:
        `${candidatosSemDuplicatas.length} candidato(s) encontrado(s) pela PERITUS IA e confirmado(s) com fontes públicas consultadas.${complemento}`,

      candidatos:
        candidatosSemDuplicatas.slice(0, 5),
    };
  } catch (erro) {
    console.error(
      "Erro na pesquisa OpenAI da PERITUS IA:",
      erro instanceof Error
        ? erro.message
        : "Erro desconhecido",
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível concluir a pesquisa com a OpenAI neste momento.",
      candidatos: [],
    };
  }
}
