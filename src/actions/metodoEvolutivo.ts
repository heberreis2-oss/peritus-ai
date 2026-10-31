"use server";

import { analisarPesquisaMercado } from "@/lib/calculos/analiseMercado";

import { calcularMetodoEvolutivo } from "@/lib/calculos/metodoEvolutivo";
import { prisma } from "@/lib/prisma";
import { obterUsuarioSessao } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

export type MetodoEvolutivoActionState = {
  sucesso: boolean;
  mensagem: string;

  erros?: Record<
    string,
    string[]
  >;
};

type DecimalLike = {
  toString(): string;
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

  let normalizado =
    texto;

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

function decimalParaNumero(
  valor:
    | DecimalLike
    | number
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

function calcularMedia(
  valores: number[],
): number | null {
  if (
    valores.length === 0
  ) {
    return null;
  }

  const soma =
    valores.reduce(
      (
        acumulado,
        valor,
      ) =>
        acumulado + valor,
      0,
    );

  return arredondarDuasCasas(
    soma /
      valores.length,
  );
}

function numerosDiferentes(
  primeiro: number,
  segundo: number,
) {
  return (
    Math.abs(
      primeiro -
        segundo,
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

export async function salvarMetodoEvolutivo(
  avaliacaoId: string,
  _estadoAnterior:
    MetodoEvolutivoActionState,
  formData: FormData,
): Promise<MetodoEvolutivoActionState> {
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

  /*
   * =========================================================
   * DADOS DO FORMULÁRIO
   * =========================================================
   */

  const pesquisaMercadoId =
    obterTexto(
      formData,
      "pesquisaMercadoId",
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

  const justificativaAreaAdotada =
    obterTexto(
      formData,
      "justificativaAreaAdotada",
    );

  /*
   * =========================================================
   * VALIDAÇÕES BÁSICAS
   * =========================================================
   */

  const erros: Record<
    string,
    string[]
  > = {};

  if (!pesquisaMercadoId) {
    erros.pesquisaMercadoId = [
      "Selecione a pesquisa de mercado utilizada para determinar o valor do terreno.",
    ];
  }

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
      "Informe um custo unitário da construção maior que zero.",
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
    fatorComercializacao ===
      null ||
    fatorComercializacao <= 0
  ) {
    erros.fatorComercializacao = [
      "O fator de comercialização deve ser maior que zero.",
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
   * AVALIAÇÃO + DADOS HERDADOS DO IMÓVEL
   * =========================================================
   */

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id,
      },

      select: {
        id: true,

        imovel: {
          select: {
            id: true,

            areaTerreno:
              true,

            areaConstruida:
              true,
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

  if (!avaliacao.imovel) {
    return {
      sucesso: false,

      mensagem:
        "A avaliação não possui imóvel vinculado.",
    };
  }

  const areaTerrenoCadastrada =
    decimalParaNumero(
      avaliacao.imovel
        .areaTerreno,
    );

  const areaConstruidaCadastrada =
    decimalParaNumero(
      avaliacao.imovel
        .areaConstruida,
    );

  /*
   * A área do terreno usada no
   * Método Evolutivo é herdada
   * diretamente do cadastro do imóvel.
   */
  if (
    areaTerrenoCadastrada ===
      null ||
    areaTerrenoCadastrada <= 0
  ) {
    erros.areaTerreno = [
      "O imóvel precisa possuir uma área de terreno cadastrada para utilização do Método Evolutivo.",
    ];
  }

  /*
   * =========================================================
   * JUSTIFICATIVA DA ÁREA CONSTRUÍDA
   * =========================================================
   */

  const areaConstruidaFoiAlterada =
    areaConstruida !== null &&
    areaConstruidaCadastrada !==
      null &&
    numerosDiferentes(
      areaConstruida,
      areaConstruidaCadastrada,
    );

  if (
    areaConstruidaFoiAlterada &&
    !justificativaAreaAdotada
  ) {
    erros.justificativaAreaAdotada =
      [
        "Informe a justificativa técnica para utilizar uma área construída diferente da cadastrada no imóvel.",
      ];
  }

  /*
   * =========================================================
   * PESQUISA DE MERCADO
   * =========================================================
   */

  let pesquisa:
    | {
        id: string;
        codigo: string;
        titulo: string;
        status: string;
        amostras: {
          id: string;
          valorHomogeneizado:
            DecimalLike | null;
        }[];
      }
    | null = null;

  if (pesquisaMercadoId) {
    pesquisa =
      await prisma.pesquisaMercado.findFirst({
        where: {
          id:
            pesquisaMercadoId,

          avaliacaoId:
            id,
        },

        select: {
          id: true,
          codigo: true,
          titulo: true,
          status: true,

          amostras: {
            select: {
              id: true,
              valorHomogeneizado:
                true,
            },
          },
        },
      });

    if (!pesquisa) {
      erros.pesquisaMercadoId = [
        "A pesquisa de mercado selecionada não pertence a esta avaliação.",
      ];
    } else {
      if (
        pesquisa.status !==
        "CONCLUIDA"
      ) {
        erros.pesquisaMercadoId = [
          "Finalize a pesquisa de mercado antes de utilizá-la no Método Evolutivo.",
        ];
      }

      if (
        pesquisa.amostras.length <
        1
      ) {
        erros.pesquisaMercadoId = [
          "A pesquisa selecionada não possui amostras de mercado.",
        ];
      }
    }
  }

  /*
   * Se já encontrou algum problema,
   * não prossegue para o cálculo.
   */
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
   * VALOR UNITÁRIO DO TERRENO
   * =========================================================
   *
   * Utiliza a média dos valores
   * homogeneizados válidos da
   * pesquisa selecionada.
   */

  const analisePesquisa = analisarPesquisaMercado(pesquisa!.amostras);
  if (analisePesquisa.motivoBloqueio) return { sucesso: false, mensagem: analisePesquisa.motivoBloqueio };

  const valoresHomogeneizados =
    pesquisa!.amostras
      .map((amostra) =>
        decimalParaNumero(
          amostra.valorHomogeneizado,
        ),
      )
      .filter(
        (
          valor,
        ): valor is number =>
          valor !== null &&
          Number.isFinite(valor) &&
          valor > 0,
      );

  const valorUnitarioTerreno =
    calcularMedia(
      valoresHomogeneizados,
    );

  if (
    valorUnitarioTerreno ===
      null ||
    valorUnitarioTerreno <= 0
  ) {
    return {
      sucesso: false,

      mensagem:
        "A pesquisa selecionada não possui valores homogeneizados válidos para determinar o valor do terreno.",

      erros: {
        pesquisaMercadoId: [
          "Cadastre e homogeneíze corretamente os elementos da pesquisa.",
        ],
      },
    };
  }

  /*
   * =========================================================
   * VALOR DO TERRENO
   * =========================================================
   *
   * Valor do terreno =
   * área do terreno cadastrada
   * ×
   * valor unitário médio da pesquisa
   */

  const areaTerrenoAdotada =
    areaTerrenoCadastrada!;

  const valorTerreno =
    arredondarDuasCasas(
      areaTerrenoAdotada *
        valorUnitarioTerreno,
    );

  /*
   * =========================================================
   * CÁLCULO DO MÉTODO EVOLUTIVO
   * =========================================================
   */

  const resultado =
    calcularMetodoEvolutivo({
      valorTerreno,

      areaConstruida:
        areaConstruida!,

      custoUnitario:
        custoUnitario!,

      fatorDepreciacao:
        fatorDepreciacao!,

      fatorComercializacao:
        fatorComercializacao!,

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

  /*
   * Se voltou a utilizar a área
   * cadastrada, limpa eventual
   * justificativa antiga.
   */
  const justificativaParaSalvar =
    areaConstruidaFoiAlterada
      ? justificativaAreaAdotada
      : null;

  /*
   * =========================================================
   * PERSISTÊNCIA
   * =========================================================
   */

  try {
    await prisma.$transaction([
      prisma.calculoEvolutivo.upsert({
        where: {
          avaliacaoId:
            id,
        },

        create: {
          avaliacaoId:
            id,

          pesquisaMercadoId:
            pesquisa!.id,

          valorUnitarioTerreno,

          areaTerrenoAdotada,

          valorTerreno:
            resultado.valorTerreno,

          areaConstruida:
            resultado.areaConstruida,

          justificativaAreaAdotada:
            justificativaParaSalvar,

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
          pesquisaMercadoId:
            pesquisa!.id,

          valorUnitarioTerreno,

          areaTerrenoAdotada,

          valorTerreno:
            resultado.valorTerreno,

          areaConstruida:
            resultado.areaConstruida,

          justificativaAreaAdotada:
            justificativaParaSalvar,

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

          status:
            "EM_ANDAMENTO",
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

  /*
   * =========================================================
   * REVALIDAÇÃO
   * =========================================================
   */

  revalidatePath("/");
  revalidatePath(
    "/avaliacoes",
  );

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
