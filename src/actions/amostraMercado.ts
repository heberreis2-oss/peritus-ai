"use server";

import { createHash, randomUUID } from "node:crypto";
import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import {
  invalidarConclusaoPesquisaMercado,
} from "@/lib/avaliacoes/integridadePesquisa";

import {
  METODO_COMPARATIVO,
} from "@/lib/avaliacoes/metodosPermitidos";

import {
  justificativaTecnicaValida,
} from "@/lib/avaliacoes/comparativo";

import {
  amostraMercadoSchema,
  type AmostraMercadoInput,
} from "@/lib/validations/amostraMercado";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { gravarArquivo, removerDocumento } from "@/lib/arquivos/storage";
import { gerarRegistroColetaPdf } from "@/lib/ia/pesquisaAmostras/registroColetaPdf";

export type AmostraMercadoActionState = {
  sucesso: boolean;
  mensagem: string;
  erros?: Record<string, string[]>;
  valores?: Record<string, string>;
};

type DecimalLike = {
  toString(): string;
};

const TIPOS_IMOVEL_ACEITOS = new Set([
  "APARTAMENTO",
  "CASA",
  "SOBRADO",
  "TERRENO",
  "SALA_COMERCIAL",
  "LOJA",
  "GALPAO",
  "PREDIO",
  "RURAL",
  "OUTRO",
]);

function normalizarTipoImovelIa(
  valor?: string,
) {
  if (!valor?.trim()) {
    return "";
  }

  const normalizado = valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

  return TIPOS_IMOVEL_ACEITOS.has(
    normalizado,
  )
    ? normalizado
    : "";
}

type DadosPesquisaValidacao = {
  metodoAvaliacao: string | null;

  tipologia: string | null;

  cidade: string | null;
  estado: string | null;

  areaMinima: DecimalLike | null;
  areaMaxima: DecimalLike | null;

  valorMinimo: DecimalLike | null;
  valorMaximo: DecimalLike | null;
};

function obterTexto(
  formData: FormData,
  campo: string,
) {
  const valor =
    formData.get(campo);

  return typeof valor === "string"
    ? valor
    : "";
}

function obterValoresFormulario(
  formData: FormData,
): Record<string, string> {
  return {
    avaliacaoId:
      obterTexto(
        formData,
        "avaliacaoId",
      ),

    pesquisaId:
      obterTexto(
        formData,
        "pesquisaId",
      ),

    fonte:
      obterTexto(
        formData,
        "fonte",
      ),

    codigoFonte:
      obterTexto(
        formData,
        "codigoFonte",
      ),

    situacaoFonte:
      obterTexto(
        formData,
        "situacaoFonte",
      ),

    dataVerificacaoFonte:
      obterTexto(
        formData,
        "dataVerificacaoFonte",
      ),

    dataColeta:
      obterTexto(
        formData,
        "dataColeta",
      ),

    endereco:
      obterTexto(
        formData,
        "endereco",
      ),

    bairro:
      obterTexto(
        formData,
        "bairro",
      ),

    cidade:
      obterTexto(
        formData,
        "cidade",
      ),

    estado:
      obterTexto(
        formData,
        "estado",
      ),

    tipoImovel:
      obterTexto(
        formData,
        "tipoImovel",
      ),

    quartos:
      obterTexto(
        formData,
        "quartos",
      ),

    suites:
      obterTexto(
        formData,
        "suites",
      ),

    banheiros:
      obterTexto(
        formData,
        "banheiros",
      ),

    vagas:
      obterTexto(
        formData,
        "vagas",
      ),

    area:
      obterTexto(
        formData,
        "area",
      ),

    areaTerreno: obterTexto(formData, "areaTerreno"),
    areaConstruida: obterTexto(formData, "areaConstruida"),

    valorOferta:
      obterTexto(
        formData,
        "valorOferta",
      ),

    valorMetroQuadrado:
      obterTexto(
        formData,
        "valorMetroQuadrado",
      ),

    fatorOferta:
      obterTexto(
        formData,
        "fatorOferta",
      ),

    valorHomogeneizado:
      obterTexto(
        formData,
        "valorHomogeneizado",
      ),

    link:
      obterTexto(
        formData,
        "link",
      ),

    telefoneContato:
      obterTexto(
        formData,
        "telefoneContato",
      ),

    papelComparativo: obterTexto(formData, "papelComparativo"),
    decisaoUso: obterTexto(formData, "decisaoUso") || "ADOTADA",
    motivoExclusao: obterTexto(formData, "motivoExclusao"),
    analiseComparativa: obterTexto(formData, "analiseComparativa"),

    observacoes:
      obterTexto(
        formData,
        "observacoes",
      ),
  };
}

