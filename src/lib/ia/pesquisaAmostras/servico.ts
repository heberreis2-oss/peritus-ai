import { AMOSTRAS_SIMULADAS } from "./mock";
import { pesquisarAmostrasComOpenAi } from "./openai";
import { validarResultadoPesquisaAmostrasIa } from "./validacao";

import type {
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

  return "mock";
}

function validarRespostaDoProvedor(
  dados: unknown,
): ResultadoPesquisaAmostrasIa {
  const resultado =
    validarResultadoPesquisaAmostrasIa(
      dados,
    );

  if (!resultado.success) {
    console.error(
      "Resposta inválida do provedor da PERITUS IA:",
      resultado.error.flatten(),
    );

    return {
      sucesso: false,
      mensagem:
        "A PERITUS IA recebeu uma resposta inválida do provedor e bloqueou os dados por segurança.",
      candidatos: [],
    };
  }

  return resultado.data;
}

async function pesquisarComMock(
  imovel: ImovelReferenciaPesquisaIa,
): Promise<ResultadoPesquisaAmostrasIa> {
  /*
   * O mock permanece como provedor padrão.
   *
   * Nenhuma API externa é chamada.
   * Isso permite desenvolver e testar a PERITUS IA
   * sem consumir créditos.
   */

  void imovel;

  return validarRespostaDoProvedor({
    sucesso: true,
    mensagem:
      "Resultados simulados utilizados para desenvolvimento da PERITUS IA.",
    candidatos: AMOSTRAS_SIMULADAS,
  });
}

export async function pesquisarAmostrasIa(
  imovel: ImovelReferenciaPesquisaIa,
): Promise<ResultadoPesquisaAmostrasIa> {
  const provedor =
    obterProvedorPesquisaIa();

  if (provedor === "openai") {
    const resultadoOpenAi =
      await pesquisarAmostrasComOpenAi(
        imovel,
      );

    return validarRespostaDoProvedor(
      resultadoOpenAi,
    );
  }

  return pesquisarComMock(imovel);
}