import { obterMetodosPermitidos } from "@/lib/avaliacoes/metodosPermitidos";
import { recomendarMetodo } from "./recomendarMetodo";

import type {
  EntradaEngineAvaliacao,
  MetodoAvaliacao,
  ResultadoEngineAvaliacao,
} from "./tipos";

export function executarEngineAvaliacao(
  entrada: EntradaEngineAvaliacao,
): ResultadoEngineAvaliacao {
  const tipoImovelInformado = Boolean(
    entrada.tipoImovel?.trim(),
  );

  const metodosPermitidos = obterMetodosPermitidos(
    entrada.tipoImovel,
  );

  const recomendacao = recomendarMetodo(entrada);

  const metodoRecomendadoEstaPermitido =
    recomendacao.metodo !== null &&
    metodosPermitidos.some(
      (metodo) =>
        metodo.value === recomendacao.metodo,
    );

  let metodoRecomendado: MetodoAvaliacao | null = null;

  if (
    metodoRecomendadoEstaPermitido &&
    recomendacao.metodo !== null
  ) {
    metodoRecomendado = recomendacao.metodo;
  } else {
    metodoRecomendado =
      metodosPermitidos[0]?.value ?? null;
  }

  const metodosAlternativos: MetodoAvaliacao[] =
    metodosPermitidos
      .map((metodo) => metodo.value)
      .filter(
        (metodo) =>
          metodo !== metodoRecomendado,
      );

  const alertas: ResultadoEngineAvaliacao["alertas"] =
    [];

  const bloqueios: ResultadoEngineAvaliacao["bloqueios"] =
    [];

  if (!tipoImovelInformado) {
    bloqueios.push({
      codigo: "TIPO_IMOVEL_NAO_INFORMADO",
      severidade: "critico",
      titulo: "Tipo do imóvel não informado",
      mensagem:
        "Informe o tipo do imóvel para que o PERITUS determine os métodos tecnicamente compatíveis.",
      campoRelacionado: "tipoImovel",
    });
  }

  if (
    tipoImovelInformado &&
    metodosPermitidos.length === 0
  ) {
    bloqueios.push({
      codigo: "NENHUM_METODO_COMPATIVEL",
      severidade: "critico",
      titulo: "Nenhum método compatível",
      mensagem:
        "Não foi encontrado um método de avaliação compatível com o tipo de imóvel informado.",
      campoRelacionado: "tipoImovel",
    });
  }

  if (
    recomendacao.metodo !== null &&
    !metodoRecomendadoEstaPermitido &&
    metodosPermitidos.length > 0
  ) {
    alertas.push({
      codigo: "RECOMENDACAO_AJUSTADA",
      severidade: "atencao",
      titulo: "Método recomendado ajustado",
      mensagem:
        "A recomendação inicial não pertence aos métodos permitidos para esta tipologia. O PERITUS selecionou uma alternativa tecnicamente compatível.",
    });
  }

  if (
    metodoRecomendado !== null &&
    metodosAlternativos.length > 0
  ) {
    alertas.push({
      codigo: "METODOS_ALTERNATIVOS_DISPONIVEIS",
      severidade: "informativo",
      titulo: "Métodos alternativos disponíveis",
      mensagem:
        "Existem outros métodos tecnicamente compatíveis que poderão ser utilizados mediante justificativa técnica.",
    });
  }

  const justificativaTecnica =
    metodoRecomendadoEstaPermitido
      ? recomendacao.justificativa
      : metodoRecomendado !== null
        ? "O método indicado foi selecionado entre as opções tecnicamente compatíveis com o tipo de imóvel informado. A confirmação definitiva dependerá das características do bem, da finalidade da avaliação e da disponibilidade de dados."
        : null;

  const nivelConfianca =
    bloqueios.length > 0
      ? "baixo"
      : metodoRecomendadoEstaPermitido
        ? recomendacao.nivelConfianca
        : "medio";

  return {
    metodosPermitidos,
    metodoRecomendado,
    metodosAlternativos,
    justificativa: justificativaTecnica,
    justificativaTecnica,
    alertas,
    bloqueios,
    nivelConfianca,
  };
}

export type {
  EntradaEngineAvaliacao,
  ResultadoEngineAvaliacao,
} from "./tipos";