function arredondar(
  valor: number,
  casasDecimais: number,
) {
  const fator =
    10 ** casasDecimais;

  return (
    Math.round(
      (valor +
        Number.EPSILON) *
        fator,
    ) / fator
  );
}

function numeroValido(
  valor: number | undefined,
): valor is number {
  return (
    typeof valor === "number" &&
    Number.isFinite(valor)
  );
}

function decimalParaNumero(
  valor:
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
    Number(
      valor.toString(),
    );

  return Number.isFinite(numero)
    ? numero
    : null;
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

function converterData(
  valor:
    | string
    | undefined,
) {
  if (!valor) {
    return null;
  }

  return new Date(
    `${valor}T12:00:00`,
  );
}

function ehMetodoInvolutivo(
  metodo:
    | string
    | null
    | undefined,
) {
  return normalizarTexto(
    metodo,
  ).includes(
    "INVOLUTIVO",
  );
}

function possuiDiferencaComparativaBloqueante(
  imovel: {
    tipo: string;
    quartos: number | null;
    suites: number | null;
    banheiros: number | null;
    vagas: number | null;
  },
  dados: AmostraMercadoInput,
) {
  if (
    dados.tipoImovel &&
    normalizarTexto(
      imovel.tipo,
    ) !==
      normalizarTexto(
        dados.tipoImovel,
      )
  ) {
    return true;
  }

  if (
    imovel.quartos !== null &&
    dados.quartos !== null &&
    dados.quartos !== undefined &&
    imovel.quartos !==
      dados.quartos
  ) {
    return true;
  }

  if (
    imovel.suites !== null &&
    dados.suites !== null &&
    dados.suites !== undefined &&
    imovel.suites !==
      dados.suites
  ) {
    return true;
  }

  if (
    imovel.banheiros !== null &&
    dados.banheiros !== null &&
    dados.banheiros !== undefined &&
    imovel.banheiros !==
      dados.banheiros
  ) {
    return true;
  }

  if (
    imovel.vagas !== null &&
    dados.vagas !== null &&
    dados.vagas !== undefined &&
    imovel.vagas !==
      dados.vagas
  ) {
    return true;
  }

  return false;
}

function montarDadosAmostra(
  dados: AmostraMercadoInput,
) {
  const area =
    numeroValido(
      dados.area,
    )
      ? dados.area
      : undefined;

  const valorOferta =
    numeroValido(
      dados.valorOferta,
    )
      ? dados.valorOferta
      : undefined;

  /*
   * Usa o valor unitário informado
   * quando existente.
   *
   * Caso contrário:
   *
   * valor do metro quadrado =
   * valor da oferta ÷ área
   */
  let valorMetroQuadrado =
    numeroValido(
      dados.valorMetroQuadrado,
    )
      ? dados.valorMetroQuadrado
      : undefined;

  if (
    valorMetroQuadrado ===
      undefined &&
    valorOferta !==
      undefined &&
    area !== undefined &&
    area > 0
  ) {
    valorMetroQuadrado =
      arredondar(
        valorOferta /
          area,
        2,
      );
  }

  /*
   * Quando não informado,
   * utiliza 1,0000.
   */
  const fatorOferta =
    numeroValido(
      dados.fatorOferta,
    )
      ? dados.fatorOferta
      : 1;

  /*
   * O valor ajustado/homogeneizado
   * é sempre recalculado.
   */
  const valorHomogeneizado =
    valorMetroQuadrado !==
    undefined
      ? arredondar(
          valorMetroQuadrado *
            fatorOferta,
          2,
        )
      : undefined;

  return {
    fonte:
      dados.fonte ?? null,

    codigoFonte:
      dados.codigoFonte ?? null,

    situacaoFonte:
      dados.situacaoFonte ?? null,

    dataVerificacaoFonte:
      converterData(
        dados.dataVerificacaoFonte,
      ),

    dataColeta:
      converterData(
        dados.dataColeta,
      ),

    endereco:
      dados.endereco ??
      null,

    bairro:
      dados.bairro ??
      null,

    cidade:
      dados.cidade ??
      null,

    estado:
      dados.estado ??
      null,

    tipoImovel:
      dados.tipoImovel ??
      null,

    quartos:
      dados.quartos ?? null,

    suites:
      dados.suites ?? null,

    banheiros:
      dados.banheiros ?? null,

    vagas:
      dados.vagas ?? null,

    area:
      area ?? null,

    areaTerreno: dados.areaTerreno ?? null,
    areaConstruida: dados.areaConstruida ?? null,

    valorOferta:
      valorOferta ?? null,

    valorMetroQuadrado:
      valorMetroQuadrado ??
      null,

    fatorOferta,

    valorHomogeneizado:
      valorHomogeneizado ??
      null,

    link:
      dados.link ?? null,

    telefoneContato:
      dados.telefoneContato ??
      null,

    papelComparativo: dados.papelComparativo ?? null,
    decisaoUso: dados.decisaoUso,
    motivoExclusao: dados.motivoExclusao ?? null,
    analiseComparativa: dados.analiseComparativa ?? null,

    observacoes:
      dados.observacoes ??
      null,
  };
}

async function calcularValorHomogeneizadoComFatores(
  amostraId: string,
  valorMetroQuadrado:
    | number
    | null,
  fatorOferta:
    | number
    | null,
) {
  if (
    valorMetroQuadrado === null
  ) {
    return null;
  }

  const fatores =
    await prisma
      .fatorHomogeneizacao
      .findMany({
        where: {
          amostraId,
        },

        select: {
          valor: true,
        },
      });

  const produtoFatores =
    fatores.reduce(
      (
        acumulado,
        fator,
      ) =>
        acumulado *
        Number(fator.valor),
      1,
    );

  return arredondar(
    valorMetroQuadrado *
      (fatorOferta ?? 1) *
      produtoFatores,
    2,
  );
}

/*
 * Verifica se um elemento da
 * pesquisa do Método Involutivo
 * respeita a delimitação definida
 * na própria pesquisa.
 *
 * Elementos fora da faixa continuam
 * podendo ser utilizados, desde que
 * exista justificativa técnica nas
 * observações.
 */
function validarCriteriosInvolutivo(
  pesquisa:
    DadosPesquisaValidacao,
  dados:
    AmostraMercadoInput,
): string[] {
  if (
    !ehMetodoInvolutivo(
      pesquisa.metodoAvaliacao,
    )
  ) {
    return [];
  }

  const divergencias:
    string[] = [];

  /*
   * Tipologia
   */
  if (
    pesquisa.tipologia &&
    dados.tipoImovel
  ) {
    const tipoPesquisa =
      normalizarTexto(
        pesquisa.tipologia,
      );

    const tipoAmostra =
      normalizarTexto(
        dados.tipoImovel,
      );

    if (
      tipoPesquisa !==
      tipoAmostra
    ) {
      divergencias.push(
        `tipologia diferente da pesquisa (${pesquisa.tipologia})`,
      );
    }
  }

  /*
   * Cidade
   */
  if (
    pesquisa.cidade &&
    dados.cidade
  ) {
    if (
      normalizarTexto(
        pesquisa.cidade,
      ) !==
      normalizarTexto(
        dados.cidade,
      )
    ) {
      divergencias.push(
        `cidade diferente da região pesquisada (${pesquisa.cidade})`,
      );
    }
  }

  /*
   * Estado
   */
  if (
    pesquisa.estado &&
    dados.estado
  ) {
    if (
      normalizarTexto(
        pesquisa.estado,
      ) !==
      normalizarTexto(
        dados.estado,
      )
    ) {
      divergencias.push(
        `UF diferente da pesquisa (${pesquisa.estado})`,
      );
    }
  }

  const areaMinima =
    decimalParaNumero(
      pesquisa.areaMinima,
    );

  const areaMaxima =
    decimalParaNumero(
      pesquisa.areaMaxima,
    );

  const valorMinimo =
    decimalParaNumero(
      pesquisa.valorMinimo,
    );

  const valorMaximo =
    decimalParaNumero(
      pesquisa.valorMaximo,
    );

  /*
   * Área
   */
  if (
    numeroValido(
      dados.area,
    )
  ) {
    if (
      areaMinima !== null &&
      dados.area <
        areaMinima
    ) {
      divergencias.push(
        `área abaixo da mínima definida (${areaMinima.toLocaleString(
          "pt-BR",
          {
            minimumFractionDigits:
              2,
            maximumFractionDigits:
              2,
          },
        )} m²)`,
      );
    }

    if (
      areaMaxima !== null &&
      dados.area >
        areaMaxima
    ) {
      divergencias.push(
        `área acima da máxima definida (${areaMaxima.toLocaleString(
          "pt-BR",
          {
            minimumFractionDigits:
              2,
            maximumFractionDigits:
              2,
          },
        )} m²)`,
      );
    }
  }

  /*
   * Valor de oferta
   */
  if (
    numeroValido(
      dados.valorOferta,
    )
  ) {
    if (
      valorMinimo !== null &&
      dados.valorOferta <
        valorMinimo
    ) {
      divergencias.push(
        `preço abaixo do mínimo definido (${valorMinimo.toLocaleString(
          "pt-BR",
          {
            style: "currency",
            currency: "BRL",
          },
        )})`,
      );
    }

    if (
      valorMaximo !== null &&
      dados.valorOferta >
        valorMaximo
    ) {
      divergencias.push(
        `preço acima do máximo definido (${valorMaximo.toLocaleString(
          "pt-BR",
          {
            style: "currency",
            currency: "BRL",
          },
        )})`,
      );
    }
  }

  return divergencias;
}

function montarErroDivergencia(
  divergencias:
    string[],
) {
  if (
    divergencias.length ===
    0
  ) {
    return null;
  }

  return (
    "Este elemento está fora dos critérios definidos para a pesquisa: " +
    divergencias.join(
      "; ",
    ) +
    ". Para utilizar este elemento mesmo assim, informe uma justificativa técnica no campo Observações."
  );
}

function revalidarPaginasAmostra(
  avaliacaoId: string,
  pesquisaId: string,
) {
  const pesquisaUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}`;

  revalidatePath(
    pesquisaUrl,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/pesquisas`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/resultado`,
  );

  revalidatePath(
    "/pesquisa-mercado",
  );

  revalidatePath(
    `/pesquisa-mercado/${pesquisaId}`,
  );

  return pesquisaUrl;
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

export async function criarAmostraMercado(
  _estadoAnterior:
    AmostraMercadoActionState,
  formData: FormData,
): Promise<AmostraMercadoActionState> {
  await exigirUsuarioAutenticado();
  const valores =
    obterValoresFormulario(
      formData,
    );

  const validacao =
    amostraMercadoSchema.safeParse(
      valores,
    );

  if (!validacao.success) {
    return {
      sucesso: false,

      mensagem:
        "Verifique os campos informados.",

      erros:
        validacao.error
          .flatten()
          .fieldErrors,

      valores,
    };
  }

  const dados =
    validacao.data;

  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id:
          dados.pesquisaId,

        avaliacaoId:
          dados.avaliacaoId,
      },

      select: {
        id: true,

        tipologia: true,

        cidade: true,
        estado: true,

        areaMinima: true,
        areaMaxima: true,

        valorMinimo: true,
        valorMaximo: true,

        avaliacao: {
          select: {
            metodoAvaliacao:
              true,
          },
        },
      },
    });

  if (!pesquisa) {
    return {
      sucesso: false,

      mensagem:
        "A pesquisa de mercado não foi encontrada.",

      valores,
    };
  }

  const divergencias =
    validarCriteriosInvolutivo(
      {
        metodoAvaliacao:
          pesquisa.avaliacao
            ?.metodoAvaliacao ??
          null,

        tipologia:
          pesquisa.tipologia,

        cidade:
          pesquisa.cidade,

        estado:
          pesquisa.estado,

        areaMinima:
          pesquisa.areaMinima,

        areaMaxima:
          pesquisa.areaMaxima,

        valorMinimo:
          pesquisa.valorMinimo,

        valorMaximo:
          pesquisa.valorMaximo,
      },

      dados,
    );

  /*
   * No Involutivo, elementos fora
   * dos critérios exigem uma
   * justificativa técnica.
   */
  if (
    divergencias.length >
      0 &&
    !dados.observacoes
      ?.trim()
  ) {
    const mensagem =
      montarErroDivergencia(
        divergencias,
      );

    return {
      sucesso: false,

      mensagem:
        mensagem ??
        "O elemento está fora dos critérios da pesquisa.",

      erros: {
        observacoes: [
          "Informe por que este elemento fora dos critérios deve permanecer na pesquisa.",
        ],
      },

      valores,
    };
  }

  try {
    await prisma.amostraMercado.create({
      data: {
        pesquisaId:
          pesquisa.id,

        ...montarDadosAmostra(
          dados,
        ),
      },
    });
  } catch (error) {
    console.error(
      "Erro ao criar amostra de mercado:",
      error,
    );

    return {
      sucesso: false,

      mensagem:
        "Não foi possível cadastrar a amostra.",

      valores,
    };
  }

  await invalidarConclusaoPesquisaMercado(
    dados.pesquisaId,
    dados.avaliacaoId,
  );

  const pesquisaUrl =
    revalidarPaginasAmostra(
      dados.avaliacaoId,
      dados.pesquisaId,
    );

  redirect(
    pesquisaUrl,
  );
}

export async function atualizarAmostraMercado(
  amostraId: string,
  _estadoAnterior:
    AmostraMercadoActionState,
  formData: FormData,
): Promise<AmostraMercadoActionState> {
  await exigirUsuarioAutenticado();
  const valores =
    obterValoresFormulario(
      formData,
    );

  const validacao =
    amostraMercadoSchema.safeParse(
      valores,
    );

  if (!validacao.success) {
    return {
      sucesso: false,

      mensagem:
        "Verifique os campos informados.",

      erros:
        validacao.error
          .flatten()
          .fieldErrors,

      valores,
    };
  }

  const dados =
    validacao.data;

  const amostra =
    await prisma.amostraMercado.findFirst({
      where: {
        id:
          amostraId,

        pesquisaId:
          dados.pesquisaId,

        pesquisa: {
          avaliacaoId:
            dados.avaliacaoId,
        },
      },

      select: {
        id: true,

        pesquisa: {
          select: {
            tipologia: true,

            cidade: true,
            estado: true,

            areaMinima: true,
            areaMaxima: true,

            valorMinimo: true,
            valorMaximo: true,

            avaliacao: {
              select: {
                metodoAvaliacao:
                  true,

                imovel: {
                  select: {
                    tipo: true,
                    quartos: true,
                    suites: true,
                    banheiros: true,
                    vagas: true,
                  },
                },
              },
            },
          },
        },
      },
    });

  if (!amostra) {
    return {
      sucesso: false,

      mensagem:
        "A amostra de mercado não foi encontrada.",

      valores,
    };
  }

  const divergencias =
    validarCriteriosInvolutivo(
      {
        metodoAvaliacao:
          amostra.pesquisa
            .avaliacao
            ?.metodoAvaliacao ??
          null,

        tipologia:
          amostra.pesquisa
            .tipologia,

        cidade:
          amostra.pesquisa
            .cidade,

        estado:
          amostra.pesquisa
            .estado,

        areaMinima:
          amostra.pesquisa
            .areaMinima,

        areaMaxima:
          amostra.pesquisa
            .areaMaxima,

        valorMinimo:
          amostra.pesquisa
            .valorMinimo,

        valorMaximo:
          amostra.pesquisa
            .valorMaximo,
      },

      dados,
    );

  if (
    divergencias.length >
      0 &&
    !dados.observacoes
      ?.trim()
  ) {
    const mensagem =
      montarErroDivergencia(
        divergencias,
      );

    return {
      sucesso: false,

      mensagem:
        mensagem ??
        "O elemento está fora dos critérios da pesquisa.",

      erros: {
        observacoes: [
          "Informe por que este elemento fora dos critérios deve permanecer na pesquisa.",
        ],
      },

      valores,
    };
  }

  const metodoAvaliacao =
    amostra.pesquisa
      .avaliacao
      ?.metodoAvaliacao ??
    null;

  const imovelAvaliando =
    amostra.pesquisa
      .avaliacao
      ?.imovel ??
    null;

  if (
    metodoAvaliacao ===
      METODO_COMPARATIVO &&
    imovelAvaliando &&
    possuiDiferencaComparativaBloqueante(
      imovelAvaliando,
      dados,
    )
  ) {
    const quantidadeFatores =
      await prisma
        .fatorHomogeneizacao
        .count({
          where: {
            amostraId:
              amostra.id,
          },
        });

    if (
      quantidadeFatores === 0 &&
      !justificativaTecnicaValida(
        dados.observacoes,
      )
    ) {
      return {
        sucesso: false,

        mensagem:
          "Existem diferenças entre a amostra e o imóvel avaliando que precisam de tratamento técnico.",

        erros: {
          observacoes: [
            "Aplique um fator de homogeneização ou registre uma justificativa técnica para a ausência de ajuste.",
          ],
        },

        valores,
      };
    }
  }

  try {
    const dadosAmostra =
      montarDadosAmostra(
        dados,
      );

    const valorHomogeneizado =
      await calcularValorHomogeneizadoComFatores(
        amostra.id,
        dadosAmostra.valorMetroQuadrado ===
          null
          ? null
          : Number(
              dadosAmostra.valorMetroQuadrado,
            ),
        dadosAmostra.fatorOferta ===
          null
          ? null
          : Number(
              dadosAmostra.fatorOferta,
            ),
      );

    await prisma.amostraMercado.update({
      where: {
        id:
          amostra.id,
      },

      data: {
        ...dadosAmostra,
        valorHomogeneizado,
      },
    });
  } catch (error) {
    console.error(
      "Erro ao atualizar amostra de mercado:",
      error,
    );

    return {
      sucesso: false,

      mensagem:
        "Não foi possível atualizar a amostra.",

      valores,
    };
  }

  await invalidarConclusaoPesquisaMercado(
    dados.pesquisaId,
    dados.avaliacaoId,
  );

  const pesquisaUrl =
    revalidarPaginasAmostra(
      dados.avaliacaoId,
      dados.pesquisaId,
    );

  revalidatePath(
    `${pesquisaUrl}` +
      `/amostras/${amostraId}/editar`,
  );

  redirect(
    pesquisaUrl,
  );
}

export async function excluirAmostraMercado(
  formData: FormData,
) {
  await exigirUsuarioAutenticado();
  const amostraId =
    obterTexto(
      formData,
      "amostraId",
    );

  const pesquisaId =
    obterTexto(
      formData,
      "pesquisaId",
    );

  const avaliacaoId =
    obterTexto(
      formData,
      "avaliacaoId",
    );

  if (
    !amostraId ||
    !pesquisaId ||
    !avaliacaoId
  ) {
    return;
  }

  const amostra =
    await prisma.amostraMercado.findFirst({
      where: {
        id:
          amostraId,

        pesquisaId,

        pesquisa: {
          avaliacaoId,
        },
      },

      select: {
        id: true,
        evidenciasFonte: { select: { arquivo: true } },
      },
    });

  if (!amostra) {
    return;
  }

  try {
    for (const evidencia of amostra.evidenciasFonte ?? []) {
      await removerDocumento(evidencia.arquivo);
    }
    await prisma.amostraMercado.delete({
      where: {
        id:
          amostra.id,
      },
    });
  } catch (error) {
    console.error(
      "Erro ao excluir amostra de mercado:",
      error,
    );

    return;
  }

  await invalidarConclusaoPesquisaMercado(
    pesquisaId,
    avaliacaoId,
  );

  const pesquisaUrl =
    revalidarPaginasAmostra(
      avaliacaoId,
      pesquisaId,
    );

  redirect(
    pesquisaUrl,
  );
}

export async function obterAmostraMercado(
  amostraId: string,
  pesquisaId: string,
  avaliacaoId: string,
) {
  await exigirUsuarioAutenticado();
  const idAmostra =
    amostraId.trim();

  const idPesquisa =
    pesquisaId.trim();

  const idAvaliacao =
    avaliacaoId.trim();

  if (
    !idAmostra ||
    !idPesquisa ||
    !idAvaliacao
  ) {
    return null;
  }

  const amostra =
    await prisma.amostraMercado.findUnique({
      where: {
        id: idAmostra,
      },

      include: {
        pesquisa: {
          select: {
            id: true,
            titulo: true,
            codigo: true,
            avaliacaoId: true,

            avaliacao: {
              select: {
                id: true,
                codigo: true,
                titulo: true,
                metodoAvaliacao:
                  true,
              },
            },
          },
        },

        fatoresHomogeneizacao: {
          orderBy: [
            {
              ordem: "asc",
            },
            {
              nome: "asc",
            },
          ],
        },

        evidenciasFonte: {
          orderBy: [{ ordem: "asc" }, { criadoEm: "asc" }],
        },
      },
    });

  if (!amostra) {
    return null;
  }

  /*
   * Confere explicitamente se a
   * amostra pertence à pesquisa e
   * à avaliação informadas pela rota.
   *
   * Assim mantemos a proteção contra
   * acesso cruzado sem depender do
   * filtro relacional do findFirst.
   */
  if (
    amostra.pesquisaId !==
      idPesquisa ||
    amostra.pesquisa
      .avaliacaoId !==
      idAvaliacao
  ) {
    return null;
  }

  return amostra;
}
export type AmostraIaParaImportacao = {
  titulo?: string;
  fonte?: string;
  origem?: string;
  codigoFonte?: string;
  situacaoFonte?: string;
  dataVerificacaoFonte?: string;
  dataColeta?: string;
  endereco?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  tipoImovel?: string;

  quartos?: number | null;
  suites?: number | null;
  banheiros?: number | null;
  vagas?: number | null;

  area?: number | null;
  areaTerreno?: number | null;
  areaConstruida?: number | null;
  areaPrivativa?: number | null;
  valorOferta?: number | null;

  link?: string;
  telefoneContato?: string;
  dataPublicacao?: string;
  observacoesFonte?: string;
  observacoes?: string;
};

export type ImportarAmostrasIaResultado = {
  sucesso: boolean;
  mensagem: string;
  quantidadeImportada?: number;
  erros?: string[];
  pesquisaUrl?: string;
};

export async function importarAmostrasIa(
  avaliacaoId: string,
  pesquisaId: string,
  amostras: AmostraIaParaImportacao[],
): Promise<ImportarAmostrasIaResultado> {
  await exigirUsuarioAutenticado();

  const idAvaliacao = avaliacaoId.trim();
  const idPesquisa = pesquisaId.trim();

  if (!idAvaliacao || !idPesquisa) {
    return {
      sucesso: false,
      mensagem:
        "A avaliação e a pesquisa são obrigatórias.",
    };
  }

  if (!Array.isArray(amostras) || amostras.length === 0) {
    return {
      sucesso: false,
      mensagem:
        "Selecione pelo menos uma amostra para adicionar à pesquisa.",
    };
  }

  if (amostras.length > 50) {
    return {
      sucesso: false,
      mensagem:
        "Não é possível importar mais de 50 amostras por vez.",
    };
  }

  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: idPesquisa,
        avaliacaoId: idAvaliacao,
      },

      select: {
        id: true,

        avaliacao: {
          select: {
            metodoAvaliacao: true,
          },
        },
      },
    });

  if (!pesquisa) {
    return {
      sucesso: false,
      mensagem:
        "A pesquisa de mercado não foi encontrada.",
    };
  }

  /*
   * A Pesquisa Inteligente de Amostras
   * pertence ao fluxo comparativo.
   *
   * A proteção também fica no servidor,
   * mesmo que a interface já esconda o
   * recurso no Método Involutivo.
   */
  if (
    ehMetodoInvolutivo(
      pesquisa.avaliacao?.metodoAvaliacao,
    )
  ) {
    return {
      sucesso: false,
      mensagem:
        "A Pesquisa Inteligente de Amostras não está disponível para o Método Involutivo.",
    };
  }

  const amostrasValidadas: Array<{
    dados: AmostraMercadoInput;
    origem: AmostraIaParaImportacao;
  }> = [];
  const erros: string[] = [];
  const dataVerificacaoPadrao =
    new Date().toISOString().slice(0, 10);

  for (
    let indice = 0;
    indice < amostras.length;
    indice += 1
  ) {
    const amostra = amostras[indice];

    try {
      const urlFonte = new URL(amostra.link ?? "");
      if (urlFonte.protocol !== "https:" && urlFonte.protocol !== "http:") {
        throw new Error();
      }
    } catch {
      erros.push(`Amostra ${indice + 1}: informe uma URL HTTP ou HTTPS válida para a fonte.`);
      continue;
    }

    const valores = {
      avaliacaoId: idAvaliacao,
      pesquisaId: idPesquisa,

      fonte: amostra.fonte ?? "",
      codigoFonte: amostra.codigoFonte ?? "",
      situacaoFonte:
        amostra.situacaoFonte ??
        "OFERTA_ATIVA",
      dataVerificacaoFonte:
        amostra.dataVerificacaoFonte ??
        amostra.dataColeta ??
        dataVerificacaoPadrao,
      dataColeta: amostra.dataColeta ?? "",
      endereco: amostra.endereco ?? "",
      bairro: amostra.bairro ?? "",
      cidade: amostra.cidade ?? "",
      estado: amostra.estado ?? "",
      tipoImovel:
        normalizarTipoImovelIa(
          amostra.tipoImovel,
        ),

      quartos: amostra.quartos ?? "",
      suites: amostra.suites ?? "",
      banheiros: amostra.banheiros ?? "",
      vagas: amostra.vagas ?? "",

      area: amostra.area ?? "",
      areaTerreno: amostra.areaTerreno ?? "",
      areaConstruida: amostra.areaConstruida ?? "",
      valorOferta: amostra.valorOferta ?? "",

      /*
       * Estes valores não entram como
       * decisão técnica produzida pela IA.
       *
       * O próprio PERITUS calcula o valor
       * unitário e o homogeneizado pelas
       * regras já existentes.
       *
       * O fator de oferta permanece neutro
       * quando não informado pelo avaliador.
       */
      valorMetroQuadrado: "",
      fatorOferta: "",
      valorHomogeneizado: "",

      link: amostra.link ?? "",
      telefoneContato:
        amostra.telefoneContato ?? "",
      papelComparativo: "",
      decisaoUso: "ADOTADA",
      motivoExclusao: "",
      analiseComparativa: "",
      observacoes:
        amostra.observacoes ?? "",
    };

    const validacao =
      amostraMercadoSchema.safeParse(
        valores,
      );

    if (!validacao.success) {
      const mensagens =
        validacao.error.issues.map(
          (erro) => {
            const campo =
              erro.path.join(".");

            return campo
              ? `${campo}: ${erro.message}`
              : erro.message;
          },
        );

      erros.push(
        `Amostra ${indice + 1}: ${mensagens.join(" ")}`,
      );

      continue;
    }

    amostrasValidadas.push({
      dados: validacao.data,
      origem: amostra,
    });
  }

  /*
   * Importação atômica:
   * se qualquer candidata for inválida,
   * nenhuma delas é gravada.
   */
  if (
    erros.length > 0 ||
    amostrasValidadas.length !== amostras.length
  ) {
    return {
      sucesso: false,
      mensagem:
        "Uma ou mais amostras possuem dados inválidos. Nenhuma amostra foi adicionada.",
      erros,
    };
  }

  const arquivosGravados: string[] = [];

  try {
    const registros = [];
    for (const item of amostrasValidadas) {
      const amostraId = randomUUID();
      const pdf = await gerarRegistroColetaPdf({
        titulo: item.origem.titulo,
        fonte: item.origem.fonte,
        origem: item.origem.origem,
        url: item.origem.link ?? "",
        dataColeta: item.origem.dataColeta,
        dataPublicacao: item.origem.dataPublicacao,
        endereco: item.origem.endereco,
        bairro: item.origem.bairro,
        cidade: item.origem.cidade,
        estado: item.origem.estado,
        tipoImovel: item.origem.tipoImovel,
        areaTerreno: item.origem.areaTerreno,
        areaConstruida: item.origem.areaConstruida,
        areaPrivativa: item.origem.areaPrivativa,
        valorOferta: item.origem.valorOferta,
        observacoesFonte: item.origem.observacoesFonte,
      });
      const bytes = Buffer.from(pdf);
      const hashSha256 = createHash("sha256").update(bytes).digest("hex");
      const chave = `fontes/${amostraId}/${randomUUID()}-${hashSha256}.pdf`;
      const arquivo = await gravarArquivo("documentos", chave, bytes, "application/pdf");
      arquivosGravados.push(arquivo);
      registros.push({ item, amostraId, arquivo, hashSha256, tamanho: bytes.length });
    }

    await prisma.$transaction(
      registros.map(({ item, amostraId, arquivo, hashSha256, tamanho }) =>
        prisma.amostraMercado.create({
          data: {
            id: amostraId,
            pesquisaId: pesquisa.id,
            ...montarDadosAmostra(item.dados),
            evidenciasFonte: {
              create: {
                titulo: `Registro de coleta — ${item.origem.fonte || "fonte pesquisada"}`.slice(0, 160),
                descricao: "Registro automático dos dados e da URL retornados pela PERITUS IA. Não substitui uma captura da página original.",
                nomeArquivo: "registro-coleta-peritus-ia.pdf",
                arquivo,
                tipoMime: "application/pdf",
                tamanho,
                hashSha256,
                incluirNoLaudo: true,
              },
            },
          },
        }),
      ),
    );
  } catch (error) {
    await Promise.all(
      arquivosGravados.map((arquivo) => removerDocumento(arquivo).catch(() => undefined)),
    );
    console.error(
      "Erro ao importar amostras da PERITUS IA:",
      error,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível adicionar as amostras selecionadas à pesquisa.",
    };
  }

  await invalidarConclusaoPesquisaMercado(
    idPesquisa,
    idAvaliacao,
  );

  const pesquisaUrl =
    revalidarPaginasAmostra(
      idAvaliacao,
      idPesquisa,
    );

  return {
    sucesso: true,
    mensagem:
      amostrasValidadas.length === 1
        ? "1 amostra foi adicionada à pesquisa."
        : `${amostrasValidadas.length} amostras foram adicionadas à pesquisa.`,
    quantidadeImportada:
      amostrasValidadas.length,
    pesquisaUrl,
  };
}
