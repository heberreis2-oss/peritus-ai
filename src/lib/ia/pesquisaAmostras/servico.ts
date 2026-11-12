import { AMOSTRAS_SIMULADAS } from "./mock";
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

type ProvedorPesquisaAmostrasIa =
  | "mock"
  | "openai";

function obterProvedorPesquisaIa(): ProvedorPesquisaAmostrasIa {
  const provedor =
    process.env.PERITUS_AI_PROVIDER
      ?.trim()
      .toLowerCase();

  if (provedor === "openai") {
    return "openai";
  }

  if (provedor === "mock") {
    return "mock";
  }

  if (process.env.NODE_ENV === "production") {
    return "openai";
  }

  return "mock";
}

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
) {
  const dataColeta = gerarDataColeta();

  return candidatos.map((candidato) => ({
    ...candidato,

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
  const respostaPreparada = {
    sucesso:
      resultadoProvedor.data.sucesso,

    mensagem:
      resultadoProvedor.data.mensagem,

    candidatos:
      prepararCandidatosParaPeritus(
        resultadoProvedor.data.candidatos,
      ),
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

async function pesquisarComMock(
  imovel: ImovelReferenciaPesquisaIa,
  contexto: ContextoPesquisaAmostrasIa,
): Promise<ResultadoPesquisaAmostrasIa> {
  /*
   * O mock permanece como provedor padrão.
   *
   * Nenhuma API externa é chamada.
   * Isso permite desenvolver e testar a PERITUS IA
   * sem consumir créditos.
   */

  void imovel;
  void contexto;

  return prepararRespostaDoProvedor({
    sucesso: true,
    mensagem:
      "Resultados simulados utilizados para desenvolvimento da PERITUS IA.",
    candidatos: AMOSTRAS_SIMULADAS,
  });
}

export async function pesquisarAmostrasIa(
  imovel: ImovelReferenciaPesquisaIa,
  contexto: ContextoPesquisaAmostrasIa,
): Promise<ResultadoPesquisaAmostrasIa> {
  const provedor =
    obterProvedorPesquisaIa();

  if (provedor === "openai") {
    const resultadoOpenAi =
      await pesquisarAmostrasComOpenAi(
        imovel,
        contexto,
      );

    return prepararRespostaDoProvedor(
      resultadoOpenAi,
    );
  }

  return pesquisarComMock(
    imovel,
    contexto,
  );
}
