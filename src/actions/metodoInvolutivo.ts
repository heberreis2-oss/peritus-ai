"use server";

import { analisarPesquisaMercado } from "@/lib/calculos/analiseMercado";

import {
  calcularMetodoInvolutivo,
} from "@/lib/calculos/metodoInvolutivo";

import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type MetodoInvolutivoActionState = {
  sucesso: boolean;
  mensagem: string;
};

function obterTexto(
  formData: FormData,
  campo: string,
) {
  const valor =
    formData.get(campo);

  return typeof valor === "string"
    ? valor.trim()
    : "";
}

function converterNumero(
  valor: string,
): number | null {
  const texto = valor
    .trim()
    .replace(/\s/g, "");

  if (!texto) {
    return null;
  }

  const possuiVirgula =
    texto.includes(",");

  const possuiPonto =
    texto.includes(".");

  let normalizado = texto;

  if (
    possuiVirgula &&
    possuiPonto
  ) {
    const ultimaVirgula =
      texto.lastIndexOf(",");

    const ultimoPonto =
      texto.lastIndexOf(".");

    normalizado =
      ultimaVirgula >
      ultimoPonto
        ? texto
            .replace(/\./g, "")
            .replace(",", ".")
        : texto.replace(/,/g, "");
  } else if (possuiVirgula) {
    normalizado =
      texto.replace(",", ".");
  } else if (possuiPonto) {
    const partes =
      texto.split(".");

    const pareceMilhar =
      partes.length > 1 &&
      partes
        .slice(1)
        .every(
          (parte) =>
            parte.length === 3,
        );

    if (pareceMilhar) {
      normalizado =
        texto.replace(/\./g, "");
    }
  }

  const numero =
    Number(normalizado);

  return Number.isFinite(numero)
    ? numero
    : null;
}

