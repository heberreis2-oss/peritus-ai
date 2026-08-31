import { AMOSTRAS_SIMULADAS } from "./mock";
import { pesquisarAmostrasComOpenAi } from "./openai";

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

  return {
    sucesso: true,
    mensagem:
      "Resultados simulados utilizados para desenvolvimento da PERITUS IA.",
    candidatos: AMOSTRAS_SIMULADAS,
  };
}

export async function pesquisarAmostrasIa(
  imovel: ImovelReferenciaPesquisaIa,
): Promise<ResultadoPesquisaAmostrasIa> {
  const provedor =
    obterProvedorPesquisaIa();

  if (provedor === "openai") {
    return pesquisarAmostrasComOpenAi(
      imovel,
    );
  }

  return pesquisarComMock(imovel);
}
