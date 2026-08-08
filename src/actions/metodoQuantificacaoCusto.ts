"use server";

import { prisma } from "@/lib/prisma";
import {
  calcularMetodoQuantificacaoCusto,
} from "@/lib/calculos/metodoQuantificacaoCusto";

import {
  revalidatePath,
} from "next/cache";

export type MetodoQuantificacaoCustoActionState = {
  sucesso: boolean;
  mensagem: string;

  erros?: Record<
    string,
    string[]
  >;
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

export async function salvarMetodoQuantificacaoCusto(
  avaliacaoId: string,
  _estadoAnterior: MetodoQuantificacaoCustoActionState,
  formData: FormData,
): Promise<MetodoQuantificacaoCustoActionState> {
  const areaConstruida =
    converterNumero(
      obterTexto(
        formData,
        "areaConstruida",
      ),
    );

  const custoUnitario =
    converterNumero(
      obterTexto(
        formData,
        "custoUnitario",
      ),
    );

  const fatorDepreciacao =
    converterNumero(
      obterTexto(
        formData,
        "fatorDepreciacao",
      ),
    );

  const valorAdotado =
    converterNumero(
      obterTexto(
        formData,
        "valorAdotado",
      ),
    );

  const fonteCusto =
    obterTexto(
      formData,
      "fonteCusto",
    ).trim();

  const observacoes =
    obterTexto(
      formData,
      "observacoes",
    ).trim();

  const erros: Record<
    string,
    string[]
  > = {};

  if (
    areaConstruida === null ||
    areaConstruida <= 0
  ) {
    erros.areaConstruida = [
      "Informe uma área construída maior que zero.",
    ];
  }

  if (
    custoUnitario === null ||
    custoUnitario <= 0
  ) {
    erros.custoUnitario = [
      "Informe um custo unitário maior que zero.",
    ];
  }

  if (
    fatorDepreciacao === null ||
    fatorDepreciacao < 0 ||
    fatorDepreciacao > 1
  ) {
    erros.fatorDepreciacao = [
      "O fator de depreciação deve estar entre 0 e 1.",
    ];
  }

  if (
    valorAdotado !== null &&
    valorAdotado <= 0
  ) {
    erros.valorAdotado = [
      "O valor adotado deve ser maior que zero.",
    ];
  }

  if (
    Object.keys(erros).length >
    0
  ) {
    return {
      sucesso: false,
      mensagem:
        "Verifique os campos informados.",
      erros,
    };
  }

  const resultado =
    calcularMetodoQuantificacaoCusto({
      areaConstruida:
        areaConstruida!,
      custoUnitario:
        custoUnitario!,
      fatorDepreciacao:
        fatorDepreciacao!,
      valorAdotado,
    });

  if (
    !resultado.calculado ||
    resultado.valorCalculado ===
      null ||
    resultado.valorAdotado ===
      null
  ) {
    return {
      sucesso: false,

      mensagem:
        resultado.motivoNaoCalculado ??
        "Não foi possível calcular o Método da Quantificação do Custo.",
    };
  }

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id: avaliacaoId,
      },

      select: {
        id: true,
      },
    });

  if (!avaliacao) {
    return {
      sucesso: false,

      mensagem:
        "A avaliação não foi encontrada.",
    };
  }

  try {
    await prisma.$transaction([
      prisma.calculoQuantificacaoCusto.upsert({
        where: {
          avaliacaoId,
        },

        create: {
          avaliacaoId,

          areaConstruida:
            resultado.areaConstruida,

          custoUnitario:
            resultado.custoUnitario,

          custoReproducao:
            resultado.custoReproducao,

          fatorDepreciacao:
            resultado.fatorDepreciacao,

          valorCalculado:
            resultado.valorCalculado,

          valorAdotado:
            resultado.valorAdotado,

          fonteCusto:
            fonteCusto || null,

          observacoes:
            observacoes || null,
        },

        update: {
          areaConstruida:
            resultado.areaConstruida,

          custoUnitario:
            resultado.custoUnitario,

          custoReproducao:
            resultado.custoReproducao,

          fatorDepreciacao:
            resultado.fatorDepreciacao,

          valorCalculado:
            resultado.valorCalculado,

          valorAdotado:
            resultado.valorAdotado,

          fonteCusto:
            fonteCusto || null,

          observacoes:
            observacoes || null,
        },
      }),

      prisma.avaliacao.update({
        where: {
          id: avaliacaoId,
        },

        data: {
          valorAvaliado:
            resultado.valorAdotado,

          status:
            "EM_ANDAMENTO",
        },
      }),
    ]);
  } catch (error) {
    console.error(
      "Erro ao salvar Método da Quantificação do Custo:",
      error,
    );

    return {
      sucesso: false,

      mensagem:
        "Não foi possível salvar o cálculo da Quantificação do Custo.",
    };
  }

  revalidatePath(
    `/avaliacoes/${avaliacaoId}`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/editar`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/resultado`,
  );

  revalidatePath(
    `/avaliacoes/${avaliacaoId}/laudo`,
  );

  return {
    sucesso: true,

    mensagem:
      "Método da Quantificação do Custo calculado e salvo com sucesso.",
  };
}