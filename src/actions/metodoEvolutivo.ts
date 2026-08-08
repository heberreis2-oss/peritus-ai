"use server";

import { calcularMetodoEvolutivo } from "@/lib/calculos/metodoEvolutivo";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type MetodoEvolutivoActionState = {
  sucesso: boolean;
  mensagem: string;
};

function obterTexto(
  formData: FormData,
  campo: string,
) {
  const valor = formData.get(campo);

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
      ultimaVirgula > ultimoPonto
        ? texto
            .replace(/\./g, "")
            .replace(",", ".")
        : texto.replace(/,/g, "");
  } else if (possuiVirgula) {
    normalizado =
      texto.replace(",", ".");
  }

  const numero =
    Number(normalizado);

  return Number.isFinite(numero)
    ? numero
    : null;
}

export async function salvarMetodoEvolutivo(
  avaliacaoId: string,
  _estadoAnterior: MetodoEvolutivoActionState,
  formData: FormData,
): Promise<MetodoEvolutivoActionState> {
  const id =
    avaliacaoId.trim();

  if (!id) {
    return {
      sucesso: false,
      mensagem:
        "Não foi possível identificar a avaliação.",
    };
  }

  const valorTerreno =
    converterNumero(
      obterTexto(
        formData,
        "valorTerreno",
      ),
    );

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

  const fatorComercializacao =
    converterNumero(
      obterTexto(
        formData,
        "fatorComercializacao",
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

  if (
    valorTerreno === null ||
    areaConstruida === null ||
    custoUnitario === null ||
    fatorDepreciacao === null ||
    fatorComercializacao === null
  ) {
    return {
      sucesso: false,
      mensagem:
        "Preencha corretamente todos os campos obrigatórios do Método Evolutivo.",
    };
  }

  const resultado =
    calcularMetodoEvolutivo({
      valorTerreno,
      areaConstruida,
      custoUnitario,
      fatorDepreciacao,
      fatorComercializacao,
      valorAdotado,
    });

  if (!resultado.calculado) {
    return {
      sucesso: false,
      mensagem:
        resultado.motivoNaoCalculado ??
        "Não foi possível calcular o Método Evolutivo.",
    };
  }

  try {
    const avaliacao =
      await prisma.avaliacao.findUnique({
        where: {
          id,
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

    await prisma.$transaction([
      prisma.calculoEvolutivo.upsert({
        where: {
          avaliacaoId: id,
        },

        create: {
          avaliacaoId: id,

          valorTerreno:
            resultado.valorTerreno,

          areaConstruida:
            resultado.areaConstruida,

          custoUnitario:
            resultado.custoUnitario,

          fatorDepreciacao:
            resultado.fatorDepreciacao,

          valorBenfeitorias:
            resultado.valorBenfeitorias,

          fatorComercializacao:
            resultado.fatorComercializacao,

          valorCalculado:
            resultado.valorCalculado,

          valorAdotado:
            resultado.valorAdotado,

          observacoes:
            observacoes || null,
        },

        update: {
          valorTerreno:
            resultado.valorTerreno,

          areaConstruida:
            resultado.areaConstruida,

          custoUnitario:
            resultado.custoUnitario,

          fatorDepreciacao:
            resultado.fatorDepreciacao,

          valorBenfeitorias:
            resultado.valorBenfeitorias,

          fatorComercializacao:
            resultado.fatorComercializacao,

          valorCalculado:
            resultado.valorCalculado,

          valorAdotado:
            resultado.valorAdotado,

          observacoes:
            observacoes || null,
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
            "Método evolutivo",
        },
      }),
    ]);
  } catch (erro) {
    console.error(
      "Erro ao salvar Método Evolutivo:",
      erro,
    );

    return {
      sucesso: false,
      mensagem:
        "Não foi possível salvar o cálculo do Método Evolutivo.",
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
    `/avaliacoes/${id}/resultado`,
  );

  revalidatePath(
    `/avaliacoes/${id}/laudo`,
  );

  /*
   * Depois que o cálculo foi salvo
   * corretamente, retorna para o
   * Centro da Avaliação.
   */
  redirect(
    `/avaliacoes/${id}`,
  );
}