"use server";

import {
  analisarPesquisaMercado,
  calcularConclusaoComparativo,
  obterAreaAvaliavel,
  justificativaTecnicaValida,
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

type FatorHomogeneizacaoFinalizacao = {
  id: string;
  codigo: string;
  nome: string;

  valor:
    | DecimalLike
    | number;

  observacoes: string | null;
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

  quartos: number | null;
  suites: number | null;
  banheiros: number | null;
  vagas: number | null;

  area:
    | DecimalLike
    | number
    | null;

  valorOferta:
    | DecimalLike
    | number
    | null;

  valorMetroQuadrado:
    | DecimalLike
    | number
    | null;

  valorHomogeneizado:
    | DecimalLike
    | number
    | null;

  observacoes: string | null;

  fatoresHomogeneizacao:
    FatorHomogeneizacaoFinalizacao[];
};

type ImovelComparabilidade = {
  id: string;
  tipo: string;

  quartos: number | null;
  suites: number | null;
  banheiros: number | null;
  vagas: number | null;

  areaTerreno:
    | DecimalLike
    | number
    | null;

  areaConstruida:
    | DecimalLike
    | number
    | null;

  areaPrivativa:
    | DecimalLike
    | number
    | null;
};

type PendenciaAmostra = {
  id: string;
  indice: number;
  pendencias: string[];
};

type DiferencaComparabilidade = {
  descricao: string;
  codigoFator: string | null;
};

type PendenciaComparabilidade = {
  id: string;
  indice: number;
  diferencas: string[];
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
      : Number(
          valor.toString(),
        );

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

function normalizarTexto(
  valor:
    | string
    | null
    | undefined,
) {
  return (valor ?? "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    );
}

/*
 * =========================================================
 * VALIDAÇÃO DOCUMENTAL DA AMOSTRA
 * =========================================================
 *
 * Esta etapa NÃO faz saneamento
 * estatístico e NÃO decide coeficientes.
 *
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
      "área maior que zero",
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
      "valor da oferta maior que zero",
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
      "valor por m² maior que zero",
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
      "valor homogeneizado maior que zero",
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
          `Amostra ${pendencia.indice} — faltam ou estão inválidos: ${pendencia.pendencias.join(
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
    "A pesquisa não pode ser concluída. Corrija os campos indicados nas amostras: " +
    linhas.join(" ")
  );
}

/*
 * =========================================================
 * COMPARABILIDADE
 * =========================================================
 *
 * Verifica diferenças objetivas
 * entre o imóvel avaliando e cada
 * elemento comparável.
 *
 * IMPORTANTE:
 *
 * A função NÃO cria fatores
 * automaticamente.
 *
 * Ela apenas identifica diferenças
 * que precisam ter tratamento
 * técnico pelo avaliador.
 */
function obterDiferencasComparabilidade(
  amostra: AmostraPesquisaFinalizacao,
  imovel: ImovelComparabilidade,
): DiferencaComparabilidade[] {
  const diferencas: DiferencaComparabilidade[] = [];

  if (
    textoPreenchido(
      amostra.tipoImovel,
    ) &&
    textoPreenchido(
      imovel.tipo,
    ) &&
    normalizarTexto(
      amostra.tipoImovel,
    ) !==
      normalizarTexto(
        imovel.tipo,
      )
  ) {
    diferencas.push({
      descricao:
        `tipologia (${amostra.tipoImovel} na amostra e ${imovel.tipo} no avaliando)`,
      codigoFator: null,
    });
  }

  if (
    imovel.quartos !== null &&
    amostra.quartos !== null &&
    imovel.quartos !==
      amostra.quartos
  ) {
    diferencas.push({
      descricao:
        `quartos (${amostra.quartos} na amostra e ${imovel.quartos} no avaliando)`,
      codigoFator: "QUARTOS",
    });
  }

  if (
    imovel.suites !== null &&
    amostra.suites !== null &&
    imovel.suites !==
      amostra.suites
  ) {
    diferencas.push({
      descricao:
        `suítes (${amostra.suites} na amostra e ${imovel.suites} no avaliando)`,
      codigoFator: "SUITES",
    });
  }

  if (
    imovel.banheiros !== null &&
    amostra.banheiros !== null &&
    imovel.banheiros !==
      amostra.banheiros
  ) {
    diferencas.push({
      descricao:
        `banheiros (${amostra.banheiros} na amostra e ${imovel.banheiros} no avaliando)`,
      codigoFator: "BANHEIROS",
    });
  }

  if (
    imovel.vagas !== null &&
    amostra.vagas !== null &&
    imovel.vagas !==
      amostra.vagas
  ) {
    diferencas.push({
      descricao:
        `vagas (${amostra.vagas} na amostra e ${imovel.vagas} no avaliando)`,
      codigoFator: "VAGAS",
    });
  }

  return diferencas;
}

/*
 * =========================================================
 * VALIDAÇÃO DA COMPARABILIDADE
 * =========================================================
 *
 * Uma diferença entre avaliando e
 * comparável não significa que o
 * software deve atribuir sozinho um
 * percentual.
 *
 * O avaliador pode:
 *
 * 1. cadastrar um ou mais fatores
 *    de homogeneização; ou
 *
 * 2. justificar tecnicamente nas
 *    observações por que a diferença
 *    não exige ajuste.
 */
function validarComparabilidadeAmostras(
  amostras:
    AmostraPesquisaFinalizacao[],
  imovel:
    ImovelComparabilidade,
): PendenciaComparabilidade[] {
  return amostras
    .map(
      (
        amostra,
        indice,
      ) => {
        const diferencas =
          obterDiferencasComparabilidade(
            amostra,
            imovel,
          );

        if (
          diferencas.length === 0
        ) {
          return null;
        }

        const codigosFatores =
          new Set(
            amostra
              .fatoresHomogeneizacao
              .map(
                (fator) =>
                  fator.codigo
                    .trim()
                    .toUpperCase(),
              ),
          );

        const diferencasSemFator =
          diferencas.filter(
            (diferenca) =>
              diferenca.codigoFator ===
                null ||
              !codigosFatores.has(
                diferenca.codigoFator,
              ),
          );

        if (
          diferencasSemFator.length === 0
        ) {
          return null;
        }

        const possuiJustificativaTecnica =
          justificativaTecnicaValida(
            amostra.observacoes,
          );

        /*
         * Cada diferença objetiva deve
         * estar coberta pelo fator
         * correspondente.
         *
         * Diferenças ainda não cobertas
         * podem permanecer sem ajuste
         * quando o avaliador registrar
         * justificativa técnica válida.
         *
         * O sistema não cria ou escolhe
         * coeficientes automaticamente.
         */
        if (
          possuiJustificativaTecnica
        ) {
          return null;
        }

        return {
          id:
            amostra.id,

          indice:
            indice + 1,

          diferencas:
            diferencasSemFator.map(
              (diferenca) =>
                diferenca.descricao,
            ),
        };
      },
    )
    .filter(
      (
        pendencia,
      ): pendencia is PendenciaComparabilidade =>
        pendencia !== null,
    );
}

function montarMensagemComparabilidade(
  pendencias:
    PendenciaComparabilidade[],
) {
  const limiteExibicao = 5;

  const mensagens =
    pendencias
      .slice(
        0,
        limiteExibicao,
      )
      .map(
        (pendencia) =>
          `Amostra ${pendencia.indice}: ${pendencia.diferencas.join(
            ", ",
          )}.`,
      );

  const restantes =
    pendencias.length -
    mensagens.length;

  if (restantes > 0) {
    mensagens.push(
      `Há ainda ${restantes} amostra(s) com diferenças sem tratamento técnico.`,
    );
  }

  return (
    "A pesquisa possui elementos com diferenças em relação ao imóvel avaliando que ainda precisam de tratamento técnico. " +
    mensagens.join(" ") +
    " Cadastre fator(es) de homogeneização ou registre nas observações da amostra a justificativa técnica para não realizar ajuste."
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
    await prisma
      .pesquisaMercado
      .findFirst({
        where: {
          id:
            idPesquisa,

          avaliacaoId:
            idAvaliacao,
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

  await prisma
    .pesquisaMercado
    .update({
      where: {
        id:
          idPesquisa,
      },

      data: {
        status:
          "CANCELADA",

        principal:
          false,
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
  redirecionar = true,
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
    await prisma
      .pesquisaMercado
      .findFirst({
        where: {
          id:
            idPesquisa,

          avaliacaoId:
            idAvaliacao,
        },

        select: {
          id: true,
          status: true,
          principal: true,

          amostras: {
            where: { decisaoUso: "ADOTADA" },
            orderBy: {
              criadoEm:
                "asc",
            },

            select: {
              id: true,

              fonte: true,
              dataColeta:
                true,

              endereco: true,
              bairro: true,
              cidade: true,
              estado: true,

              tipoImovel:
                true,

              quartos: true,
              suites: true,
              banheiros:
                true,
              vagas: true,

              area: true,

              valorOferta:
                true,

              valorMetroQuadrado:
                true,

              valorHomogeneizado:
                true,

              observacoes:
                true,

              fatoresHomogeneizacao: {
                orderBy: {
                  ordem:
                    "asc",
                },

                select: {
                  id: true,
                  codigo: true,
                  nome: true,
                  valor: true,
                  observacoes:
                    true,
                },
              },
            },
          },

          avaliacao: {
            select: {
              id: true,

              metodoAvaliacao:
                true,

              imovel: {
                select: {
                  id: true,
                  tipo: true,

                  quartos: true,
                  suites: true,
                  banheiros:
                    true,
                  vagas: true,

                  areaTerreno:
                    true,

                  areaConstruida:
                    true,

                  areaPrivativa:
                    true,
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
    pesquisa.amostras.length <
    1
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
    const analiseApoio = analisarPesquisaMercado(pesquisa.amostras);
    if (analiseApoio.motivoBloqueio) throw new Error(analiseApoio.motivoBloqueio);
    if (
      pesquisa.status !==
      "CONCLUIDA"
    ) {
      await prisma
        .pesquisaMercado
        .update({
          where: {
            id:
              pesquisa.id,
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

    if (redirecionar) {
      redirect(
        `/avaliacoes/${idAvaliacao}`,
      );
    }

    return;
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
    pesquisa.avaliacao
      .imovel;

  if (!imovel) {
    throw new Error(
      "A avaliação não possui um imóvel vinculado.",
    );
  }

  /*
   * =========================================================
   * 1. VALIDAÇÃO DOCUMENTAL
   * =========================================================
   *
   * A pesquisa pode permanecer em
   * rascunho com elementos incompletos.
   *
   * Para conclusão pelo Comparativo,
   * porém, cada elemento utilizado
   * precisa possuir rastreabilidade
   * e dados mínimos de mercado.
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
   * =========================================================
   * 2. VALIDAÇÃO DA COMPARABILIDADE
   * =========================================================
   *
   * Aqui o sistema confronta
   * características objetivas do
   * imóvel avaliando com as amostras.
   *
   * Diferenças NÃO recebem coeficiente
   * automático.
   *
   * O avaliador precisa cadastrar
   * fator de homogeneização ou
   * justificar tecnicamente por que
   * não realizou ajuste.
   */
  const pendenciasComparabilidade =
    validarComparabilidadeAmostras(
      pesquisa.amostras,
      imovel,
    );

  if (
    pendenciasComparabilidade.length >
    0
  ) {
    throw new Error(
      montarMensagemComparabilidade(
        pendenciasComparabilidade,
      ),
    );
  }

  /*
   * =========================================================
   * 3. TRATAMENTO ESTATÍSTICO
   * =========================================================
   *
   * Somente após a validação
   * documental e da comparabilidade
   * as amostras seguem para a
   * análise estatística.
   */
  const analise =
    analisarPesquisaMercado(
      pesquisa.amostras.map(
        (amostra) => ({
          id:
            amostra.id,

          valorHomogeneizado:
            amostra
              .valorHomogeneizado,
        }),
      ),
    );

  if (analise.motivoBloqueio) {
    throw new Error(analise.motivoBloqueio);
  }

  if (
    analise.quantidadeValida <
    1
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
 * O tratamento matemático das amostras
 * é realizado pelo motor comparativo.
 *
 * No fluxo padrão, o sistema calcula
 * a média aritmética inicial, aplica
 * o intervalo de tolerância de ±20%,
 * exclui os elementos fora da faixa
 * e recalcula a média final.
 *
 * Não criamos aqui uma quantidade
 * mínima arbitrária apenas para
 * permitir ou impedir a conclusão.
 */
  if (
    analise.quantidadeFinal <
    1
  ) {
    throw new Error(
      "A análise estatística não manteve nenhuma amostra apta para a determinação do valor unitário.",
    );
  }

  /*
   * =========================================================
   * 4. DETERMINAÇÃO AUTOMÁTICA DA ÁREA
   * =========================================================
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
    areaAvaliavel.area ===
    null
  ) {
    throw new Error(
      areaAvaliavel
        .justificativa ??
        "Não foi possível determinar a área utilizada no cálculo da avaliação.",
    );
  }

  /*
   * =========================================================
   * 5. CÁLCULO DA CONCLUSÃO
   * =========================================================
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
   * =========================================================
   * 6. PERSISTÊNCIA
   * =========================================================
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
            id:
              pesquisa.id,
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

  if (redirecionar) {
    redirect(
      `/avaliacoes/${idAvaliacao}`,
    );
  }
}
