import { AMOSTRAS_SIMULADAS } from "./mock";

import type {
  ImovelReferenciaPesquisaIa,
  ResultadoPesquisaAmostrasIa,
} from "./tipos";

export async function pesquisarAmostrasIa(
  imovel: ImovelReferenciaPesquisaIa,
): Promise<ResultadoPesquisaAmostrasIa> {
  /*
   * ETAPA ATUAL:
   * funcionamento em modo mock.
   *
   * Nenhuma API externa é chamada aqui.
   * Isso permite desenvolver e testar toda
   * a arquitetura da PERITUS IA sem consumir créditos.
   */

  void imovel;

  return {
    sucesso: true,
    mensagem:
      "Resultados simulados utilizados para desenvolvimento da PERITUS IA.",
    candidatos: AMOSTRAS_SIMULADAS,
  };
}
