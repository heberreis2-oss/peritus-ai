"use server";

import {
  analisarPesquisaMercado,
  calcularConclusaoComparativo,
  obterAreaAvaliavel,
} from "@/lib/avaliacoes/comparativo";

import {
  METODO_COMPARATIVO,
} from "@/lib/avaliacoes/metodosPermitidos";

import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import {
  sincronizarStatusAvaliacao,
} from "@/lib/avaliacoes/statusAvaliacao";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

type DecimalLike = {
  toString(): string;
};

type AmostraPesquisaFinalizacao = {
  id: string;
  fonte: string | null;
  dataColeta: Date | null;
  endereco: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
  tipoImovel: string | null;
  area: DecimalLike | number | null;
  valorOferta: DecimalLike | number | null;
  valorMetroQuadrado:
    | DecimalLike
    | number
    | null;
  valorHomogeneizado:
    | DecimalLike
    | number
    | null;
};

type PendenciaAmostra = {
  id: string;
  indice: number;
  pendencias: string[];
};

function converterDecimalParaNumero(
  valor:
    | number
    | DecimalLike
    | null
    | undefined,
): number | null {
  if (
    valor === null ||
    valor === undefined
  ) {
    return null;
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(valor.toString());

  if (!Number.isFinite(numero)) {
    return null;
  }

  return numero;
}

function textoPreenchido(
  valor:
    | string
    | null
    | undefined,
) {
  return Boolean(
    valor?.trim(),
  );
}

function dataValida(
  valor: Date | null,
) {
  return (
    valor instanceof Date &&
    Number.isFinite(
      valor.getTime(),
    )
  );
}

/*
 * Validação documental da amostra.
 *
 * Esta etapa NÃO faz saneamento
 * estatístico e NÃO decide coeficientes.
 * Ela apenas verifica se o elemento
 * possui dados mínimos para integrar
 * uma pesquisa comparativa concluída.
 */
function validarAmostraParaConclusao(
  amostra: AmostraPesquisaFinalizacao,
  indice: number,
): PendenciaAmostra | null {
  const pendencias: string[] = [];

  if (
    !textoPreenchido(
      amostra.fonte,
    )
  ) {
    pendencias.push(
      "fonte da informação",
    );
  }

  if (
    !dataValida(
      amostra.dataColeta,
    )
  ) {
    pendencias.push(
      "data da coleta",
    );
  }

  if (
    !textoPreenchido(
      amostra.tipoImovel,
    )
  ) {
    pendencias.push(
      "tipologia",
    );
  }

  if (
    !textoPreenchido(
      amostra.cidade,
    )
  ) {
    pendencias.push(
      "cidade",
    );
  }

  if (
    !textoPreenchido(
      amostra.estado,
    )
  ) {
    pendencias.push(
      "UF",
    );
  }

  const possuiLocalizacaoComplementar =
    textoPreenchido(
      amostra.bairro,
    ) ||
    textoPreenchido(
      amostra.endereco,
    );

  if (
    !possuiLocalizacaoComplementar
  ) {
    pendencias.push(
      "bairro ou endereço",
    );
  }

  const area =
    converterDecimalParaNumero(
      amostra.area,
    );

  if (
    area === null ||
    area <= 0
  ) {
    pendencias.push(
      "área válida",
    );
  }

  const valorOferta =
    converterDecimalParaNumero(
      amostra.valorOferta,
    );

  if (
    valorOferta === null ||
    valorOferta <= 0
  ) {
    pendencias.push(
      "valor da oferta válido",
    );
  }

  const valorMetroQuadrado =
    converterDecimalParaNumero(
      amostra.valorMetroQuadrado,
    );

  if (
    valorMetroQuadrado === null ||
    valorMetroQuadrado <= 0
  ) {
    pendencias.push(
      "valor por m² válido",
    );
  }

  const valorHomogeneizado =
    converterDecimalParaNumero(
      amostra.valorHomogeneizado,
    );

  if (
    valorHomogeneizado === null ||
    valorHomogeneizado <= 0
  ) {
    pendencias.push(
      "valor homogeneizado válido",
    );
  }

  if (
    pendencias.length === 0
  ) {
    return null;
  }

  return {
    id: amostra.id,
    indice,
    pendencias,
  };
}

function obterPendenciasAmostras(
  amostras:
    AmostraPesquisaFinalizacao[],
) {
  return amostras
    .map(
      (
        amostra,
        indice,
      ) =>
        validarAmostraParaConclusao(
          amostra,
          indice + 1,
        ),
    )
    .filter(
      (
        pendencia,
      ): pendencia is PendenciaAmostra =>
        pendencia !== null,
    );
}

function montarMensagemPendencias(
  pendencias:
    PendenciaAmostra[],
) {
  const limiteExibicao = 5;

  const linhas =
    pendencias
      .slice(
        0,
        limiteExibicao,
      )
      .map(
        (pendencia) =>
          `Amostra ${pendencia.indice}: ${pendencia.pendencias.join(
            ", ",
          )}.`,
      );

  const restantes =
    pendencias.length -
    linhas.length;

  if (restantes > 0) {
    linhas.push(
      `Há ainda ${restantes} amostra(s) com pendências.`,
    );
  }

  return (
    "A pesquisa não pode ser concluída porque existem amostras documentalmente incompletas. " +
    linhas.join(" ")
  );
}

function revalidarRotasFinalizacao(
  avaliacaoId: string,
  pesquisaId: string,
) {
  revalidatePath(
    `/avaliacoes/${avaliacaoId}`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/pesquisas`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/pesquisas/${pesquisaId}`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/resultado`,
  );

  revalidatePath(
    "/pesquisa-mercado",
  );

  revalidatePath("/");
}

async function exigirUsuarioAutenticado() {
  const usuario =
    await obterUsuarioSessao();

  if (!usuario) {
    throw new Error(
      "Usuário não autenticado.",
    );
  }

  return usuario;
}

export async function excluirPesquisaMercado(
  avaliacaoId: string,
  pesquisaId: string,
): Promise<void> {
  await exigirUsuarioAutenticado();
  const idAvaliacao =
    avaliacaoId.trim();

  const idPesquisa =
    pesquisaId.trim();

  if (!idAvaliacao) {
    throw new Error(
      "O identificador da avaliação não foi informado.",
    );
  }

  if (!idPesquisa) {
    throw new Error(
      "O identificador da pesquisa não foi informado.",
    );
  }

  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: idPesquisa,
        avaliacaoId: idAvaliacao,
      },

      select: {
        id: true,
        status: true,
      },
    });

  if (!pesquisa) {
    throw new Error(
      "Pesquisa de mercado não encontrada.",
    );
  }

  if (
    pesquisa.status ===
    "CANCELADA"
  ) {
    revalidarRotasFinalizacao(
      idAvaliacao,
      idPesquisa,
    );

    return;
  }

  await prisma.pesquisaMercado.update({
    where: {
      id: idPesquisa,
    },

    data: {
      status: "CANCELADA",
      principal: false,
    },
  });

  revalidarRotasFinalizacao(
    idAvaliacao,
    idPesquisa,
  );
}

export async function finalizarPesquisaMercado(
  avaliacaoId: string,
  pesquisaId: string,
): Promise<void> {
  await exigirUsuarioAutenticado();
  const idAvaliacao =
    avaliacaoId.trim();

  const idPesquisa =
    pesquisaId.trim();

  if (!idAvaliacao) {
    throw new Error(
      "O identificador da avaliação não foi informado.",
    );
  }

  if (!idPesquisa) {
    throw new Error(
      "O identificador da pesquisa não foi informado.",
    );
  }

  /*
   * Busca a pesquisa, suas amostras
   * e os dados necessários da avaliação.
   */
  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: idPesquisa,
        avaliacaoId: idAvaliacao,
      },

      select: {
        id: true,
        status: true,
        principal: true,

        amostras: {
          orderBy: {
            criadoEm: "asc",
          },

          select: {
            id: true,
            fonte: true,
            dataColeta: true,
            endereco: true,
            bairro: true,
            cidade: true,
            estado: true,
            tipoImovel: true,
            area: true,
            valorOferta: true,
            valorMetroQuadrado: true,
            valorHomogeneizado: true,
          },
        },

        avaliacao: {
          select: {
            id: true,
            metodoAvaliacao: true,

            imovel: {
              select: {
                id: true,
                tipo: true,
                areaTerreno: true,
                areaConstruida: true,
                areaPrivativa: true,
              },
            },
          },
        },
      },
    });

  if (!pesquisa) {
    throw new Error(
      "Pesquisa de mercado não encontrada.",
    );
  }

  if (
    pesquisa.status ===
    "CANCELADA"
  ) {
    throw new Error(
      "Uma pesquisa cancelada não pode ser finalizada.",
    );
  }

  if (
    pesquisa.amostras.length < 1
  ) {
    throw new Error(
      "Cadastre pelo menos uma amostra antes de finalizar a pesquisa.",
    );
  }

  if (!pesquisa.avaliacao) {
    throw new Error(
      "A avaliação vinculada à pesquisa não foi encontrada.",
    );
  }

  /*
   * Se a avaliação NÃO estiver usando
   * o Método Comparativo, preservamos
   * o comportamento existente.
   *
   * A validação documental abaixo é
   * específica para a pesquisa que
   * fundamenta diretamente o valor
   * pelo Método Comparativo.
   */
  const ehMetodoComparativo =
    pesquisa.avaliacao
      .metodoAvaliacao ===
    METODO_COMPARATIVO;

  if (!ehMetodoComparativo) {
    if (
      pesquisa.status !==
      "CONCLUIDA"
    ) {
      await prisma
        .pesquisaMercado
        .update({
          where: {
            id: pesquisa.id,
          },

          data: {
            status:
              "CONCLUIDA",
          },
        });
    }

    await sincronizarStatusAvaliacao(
      idAvaliacao,
    );

    revalidarRotasFinalizacao(
      idAvaliacao,
      idPesquisa,
    );

    redirect(
      `/avaliacoes/${idAvaliacao}`,
    );
  }

  /*
   * No Método Comparativo, somente
   * a pesquisa principal deve definir
   * o valor oficial da avaliação.
   */
  if (!pesquisa.principal) {
    throw new Error(
      "Esta pesquisa não é a pesquisa principal da avaliação. Defina-a como principal antes de utilizá-la para concluir o Método Comparativo.",
    );
  }

  const imovel =
    pesquisa.avaliacao.imovel;

  if (!imovel) {
    throw new Error(
      "A avaliação não possui um imóvel vinculado.",
    );
  }

  /*
   * 1. Validação documental.
   *
   * A pesquisa pode permanecer em
   * rascunho com elementos incompletos.
   * Para conclusão pelo Comparativo,
   * porém, cada elemento utilizado
   * precisa possuir rastreabilidade e
   * dados mínimos de mercado.
   */
  const pendenciasAmostras =
    obterPendenciasAmostras(
      pesquisa.amostras,
    );

  if (
    pendenciasAmostras.length >
    0
  ) {
    throw new Error(
      montarMensagemPendencias(
        pendenciasAmostras,
      ),
    );
  }

  /*
   * 2. Tratamento estatístico.
   *
   * Somente após a validação
   * documental as amostras seguem
   * para a análise estatística.
   */
  const analise =
    analisarPesquisaMercado(
      pesquisa.amostras.map(
        (amostra) => ({
          id: amostra.id,
          valorHomogeneizado:
            amostra
              .valorHomogeneizado,
        }),
      ),
    );

  if (
    analise.quantidadeValida < 1
  ) {
    throw new Error(
      "Nenhuma amostra possui valor homogeneizado válido. Revise as amostras antes de finalizar a pesquisa.",
    );
  }

  if (
    analise.valorUnitarioAdotado ===
    null
  ) {
    throw new Error(
      "Não foi possível determinar o valor unitário da avaliação.",
    );
  }

  /*
   * O saneamento por Chauvenet é
   * aplicado pelo motor somente
   * quando houver quantidade
   * suficiente de elementos.
   *
   * Não criamos aqui uma quantidade
   * mínima arbitrária apenas para
   * permitir ou impedir a conclusão.
   */
  if (
    analise.quantidadeFinal < 1
  ) {
    throw new Error(
      "A análise estatística não manteve nenhuma amostra apta para a determinação do valor unitário.",
    );
  }

  /*
   * 3. Determinação automática
   * da área avaliável.
   */
  const areaAvaliavel =
    obterAreaAvaliavel({
      tipoImovel:
        imovel.tipo,

      areaTerreno:
        converterDecimalParaNumero(
          imovel.areaTerreno,
        ),

      areaConstruida:
        converterDecimalParaNumero(
          imovel.areaConstruida,
        ),

      areaPrivativa:
        converterDecimalParaNumero(
          imovel.areaPrivativa,
        ),
    });

  if (
    areaAvaliavel.area === null
  ) {
    throw new Error(
      areaAvaliavel
        .justificativa ??
        "Não foi possível determinar a área utilizada no cálculo da avaliação.",
    );
  }

  /*
   * 4. Cálculo da conclusão
   * do Método Comparativo.
   */
  const conclusao =
    calcularConclusaoComparativo({
      valorUnitario:
        analise
          .valorUnitarioAdotado,

      areaImovel:
        areaAvaliavel.area,
    });

  if (
    conclusao.valorCalculado ===
    null
  ) {
    const erroCritico =
      conclusao.alertas.find(
        (alerta) =>
          alerta.severidade ===
          "critico",
      );

    throw new Error(
      erroCritico?.mensagem ??
        "Não foi possível calcular o valor final do imóvel.",
    );
  }

  /*
   * 5. Persistência.
   *
   * Pesquisa e avaliação são
   * atualizadas na mesma transação.
   */
  await prisma.$transaction(
    async (transaction) => {
      await transaction
        .pesquisaMercado
        .update({
          where: {
            id: pesquisa.id,
          },

          data: {
            status:
              "CONCLUIDA",
          },
        });

      await transaction
        .avaliacao
        .update({
          where: {
            id:
              pesquisa
                .avaliacao!.id,
          },

          data: {
            valorMetroQuadrado:
              analise
                .valorUnitarioAdotado,

            valorAvaliado:
              conclusao
                .valorCalculado,
          },
        });
    },
  );

  await sincronizarStatusAvaliacao(
    idAvaliacao,
  );

  revalidarRotasFinalizacao(
    idAvaliacao,
    idPesquisa,
  );

  redirect(
    `/avaliacoes/${idAvaliacao}`,
  );
}