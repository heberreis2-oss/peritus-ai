"use server";

import { prisma } from "@/lib/prisma";
import {
  amostraMercadoSchema,
  type AmostraMercadoInput,
} from "@/lib/validations/amostraMercado";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type AmostraMercadoActionState = {
  sucesso: boolean;
  mensagem: string;
  erros?: Record<string, string[]>;
  valores?: Record<string, string>;
};

function obterTexto(
  formData: FormData,
  campo: string,
) {
  const valor = formData.get(campo);

  return typeof valor === "string"
    ? valor
    : "";
}

function obterValoresFormulario(
  formData: FormData,
): Record<string, string> {
  return {
    avaliacaoId: obterTexto(
      formData,
      "avaliacaoId",
    ),

    pesquisaId: obterTexto(
      formData,
      "pesquisaId",
    ),

    fonte: obterTexto(
      formData,
      "fonte",
    ),

    endereco: obterTexto(
      formData,
      "endereco",
    ),

    bairro: obterTexto(
      formData,
      "bairro",
    ),

    cidade: obterTexto(
      formData,
      "cidade",
    ),

    estado: obterTexto(
      formData,
      "estado",
    ),

    tipoImovel: obterTexto(
      formData,
      "tipoImovel",
    ),

    area: obterTexto(
      formData,
      "area",
    ),

    valorOferta: obterTexto(
      formData,
      "valorOferta",
    ),

    valorMetroQuadrado: obterTexto(
      formData,
      "valorMetroQuadrado",
    ),

    fatorOferta: obterTexto(
      formData,
      "fatorOferta",
    ),

    valorHomogeneizado: obterTexto(
      formData,
      "valorHomogeneizado",
    ),

    link: obterTexto(
      formData,
      "link",
    ),

    telefoneContato: obterTexto(
      formData,
      "telefoneContato",
    ),

    observacoes: obterTexto(
      formData,
      "observacoes",
    ),
  };
}

function arredondar(
  valor: number,
  casasDecimais: number,
) {
  const fator = 10 ** casasDecimais;

  return (
    Math.round(
      (valor + Number.EPSILON) * fator,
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

function montarDadosAmostra(
  dados: AmostraMercadoInput,
) {
  const area = numeroValido(dados.area)
    ? dados.area
    : undefined;

  const valorOferta = numeroValido(
    dados.valorOferta,
  )
    ? dados.valorOferta
    : undefined;

  /*
   * Usa o valor unitário informado quando existente.
   * Caso contrário, calcula:
   *
   * valor do metro quadrado =
   * valor da oferta ÷ área
   */
  let valorMetroQuadrado = numeroValido(
    dados.valorMetroQuadrado,
  )
    ? dados.valorMetroQuadrado
    : undefined;

  if (
    valorMetroQuadrado === undefined &&
    valorOferta !== undefined &&
    area !== undefined &&
    area > 0
  ) {
    valorMetroQuadrado = arredondar(
      valorOferta / area,
      2,
    );
  }

  /*
   * Quando o fator não é informado,
   * utiliza 1,0000.
   */
  const fatorOferta = numeroValido(
    dados.fatorOferta,
  )
    ? dados.fatorOferta
    : 1;

  /*
   * O valor homogeneizado é sempre
   * recalculado para manter consistência:
   *
   * valor homogeneizado =
   * valor do metro quadrado × fator
   */
  const valorHomogeneizado =
    valorMetroQuadrado !== undefined
      ? arredondar(
          valorMetroQuadrado *
            fatorOferta,
          2,
        )
      : undefined;

  return {
    fonte: dados.fonte ?? null,

    endereco:
      dados.endereco ?? null,

    bairro: dados.bairro ?? null,

    cidade: dados.cidade ?? null,

    estado: dados.estado ?? null,

    tipoImovel:
      dados.tipoImovel ?? null,

    area: area ?? null,

    valorOferta:
      valorOferta ?? null,

    valorMetroQuadrado:
      valorMetroQuadrado ?? null,

    fatorOferta,

    valorHomogeneizado:
      valorHomogeneizado ?? null,

    link: dados.link ?? null,

    telefoneContato:
      dados.telefoneContato ?? null,

    observacoes:
      dados.observacoes ?? null,
  };
}

function revalidarPaginasAmostra(
  avaliacaoId: string,
  pesquisaId: string,
) {
  const pesquisaUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}`;

  revalidatePath(pesquisaUrl);

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/pesquisas`,
  );

  revalidatePath("/pesquisa-mercado");

  revalidatePath(
    `/pesquisa-mercado/${pesquisaId}`,
  );

  return pesquisaUrl;
}

export async function criarAmostraMercado(
  _estadoAnterior: AmostraMercadoActionState,
  formData: FormData,
): Promise<AmostraMercadoActionState> {
  const valores =
    obterValoresFormulario(formData);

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
        validacao.error.flatten()
          .fieldErrors,

      valores,
    };
  }

  const dados = validacao.data;

  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: dados.pesquisaId,

        avaliacaoId:
          dados.avaliacaoId,
      },

      select: {
        id: true,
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

  try {
    await prisma.amostraMercado.create({
      data: {
        pesquisaId: pesquisa.id,

        ...montarDadosAmostra(dados),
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

  const pesquisaUrl =
    revalidarPaginasAmostra(
      dados.avaliacaoId,
      dados.pesquisaId,
    );

  redirect(pesquisaUrl);
}

export async function atualizarAmostraMercado(
  amostraId: string,
  _estadoAnterior: AmostraMercadoActionState,
  formData: FormData,
): Promise<AmostraMercadoActionState> {
  const valores =
    obterValoresFormulario(formData);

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
        validacao.error.flatten()
          .fieldErrors,

      valores,
    };
  }

  const dados = validacao.data;

  const amostra =
    await prisma.amostraMercado.findFirst({
      where: {
        id: amostraId,

        pesquisaId:
          dados.pesquisaId,

        pesquisa: {
          avaliacaoId:
            dados.avaliacaoId,
        },
      },

      select: {
        id: true,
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

  try {
    await prisma.amostraMercado.update({
      where: {
        id: amostra.id,
      },

      data: montarDadosAmostra(dados),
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

  const pesquisaUrl =
    revalidarPaginasAmostra(
      dados.avaliacaoId,
      dados.pesquisaId,
    );

  revalidatePath(
    `${pesquisaUrl}` +
      `/amostras/${amostraId}/editar`,
  );

  redirect(pesquisaUrl);
}

export async function excluirAmostraMercado(
  formData: FormData,
) {
  const amostraId = obterTexto(
    formData,
    "amostraId",
  );

  const pesquisaId = obterTexto(
    formData,
    "pesquisaId",
  );

  const avaliacaoId = obterTexto(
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
        id: amostraId,

        pesquisaId,

        pesquisa: {
          avaliacaoId,
        },
      },

      select: {
        id: true,
      },
    });

  if (!amostra) {
    return;
  }

  try {
    await prisma.amostraMercado.delete({
      where: {
        id: amostra.id,
      },
    });
  } catch (error) {
    console.error(
      "Erro ao excluir amostra de mercado:",
      error,
    );

    return;
  }

  const pesquisaUrl =
    revalidarPaginasAmostra(
      avaliacaoId,
      pesquisaId,
    );

  redirect(pesquisaUrl);
}

export async function obterAmostraMercado(
  amostraId: string,
  pesquisaId: string,
  avaliacaoId: string,
) {
  return prisma.amostraMercado.findFirst({
    where: {
      id: amostraId,

      pesquisaId,

      pesquisa: {
        avaliacaoId,
      },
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
    },
  });
}