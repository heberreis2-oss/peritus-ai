"use server";

import { analisarPesquisaMercado } from "@/lib/calculos/analiseMercado";

import {
  calcularValorLocativo,
} from "@/lib/calculos/valorLocativo";

import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type ValorLocativoActionState = {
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

export async function salvarValorLocativo(
  avaliacaoId: string,
  _estadoAnterior:
    ValorLocativoActionState,
  formData: FormData,
): Promise<ValorLocativoActionState> {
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

  const areaAdotada =
    converterNumero(
      obterTexto(
        formData,
        "areaAdotada",
      ),
    );

  const valorUnitarioReferencia =
    converterNumero(
      obterTexto(
        formData,
        "valorUnitarioReferencia",
      ),
    );

  const valorAdotado =
    converterNumero(
      obterTexto(
        formData,
        "valorAdotado",
      ),
    );

  const justificativaAreaAdotada =
    obterTexto(
      formData,
      "justificativaAreaAdotada",
    );

  const observacoes =
    obterTexto(
      formData,
      "observacoes",
    );

  if (!pesquisaMercadoId) {
    return {
      sucesso: false,
      mensagem:
        "Selecione a pesquisa de mercado de locação utilizada.",
    };
  }

  if (
    areaAdotada === null ||
    areaAdotada <= 0
  ) {
    return {
      sucesso: false,
      mensagem:
        "Informe uma área adotada válida e maior que zero.",
    };
  }

  if (
    valorUnitarioReferencia ===
      null ||
    valorUnitarioReferencia <= 0
  ) {
    return {
      sucesso: false,
      mensagem:
        "Informe um valor unitário locativo de referência válido e maior que zero.",
    };
  }

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
        finalidade: true,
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

  if (
    avaliacao.finalidade !==
    "LOCACAO"
  ) {
    return {
      sucesso: false,
      mensagem:
        "O cálculo de valor locativo deve ser utilizado em avaliação com finalidade de locação.",
    };
  }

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
        finalidade: true,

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
        "A pesquisa selecionada não pertence a esta avaliação.",
    };
  }

  if (
    pesquisa.finalidade !==
    "LOCACAO"
  ) {
    return {
      sucesso: false,
      mensagem:
        "A pesquisa selecionada precisa ter finalidade de locação.",
    };
  }

  if (
    pesquisa.status !==
    "CONCLUIDA"
  ) {
    return {
      sucesso: false,
      mensagem:
        "Finalize a pesquisa de mercado antes de utilizá-la no cálculo do valor locativo.",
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

  const analise = analisarPesquisaMercado(pesquisa.amostras);
  if (analise.motivoBloqueio) return { sucesso: false, mensagem: analise.motivoBloqueio };

  const resultado =
    calcularValorLocativo({
      areaAdotada,

      valorUnitarioReferencia,

      valorAdotado,
    });

  if (!resultado.calculado) {
    return {
      sucesso: false,
      mensagem:
        resultado
          .motivoNaoCalculado ??
        "Não foi possível calcular o valor locativo.",
    };
  }

  try {
    await prisma.$transaction([
      prisma.calculoValorLocativo.upsert({
        where: {
          avaliacaoId:
            id,
        },

        create: {
          avaliacaoId:
            id,

          pesquisaMercadoId:
            pesquisa.id,

          areaAdotada:
            resultado.areaAdotada,

          valorUnitarioReferencia:
            resultado
              .valorUnitarioReferencia,

          valorLocativoCalculado:
            resultado
              .valorLocativoCalculado,

          valorAdotado:
            resultado
              .valorAdotado,

          justificativaAreaAdotada:
            justificativaAreaAdotada ||
            null,

          observacoes:
            observacoes ||
            null,
        },

        update: {
          pesquisaMercadoId:
            pesquisa.id,

          areaAdotada:
            resultado.areaAdotada,

          valorUnitarioReferencia:
            resultado
              .valorUnitarioReferencia,

          valorLocativoCalculado:
            resultado
              .valorLocativoCalculado,

          valorAdotado:
            resultado
              .valorAdotado,

          justificativaAreaAdotada:
            justificativaAreaAdotada ||
            null,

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
            "Método comparativo direto de dados de mercado",
        },
      }),
    ]);
  } catch (erro) {
    console.error(
      "Erro ao salvar valor locativo:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível salvar o cálculo do valor locativo.",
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