import type {
  ImovelReferenciaPesquisaIa,
  ResultadoProvedorPesquisaAmostrasIa,
} from "./tipos";

export async function pesquisarAmostrasComOpenAi(
  imovel: ImovelReferenciaPesquisaIa,
): Promise<ResultadoProvedorPesquisaAmostrasIa> {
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
   * Importante:
   *
   * O provedor externo NÃO controla:
   *
   * - ID temporário
   * - data de coleta do PERITUS
   *
   * Esses campos serão acrescentados posteriormente
   * pela camada interna do PERITUS.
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