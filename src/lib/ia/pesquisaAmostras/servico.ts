import { pesquisarAmostrasComOpenAi } from "./openai";

import {
  validarResultadoPesquisaAmostrasIa,
  validarResultadoProvedorPesquisaAmostrasIa,
} from "./validacao";

import type {
  ContextoPesquisaAmostrasIa,
  DadosAmostraEncontradaIa,
  ImovelReferenciaPesquisaIa,
  ResultadoPesquisaAmostrasIa,
} from "./tipos";

function gerarIdTemporario(): string {
  return crypto.randomUUID();
}

function gerarDataColeta(): string {
  const agora = new Date();

  const dia = String(
    agora.getDate(),
  ).padStart(2, "0");

  const mes = String(
    agora.getMonth() + 1,
  ).padStart(2, "0");

  const ano = agora.getFullYear();

  return `${dia}/${mes}/${ano}`;
}

function prepararCandidatosParaPeritus(
  candidatos: DadosAmostraEncontradaIa[],
  imovel: ImovelReferenciaPesquisaIa,
) {
  const dataColeta = gerarDataColeta();

  const normalizar = (valor?: string | null) =>
    valor?.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toUpperCase() ?? "";

  const areaReferencia = imovel.areaPrivativa ?? imovel.areaConstruida ?? imovel.areaTerreno;

  const pontuar = (candidato: DadosAmostraEncontradaIa) => {
    if (normalizar(candidato.tipoImovel) !== normalizar(imovel.tipo)) return null;
    if (normalizar(candidato.cidade) !== normalizar(imovel.cidade)) return null;
    if (normalizar(candidato.estado) !== normalizar(imovel.estado)) return null;
    try {
      const url = new URL(candidato.url);
      if (url.hostname.includes("google.") || url.pathname === "/") return null;
    } catch { return null; }

    const area = candidato.areaPrivativa ?? candidato.areaConstruida ?? candidato.areaTerreno;
    if (!area || !areaReferencia) return null;
    if (!candidato.valorOferta || candidato.valorOferta <= 0) return null;
    const diferencaArea = Math.abs(area - areaReferencia) / areaReferencia;
    if (diferencaArea > 0.35) return null;
    if (imovel.quartos != null && candidato.quartos != null && Math.abs(candidato.quartos - imovel.quartos) > 1) return null;
    if (imovel.banheiros != null && candidato.banheiros != null && Math.abs(candidato.banheiros - imovel.banheiros) > 1) return null;

    let pontos = 100 - diferencaArea * 100;
    pontos -= normalizar(candidato.bairro) === normalizar(imovel.bairro) ? 0 : 15;
    let caracteristicasExatas = 0;
    for (const campo of ["quartos", "suites", "banheiros", "vagas"] as const) {
      const referencia = imovel[campo];
      const valor = candidato[campo];
      if (referencia == null || valor == null) pontos -= 5;
      else if (valor === referencia) caracteristicasExatas += 1;
      else pontos -= Math.abs(valor - referencia) * (campo === "vagas" ? 12 : 15);
    }
    if (caracteristicasExatas === 4) pontos += 25;
    if (diferencaArea <= 0.2) pontos += 10;
    return pontos;
  };

  const classificados = candidatos
    .map((candidato) => ({ candidato, pontos: pontuar(candidato) }))
    .filter((item): item is { candidato: DadosAmostraEncontradaIa; pontos: number } =>
      item.pontos !== null && item.pontos >= 60,
    )
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, 5);

  return classificados.map(({ candidato, pontos }) => ({
    ...candidato,
    compatibilidade: pontos >= 80 ? "Alta" as const : "Média" as const,

    /*
     * Estes campos são controlados pelo PERITUS.
     *
     * O provedor externo não participa da geração
     * do identificador nem da data de coleta.
     */
    id: gerarIdTemporario(),
    dataColeta,
  }));
}

function prepararRespostaDoProvedor(
  dados: unknown,
  imovel: ImovelReferenciaPesquisaIa,
): ResultadoPesquisaAmostrasIa {
  /*
   * Primeira barreira:
   *
   * valida exclusivamente os dados que um provedor
   * externo tem permissão para fornecer.
   */
  const resultadoProvedor =
    validarResultadoProvedorPesquisaAmostrasIa(
      dados,
    );

  if (!resultadoProvedor.success) {
    console.error(
      "Resposta inválida do provedor da PERITUS IA:",
      resultadoProvedor.error.flatten(),
    );

    return {
      sucesso: false,
      mensagem:
        "A PERITUS IA recebeu uma resposta inválida do provedor e bloqueou os dados por segurança.",
      candidatos: [],
    };
  }

  /*
   * Depois da validação externa, o PERITUS adiciona
   * seus próprios campos internos.
   */
  const candidatosPreparados =
    prepararCandidatosParaPeritus(
      resultadoProvedor.data.candidatos,
      imovel,
    );

  const respostaPreparada = {
    sucesso:
      resultadoProvedor.data.sucesso,

    mensagem:
      resultadoProvedor.data.candidatos.length > 0 && candidatosPreparados.length === 0
        ? "A pesquisa foi concluída, mas os imóveis encontrados não atingiram os critérios mínimos de compatibilidade e foram descartados."
        : resultadoProvedor.data.mensagem,

    candidatos:
      candidatosPreparados,
  };

  /*
   * Segunda barreira:
   *
   * valida o objeto já preparado internamente antes
   * de permitir que ele chegue à interface.
   */
  const resultadoInterno =
    validarResultadoPesquisaAmostrasIa(
      respostaPreparada,
    );

  if (!resultadoInterno.success) {
    console.error(
      "Resposta interna inválida da PERITUS IA:",
      resultadoInterno.error.flatten(),
    );

    return {
      sucesso: false,
      mensagem:
        "A PERITUS IA não conseguiu preparar os candidatos encontrados com segurança.",
      candidatos: [],
    };
  }

  return resultadoInterno.data;
}

export async function pesquisarAmostrasIa(
  imovel: ImovelReferenciaPesquisaIa,
  contexto: ContextoPesquisaAmostrasIa,
): Promise<ResultadoPesquisaAmostrasIa> {
  const resultadoOpenAi =
    await pesquisarAmostrasComOpenAi(
      imovel,
      contexto,
    );

  return prepararRespostaDoProvedor(
    resultadoOpenAi,
    imovel,
  );
}