function arredondarDuasCasas(
  valor: number,
) {
  return (
    Math.round(
      (valor +
        Number.EPSILON) *
        100,
    ) / 100
  );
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

export async function salvarMetodoInvolutivo(
  avaliacaoId: string,
  _estadoAnterior:
    MetodoInvolutivoActionState,
  formData: FormData,
): Promise<MetodoInvolutivoActionState> {
  await exigirUsuarioAutenticado();
  const id =
    avaliacaoId.trim();

  if (!id) {
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar a avaliação.",
    };
  }

  const pesquisaMercadoId =
    obterTexto(
      formData,
      "pesquisaMercadoId",
    );

  const areaComercializavel =
    converterNumero(
      obterTexto(
        formData,
        "areaComercializavel",
      ),
    );

  const valorUnitarioReferencia =
    converterNumero(
      obterTexto(
        formData,
        "valorUnitarioReferencia",
      ),
    );

  const custosUrbanizacao =
    converterNumero(
      obterTexto(
        formData,
        "custosUrbanizacao",
      ),
    );

  const custosConstrucao =
    converterNumero(
      obterTexto(
        formData,
        "custosConstrucao",
      ),
    );

  const despesasAdicionais =
    converterNumero(
      obterTexto(
        formData,
        "despesasAdicionais",
      ),
    );

  const lucroEmpreendedor =
    converterNumero(
      obterTexto(
        formData,
        "lucroEmpreendedor",
      ),
    );

  const valorAdotado =
    converterNumero(
      obterTexto(
        formData,
        "valorAdotado",
      ),
    );

  const observacoes =
    obterTexto(
      formData,
      "observacoes",
    );

  /*
   * Pesquisa de mercado
   */
  if (!pesquisaMercadoId) {
    return {
      sucesso: false,
      mensagem:
        "Selecione a pesquisa de mercado utilizada para fundamentar o empreendimento hipotético.",
    };
  }

  /*
   * Área comercializável
   */
  if (
    areaComercializavel ===
      null ||
    areaComercializavel <= 0
  ) {
    return {
      sucesso: false,
      mensagem:
        "Informe uma área comercializável válida e maior que zero.",
    };
  }

  /*
   * Valor unitário
   */
  if (
    valorUnitarioReferencia ===
      null ||
    valorUnitarioReferencia <=
      0
  ) {
    return {
      sucesso: false,
      mensagem:
        "Informe um valor unitário de referência válido e maior que zero.",
    };
  }

  /*
   * Custos obrigatórios
   */
  if (
    custosUrbanizacao ===
      null ||
    custosConstrucao ===
      null ||
    despesasAdicionais ===
      null ||
    lucroEmpreendedor ===
      null
  ) {
    return {
      sucesso: false,
      mensagem:
        "Preencha corretamente os custos, despesas e a taxa de lucro do Método Involutivo.",
    };
  }

  /*
   * Confere avaliação.
   */
  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
        metodoAvaliacao: true,
      },
    });

  if (!avaliacao) {
    return {
      sucesso: false,
      mensagem:
        "A avaliação não foi encontrada.",
    };
  }

  /*
   * A pesquisa precisa pertencer
   * à mesma avaliação.
   */
  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id:
          pesquisaMercadoId,

        avaliacaoId:
          id,
      },

      select: {
        id: true,
        amostras: { select: { id: true, valorHomogeneizado: true } },
        codigo: true,
        titulo: true,
        status: true,

        _count: {
          select: {
            amostras: true,
          },
        },
      },
    });

  if (!pesquisa) {
    return {
      sucesso: false,
      mensagem:
        "A pesquisa de mercado selecionada não pertence a esta avaliação.",
    };
  }

  if (
    pesquisa.status !==
    "CONCLUIDA"
  ) {
    return {
      sucesso: false,
      mensagem:
        "Finalize a pesquisa de mercado antes de utilizá-la no cálculo do Método Involutivo.",
    };
  }

  if (
    pesquisa._count.amostras <
    1
  ) {
    return {
      sucesso: false,
      mensagem:
        "A pesquisa selecionada não possui elementos de mercado cadastrados.",
    };
  }

  const analisePesquisa = analisarPesquisaMercado(pesquisa.amostras);
  if (analisePesquisa.motivoBloqueio) return { sucesso: false, mensagem: analisePesquisa.motivoBloqueio };

  /*
   * Formação automática do VGV:
   *
   * VGV =
   * área comercializável
   * ×
   * valor unitário de referência
   */
  const receitaGeralVendas =
    arredondarDuasCasas(
      areaComercializavel *
        valorUnitarioReferencia,
    );

  const resultado =
    calcularMetodoInvolutivo({
      receitaGeralVendas,

      custosUrbanizacao,

      custosConstrucao,

      despesasAdicionais,

      lucroEmpreendedor,

      valorAdotado,
    });

  if (!resultado.calculado) {
    return {
      sucesso: false,
      mensagem:
        resultado.motivoNaoCalculado ??
        "Não foi possível calcular o Método Involutivo.",
    };
  }

  try {
    await prisma.$transaction([
      prisma.calculoInvolutivo.upsert({
        where: {
          avaliacaoId:
            id,
        },

        create: {
          avaliacaoId:
            id,

          pesquisaMercadoId:
            pesquisa.id,

          areaComercializavel:
            areaComercializavel,

          valorUnitarioReferencia:
            valorUnitarioReferencia,

          receitaGeralVendas:
            resultado.receitaGeralVendas,

          custosUrbanizacao:
            resultado.custosUrbanizacao,

          custosConstrucao:
            resultado.custosConstrucao,

          despesasAdicionais:
            resultado.despesasAdicionais,

          lucroEmpreendedor:
            resultado.lucroEmpreendedor,

          valorCalculado:
            resultado.valorCalculado,

          valorAdotado:
            resultado.valorAdotado,

          observacoes:
            observacoes ||
            null,
        },

        update: {
          pesquisaMercadoId:
            pesquisa.id,

          areaComercializavel:
            areaComercializavel,

          valorUnitarioReferencia:
            valorUnitarioReferencia,

          receitaGeralVendas:
            resultado.receitaGeralVendas,

          custosUrbanizacao:
            resultado.custosUrbanizacao,

          custosConstrucao:
            resultado.custosConstrucao,

          despesasAdicionais:
            resultado.despesasAdicionais,

          lucroEmpreendedor:
            resultado.lucroEmpreendedor,

          valorCalculado:
            resultado.valorCalculado,

          valorAdotado:
            resultado.valorAdotado,

          observacoes:
            observacoes ||
            null,
        },
      }),

      prisma.avaliacao.update({
        where: {
          id,
        },

        data: {
          valorAvaliado:
            resultado.valorAdotado,

          metodoAvaliacao:
            "Método involutivo",
        },
      }),
    ]);
  } catch (erro) {
    console.error(
      "Erro ao salvar Método Involutivo:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível salvar o cálculo do Método Involutivo.",
    };
  }

  revalidatePath("/");
  revalidatePath("/avaliacoes");

  revalidatePath(
    `/avaliacoes/${id}`,
  );

  revalidatePath(
    `/avaliacoes/${id}/editar`,
  );

  revalidatePath(
    `/avaliacoes/${id}/pesquisas`,
  );

  revalidatePath(
    `/avaliacoes/${id}/resultado`,
  );

  revalidatePath(
    `/avaliacoes/${id}/laudo`,
  );

  redirect(
    `/avaliacoes/${id}`,
  );
}