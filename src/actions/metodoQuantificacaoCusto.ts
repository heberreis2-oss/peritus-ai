"use server";

import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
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

function converterDecimalPrisma(
  valor:
    | number
    | {
        toString(): string;
      }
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

  return Number.isFinite(numero)
    ? numero
    : null;
}

function numerosDiferentes(
  primeiro: number,
  segundo: number,
) {
  return (
    Math.abs(
      primeiro - segundo,
    ) > 0.0001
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

export async function salvarMetodoQuantificacaoCusto(
  avaliacaoId: string,
  _estadoAnterior: MetodoQuantificacaoCustoActionState,
  formData: FormData,
): Promise<MetodoQuantificacaoCustoActionState> {
  await exigirUsuarioAutenticado();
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

  const justificativaAreaAdotada =
    obterTexto(
      formData,
      "justificativaAreaAdotada",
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

  /*
   * =========================================================
   * BUSCA A AVALIAÇÃO E A ÁREA CADASTRADA NO IMÓVEL
   * =========================================================
   */

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id: avaliacaoId,
      },

      select: {
        id: true,

        imovel: {
          select: {
            areaConstruida: true,
          },
        },
      },
    });

  if (!avaliacao) {
    return {
      sucesso: false,

      mensagem:
        "A avaliação não foi encontrada.",
    };
  }

  const areaConstruidaCadastrada =
    converterDecimalPrisma(
      avaliacao.imovel
        ?.areaConstruida,
    );

  /*
   * =========================================================
   * VALIDAÇÃO DA DIVERGÊNCIA DA ÁREA
   * =========================================================
   *
   * Se existir área cadastrada no imóvel e o perito utilizar
   * uma área diferente no cálculo, a justificativa técnica
   * passa a ser obrigatória.
   */

  const areaFoiAlterada =
    areaConstruida !== null &&
    areaConstruidaCadastrada !== null &&
    numerosDiferentes(
      areaConstruida,
      areaConstruidaCadastrada,
    );

  if (
    areaFoiAlterada &&
    !justificativaAreaAdotada
  ) {
    erros.justificativaAreaAdotada = [
      "Informe a justificativa técnica para utilizar uma área diferente da cadastrada no imóvel.",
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

  /*
   * =========================================================
   * CÁLCULO
   * =========================================================
   */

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

  /*
   * =========================================================
   * JUSTIFICATIVA A SER SALVA
   * =========================================================
   *
   * Se a área adotada for igual à cadastrada, não existe
   * divergência e a justificativa é removida.
   */

  const justificativaParaSalvar =
    areaFoiAlterada
      ? justificativaAreaAdotada
      : null;

  /*
   * =========================================================
   * PERSISTÊNCIA
   * =========================================================
   */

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

          justificativaAreaAdotada:
            justificativaParaSalvar,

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

          justificativaAreaAdotada:
            justificativaParaSalvar,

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

  /*
   * =========================================================
   * REVALIDAÇÃO
   * =========================================================
   */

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
      areaFoiAlterada
        ? "Método da Quantificação do Custo calculado e salvo com a justificativa técnica da área adotada."
        : "Método da Quantificação do Custo calculado e salvo com sucesso.",
  };
}