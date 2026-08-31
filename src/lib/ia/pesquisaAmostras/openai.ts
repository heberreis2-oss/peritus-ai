import type {
    ImovelReferenciaPesquisaIa,
    ResultadoPesquisaAmostrasIa,
  } from "./tipos";

  export async function pesquisarAmostrasComOpenAi(
    imovel: ImovelReferenciaPesquisaIa,
  ): Promise<ResultadoPesquisaAmostrasIa> {
    /*
     * PROVEDOR OPENAI - PREPARAÇÃO
     *
     * Esta função ainda NÃO chama a API da OpenAI.
     *
     * A ideia é deixar a arquitetura pronta para,
     * futuramente, integrar:
     *
     * OpenAI Responses API
     * + Web Search
     * + retorno estruturado de amostras
     *
     * Enquanto a integração real não estiver ativada,
     * este provedor retorna uma resposta controlada
     * e não consome nenhum crédito.
     */

    void imovel;

    return {
      sucesso: false,
      mensagem:
        "O provedor OpenAI ainda não está ativado. A PERITUS IA permanece em modo de desenvolvimento.",
      candidatos: [],
    };
  }
