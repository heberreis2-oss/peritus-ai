import AppLayout from "@/components/AppLayout";
import { FinalidadeAvaliacao } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

type EditarLaudoPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const statusOptions = [
  { value: "RASCUNHO", label: "Rascunho" },
  { value: "EM_ELABORACAO", label: "Em elaboração" },
  { value: "REVISAO", label: "Em revisão" },
  { value: "CONCLUIDO", label: "Concluído" },
  { value: "CANCELADO", label: "Cancelado" },
];

function texto(formData: FormData, campo: string) {
  const valor = formData.get(campo);

  if (typeof valor !== "string") {
    return "";
  }

  return valor.trim();
}

function textoOpcional(formData: FormData, campo: string) {
  const valor = texto(formData, campo);
  return valor || null;
}

function dataOpcional(formData: FormData, campo: string) {
  const valor = texto(formData, campo);

  if (!valor) {
    return null;
  }

  const data = new Date(`${valor}T12:00:00.000Z`);

  if (Number.isNaN(data.getTime())) {
    return null;
  }

  return data;
}

function numeroOpcional(formData: FormData, campo: string) {
  const valor = texto(formData, campo);

  if (!valor) {
    return null;
  }

  const normalizado = valor
    .replace(/\./g, "")
    .replace(",", ".");

  const numero = Number(normalizado);

  return Number.isFinite(numero) ? numero : null;
}

function dataParaInput(data: Date | null) {
  if (!data) {
    return "";
  }

  return data.toISOString().slice(0, 10);
}

function decimalParaInput(valor: unknown) {
  if (valor === null || valor === undefined) {
    return "";
  }

  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return "";
  }

  return numero.toFixed(2);
}


type DecimalLike = {
  toString(): string;
};

function numeroDecimal(
  valor: DecimalLike | number | null | undefined,
) {
  if (valor === null || valor === undefined) {
    return null;
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(valor.toString());

  return Number.isFinite(numero) ? numero : null;
}

function formatarMoeda(
  valor: DecimalLike | number | null | undefined,
) {
  const numero = numeroDecimal(valor);

  if (numero === null) {
    return "Não informado";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numero);
}

function formatarDecimal(
  valor: DecimalLike | number | null | undefined,
  casas = 2,
) {
  const numero = numeroDecimal(valor);

  if (numero === null) {
    return "Não informado";
  }

  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(numero);
}

function formatarFator(
  valor: DecimalLike | number | null | undefined,
) {
  return formatarDecimal(valor, 4);
}

function normalizarMetodo(
  metodo: string | null | undefined,
) {
  return (metodo ?? "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

async function regenerarConclusaoLaudo(
  id: string,
) {
  "use server";

  const laudo = await prisma.laudo.findUnique({
    where: {
      id,
    },

    select: {
      id: true,
      avaliacaoId: true,
    },
  });

  if (!laudo) {
    throw new Error("Laudo não encontrado.");
  }

  if (!laudo.avaliacaoId) {
    throw new Error(
      "Este laudo não possui uma avaliação vinculada.",
    );
  }

  const avaliacao = await prisma.avaliacao.findUnique({
    where: {
      id: laudo.avaliacaoId,
    },

    select: {
      id: true,
      clienteId: true,
      imovelId: true,
      finalidade: true,
      dataReferencia: true,
      valorAvaliado: true,
      metodoAvaliacao: true,
      grauFundamentacao: true,
      responsavelTecnico: true,
      registroProfissional: true,

      calculoEvolutivo: {
        select: {
          pesquisaMercadoId: true,
          valorUnitarioTerreno: true,
          areaTerrenoAdotada: true,
          valorTerreno: true,
          areaConstruida: true,
          justificativaAreaAdotada: true,
          custoUnitario: true,
          fatorDepreciacao: true,
          valorBenfeitorias: true,
          fatorComercializacao: true,
          valorCalculado: true,
          valorAdotado: true,
          observacoes: true,
        },
      },

      calculoQuantificacaoCusto: {
        select: {
          areaConstruida: true,
          justificativaAreaAdotada: true,
          custoUnitario: true,
          custoReproducao: true,
          fatorDepreciacao: true,
          valorCalculado: true,
          valorAdotado: true,
          fonteCusto: true,
          observacoes: true,
        },
      },

      calculoInvolutivo: {
        select: {
          pesquisaMercadoId: true,
          areaComercializavel: true,
          valorUnitarioReferencia: true,
          receitaGeralVendas: true,
          custosUrbanizacao: true,
          custosConstrucao: true,
          despesasAdicionais: true,
          lucroEmpreendedor: true,
          valorCalculado: true,
          valorAdotado: true,
          observacoes: true,
        },
      },
    },
  });

  if (!avaliacao) {
    throw new Error(
      "A avaliação vinculada ao laudo não foi encontrada.",
    );
  }

  const metodoNormalizado = normalizarMetodo(
    avaliacao.metodoAvaliacao,
  );

  const ehEvolutivo =
    metodoNormalizado.includes("EVOLUTIVO");

  const ehInvolutivo =
    metodoNormalizado.includes("INVOLUTIVO");

  const ehQuantificacaoCusto =
    !ehEvolutivo &&
    !ehInvolutivo &&
    (metodoNormalizado.includes("QUANTIFICACAO") ||
      metodoNormalizado.includes("CUSTO"));

  const partes: string[] = [];

  if (
    ehEvolutivo &&
    avaliacao.calculoEvolutivo
  ) {
    const calculo = avaliacao.calculoEvolutivo;

    partes.push(
      "Para a presente avaliação foi adotado o Método Evolutivo.",
    );

    let pesquisa:
      | {
          codigo: string;
          titulo: string;
          quantidadeElementos: number;
        }
      | null = null;

    if (calculo.pesquisaMercadoId) {
      const pesquisaEncontrada =
        await prisma.pesquisaMercado.findFirst({
          where: {
            id: calculo.pesquisaMercadoId,
            avaliacaoId: avaliacao.id,
          },

          select: {
            codigo: true,
            titulo: true,
            _count: {
              select: {
                amostras: true,
              },
            },
          },
        });

      if (pesquisaEncontrada) {
        pesquisa = {
          codigo: pesquisaEncontrada.codigo,
          titulo: pesquisaEncontrada.titulo,
          quantidadeElementos:
            pesquisaEncontrada._count.amostras,
        };
      }
    }

    if (pesquisa) {
      partes.push(
        `O valor do terreno foi fundamentado pela pesquisa de mercado ${pesquisa.codigo} — ${pesquisa.titulo}, composta por ${pesquisa.quantidadeElementos} ${
          pesquisa.quantidadeElementos === 1
            ? "elemento"
            : "elementos"
        } de mercado.`,
      );
    }

    if (
      calculo.areaTerrenoAdotada &&
      calculo.valorUnitarioTerreno &&
      calculo.valorTerreno
    ) {
      partes.push(
        `Considerando a área de terreno de ${formatarDecimal(
          calculo.areaTerrenoAdotada,
        )} m² e o valor unitário de referência de ${formatarMoeda(
          calculo.valorUnitarioTerreno,
        )}/m², obteve-se o valor do terreno de ${formatarMoeda(
          calculo.valorTerreno,
        )}.`,
      );
    }

    const areaConstruida = numeroDecimal(
      calculo.areaConstruida,
    );

    const custoUnitario = numeroDecimal(
      calculo.custoUnitario,
    );

    const custoReproducao =
      areaConstruida !== null &&
      custoUnitario !== null
        ? areaConstruida * custoUnitario
        : null;

    if (
      areaConstruida !== null &&
      custoUnitario !== null &&
      custoReproducao !== null
    ) {
      partes.push(
        `Para as benfeitorias, considerou-se área construída de ${formatarDecimal(
          areaConstruida,
        )} m² e custo unitário de reprodução de ${formatarMoeda(
          custoUnitario,
        )}/m², resultando em custo de reprodução de ${formatarMoeda(
          custoReproducao,
        )}.`,
      );
    }

    const fatorDepreciacao = numeroDecimal(
      calculo.fatorDepreciacao,
    );

    if (
      fatorDepreciacao !== null &&
      calculo.valorBenfeitorias
    ) {
      const depreciacaoPercentual =
        (1 - fatorDepreciacao) * 100;

      partes.push(
        `Aplicado o fator de depreciação de ${formatarFator(
          fatorDepreciacao,
        )}, correspondente a uma depreciação de ${formatarDecimal(
          depreciacaoPercentual,
        )}%, obteve-se o valor das benfeitorias de ${formatarMoeda(
          calculo.valorBenfeitorias,
        )}.`,
      );
    }

    const valorTerreno = numeroDecimal(
      calculo.valorTerreno,
    );

    const valorBenfeitorias = numeroDecimal(
      calculo.valorBenfeitorias,
    );

    const subtotal =
      valorTerreno !== null &&
      valorBenfeitorias !== null
        ? valorTerreno + valorBenfeitorias
        : null;

    if (subtotal !== null) {
      partes.push(
        `A soma do valor do terreno e das benfeitorias corresponde a ${formatarMoeda(
          subtotal,
        )}.`,
      );
    }

    if (
      calculo.fatorComercializacao &&
      calculo.valorCalculado
    ) {
      partes.push(
        `Aplicado o fator de comercialização de ${formatarFator(
          calculo.fatorComercializacao,
        )}, o valor do imóvel determinado pelo Método Evolutivo corresponde a ${formatarMoeda(
          calculo.valorCalculado,
        )}.`,
      );
    }

    const valorAdotado =
      calculo.valorAdotado ??
      calculo.valorCalculado ??
      avaliacao.valorAvaliado;

    if (valorAdotado) {
      partes.push(
        `O valor adotado para a avaliação é de ${formatarMoeda(
          valorAdotado,
        )}.`,
      );
    }

    if (
      calculo.justificativaAreaAdotada?.trim()
    ) {
      partes.push(
        `Justificativa técnica da área adotada: ${calculo.justificativaAreaAdotada.trim()}`,
      );
    }

    if (calculo.observacoes?.trim()) {
      partes.push(
        `Observações do Método Evolutivo: ${calculo.observacoes.trim()}`,
      );
    }
  } else if (
    ehQuantificacaoCusto &&
    avaliacao.calculoQuantificacaoCusto
  ) {
    const calculo =
      avaliacao.calculoQuantificacaoCusto;

    partes.push(
      "Para a presente avaliação foi adotado o Método da Quantificação do Custo.",
    );

    if (
      calculo.areaConstruida &&
      calculo.custoUnitario &&
      calculo.custoReproducao
    ) {
      partes.push(
        `Considerou-se área construída de ${formatarDecimal(
          calculo.areaConstruida,
        )} m² e custo unitário de reprodução de ${formatarMoeda(
          calculo.custoUnitario,
        )}/m², resultando em custo de reprodução de ${formatarMoeda(
          calculo.custoReproducao,
        )}.`,
      );
    }

    if (
      calculo.fatorDepreciacao &&
      calculo.valorCalculado
    ) {
      partes.push(
        `Aplicado o fator de depreciação de ${new Intl.NumberFormat(
          "pt-BR",
          {
            style: "percent",
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          },
        ).format(
          numeroDecimal(
            calculo.fatorDepreciacao,
          ) ?? 0,
        )}, obteve-se o valor calculado das benfeitorias de ${formatarMoeda(
          calculo.valorCalculado,
        )}.`,
      );
    }

    const valorAdotado =
      calculo.valorAdotado ??
      calculo.valorCalculado ??
      avaliacao.valorAvaliado;

    if (valorAdotado) {
      partes.push(
        `O valor adotado para a avaliação é de ${formatarMoeda(
          valorAdotado,
        )}.`,
      );
    }

    if (calculo.fonteCusto?.trim()) {
      partes.push(
        `Fonte do custo unitário informada: ${calculo.fonteCusto.trim()}.`,
      );
    }
  } else if (
    ehInvolutivo &&
    avaliacao.calculoInvolutivo
  ) {
    const calculo = avaliacao.calculoInvolutivo;

    partes.push(
      "Para a presente avaliação foi adotado o Método Involutivo.",
    );

    if (
      calculo.areaComercializavel &&
      calculo.valorUnitarioReferencia &&
      calculo.receitaGeralVendas
    ) {
      partes.push(
        `Considerou-se área comercializável de ${formatarDecimal(
          calculo.areaComercializavel,
        )} m² e valor unitário de referência de ${formatarMoeda(
          calculo.valorUnitarioReferencia,
        )}/m², resultando em Receita Geral de Vendas de ${formatarMoeda(
          calculo.receitaGeralVendas,
        )}.`,
      );
    }

    const custos: string[] = [];

    if (calculo.custosUrbanizacao) {
      custos.push(
        `urbanização: ${formatarMoeda(
          calculo.custosUrbanizacao,
        )}`,
      );
    }

    if (calculo.custosConstrucao) {
      custos.push(
        `construção: ${formatarMoeda(
          calculo.custosConstrucao,
        )}`,
      );
    }

    if (calculo.despesasAdicionais) {
      custos.push(
        `despesas adicionais: ${formatarMoeda(
          calculo.despesasAdicionais,
        )}`,
      );
    }

    if (custos.length > 0) {
      partes.push(
        `Foram considerados os seguintes custos e despesas: ${custos.join(
          "; ",
        )}.`,
      );
    }

    if (calculo.lucroEmpreendedor) {
      partes.push(
        `O lucro do empreendedor foi considerado pelo fator ${formatarFator(
          calculo.lucroEmpreendedor,
        )}.`,
      );
    }

    if (calculo.valorCalculado) {
      partes.push(
        `O valor residual calculado pelo Método Involutivo corresponde a ${formatarMoeda(
          calculo.valorCalculado,
        )}.`,
      );
    }

    const valorAdotado =
      calculo.valorAdotado ??
      calculo.valorCalculado ??
      avaliacao.valorAvaliado;

    if (valorAdotado) {
      partes.push(
        `O valor adotado para a avaliação é de ${formatarMoeda(
          valorAdotado,
        )}.`,
      );
    }
  } else {
    partes.push(
      `A avaliação foi desenvolvida pelo método ${
        avaliacao.metodoAvaliacao ||
        "informado na avaliação"
      }.`,
    );

    if (avaliacao.valorAvaliado) {
      partes.push(
        `O valor adotado para a avaliação é de ${formatarMoeda(
          avaliacao.valorAvaliado,
        )}.`,
      );
    }
  }

  if (avaliacao.dataReferencia) {
    partes.push(
      `Data de referência da avaliação: ${new Intl.DateTimeFormat(
        "pt-BR",
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          timeZone: "UTC",
        },
      ).format(avaliacao.dataReferencia)}.`,
    );
  }

  const conclusao = partes.join("\n\n");

  await prisma.laudo.update({
    where: {
      id,
    },

    data: {
      clienteId:
        avaliacao.clienteId,

      imovelId:
        avaliacao.imovelId,

      finalidade:
        avaliacao.finalidade,

      valorAvaliado:
        avaliacao.valorAvaliado,

      metodoAvaliacao:
        avaliacao.metodoAvaliacao,

      grauFundamentacao:
        avaliacao.grauFundamentacao,

      responsavelTecnico:
        avaliacao.responsavelTecnico,

      registroProfissional:
        avaliacao.registroProfissional,

      conclusao:
        conclusao || null,
    },
  });

  revalidatePath("/laudos");
  revalidatePath(`/laudos/${id}`);
  revalidatePath(`/laudos/${id}/editar`);

  redirect(`/laudos/${id}/editar`);
}

async function atualizarLaudo(id: string, formData: FormData) {
  "use server";

  const codigo = texto(formData, "codigo");
  const titulo = texto(formData, "titulo");
  const tipo = texto(formData, "tipo");
  const finalidade = texto(formData, "finalidade");
  const clienteId = texto(formData, "clienteId");
  const imovelId = texto(formData, "imovelId");
  const avaliacaoId = textoOpcional(formData, "avaliacaoId");
  const status = texto(formData, "status");

  if (
    !codigo ||
    !titulo ||
    !tipo ||
    !finalidade ||
    !clienteId ||
    !imovelId ||
    !status
  ) {
    throw new Error("Preencha todos os campos obrigatórios.");
  }

  await prisma.laudo.update({
    where: {
      id,
    },
    data: {
      codigo,
      titulo,
      tipo,
      finalidade: finalidade as FinalidadeAvaliacao,
      clienteId,
      imovelId,
      avaliacaoId,
      dataEmissao: dataOpcional(formData, "dataEmissao"),
      valorAvaliado: numeroOpcional(formData, "valorAvaliado"),
      metodoAvaliacao: textoOpcional(formData, "metodoAvaliacao"),
      grauFundamentacao: textoOpcional(formData, "grauFundamentacao"),
      responsavelTecnico: textoOpcional(formData, "responsavelTecnico"),
      registroProfissional: textoOpcional(
        formData,
        "registroProfissional",
      ),
      descricaoImovel: textoOpcional(formData, "descricaoImovel"),
      conclusao: textoOpcional(formData, "conclusao"),
      observacoes: textoOpcional(formData, "observacoes"),
      arquivoUrl: textoOpcional(formData, "arquivoUrl"),
      status: status as never,
    },
  });

  revalidatePath("/laudos");
  revalidatePath(`/laudos/${id}`);
  revalidatePath(`/laudos/${id}/editar`);

  redirect(`/laudos/${id}`);
}

export default async function EditarLaudoPage({
  params,
}: EditarLaudoPageProps) {
  const { id } = await params;

  const [laudo, clientes, imoveis, avaliacoes] = await Promise.all([
    prisma.laudo.findUnique({
      where: {
        id,
      },
    }),

    prisma.cliente.findMany({
      orderBy: {
        nome: "asc",
      },
      select: {
        id: true,
        codigo: true,
        nome: true,
        cpfCnpj: true,
      },
    }),

    prisma.imovel.findMany({
      orderBy: {
        titulo: "asc",
      },
      select: {
        id: true,
        codigo: true,
        titulo: true,
        logradouro: true,
        numero: true,
        bairro: true,
        cidade: true,
        estado: true,
      },
    }),

    prisma.avaliacao.findMany({
      where: {
        excluidoEm: null,
      },
      orderBy: {
        criadoEm: "desc",
      },
      select: {
        id: true,
        codigo: true,
        titulo: true,
        status: true,
      },
    }),
  ]);

  if (!laudo) {
    notFound();
  }

  const finalidades =
    Object.values(FinalidadeAvaliacao) as FinalidadeAvaliacao[];

  const atualizarLaudoComId = atualizarLaudo.bind(null, laudo.id);

  const regenerarConclusaoComId =
    regenerarConclusaoLaudo.bind(
      null,
      laudo.id,
    );

  return (
    <AppLayout
      title="Editar Laudo"
      subtitle={`Atualize as informações do laudo ${laudo.codigo}`}
      activeItem="Laudos"
    >
      {laudo.avaliacaoId ? (
        <section className="mb-6 rounded-xl border border-blue-200 bg-blue-50 p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-blue-950">
                Atualizar dados pela avaliação vinculada
              </h2>

              <p className="mt-1 max-w-3xl text-sm leading-6 text-blue-900">
                Use esta ação quando o método ou o cálculo da avaliação tiver sido alterado. A conclusão será regenerada conforme o método atual e os dados técnicos do laudo serão sincronizados. O texto atual só será substituído quando você clicar no botão.
              </p>
            </div>

            <form action={regenerarConclusaoComId}>
              <button
                type="submit"
                className="inline-flex shrink-0 items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                Regenerar conclusão pela avaliação
              </button>
            </form>
          </div>
        </section>
      ) : (
        <section className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm text-amber-900">
            Vincule uma avaliação ao laudo para habilitar a regeneração automática da conclusão.
          </p>
        </section>
      )}

      <form action={atualizarLaudoComId} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-900">
              Identificação do laudo
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Os campos marcados com * são obrigatórios.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="codigo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Código *
              </label>
              <input
                id="codigo"
                name="codigo"
                type="text"
                required
                defaultValue={laudo.codigo}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="status"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Status *
              </label>
              <select
                id="status"
                name="status"
                required
                defaultValue={laudo.status}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                {statusOptions.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="titulo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Título *
              </label>
              <input
                id="titulo"
                name="titulo"
                type="text"
                required
                defaultValue={laudo.titulo}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="tipo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Tipo de laudo *
              </label>
              <input
                id="tipo"
                name="tipo"
                type="text"
                required
                defaultValue={laudo.tipo}
                placeholder="Ex.: Laudo de avaliação imobiliária"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="finalidade"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Finalidade *
              </label>
              <select
                id="finalidade"
                name="finalidade"
                required
                defaultValue={laudo.finalidade ?? ""}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                {finalidades.map((finalidade) => (
                  <option key={finalidade} value={finalidade}>
                    {finalidade
                      .toLowerCase()
                      .replaceAll("_", " ")
                      .replace(/\b\w/g, (letra) => letra.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="dataEmissao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Data de emissão
              </label>
              <input
                id="dataEmissao"
                name="dataEmissao"
                type="date"
                defaultValue={dataParaInput(laudo.dataEmissao)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="valorAvaliado"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Valor avaliado
              </label>
              <input
                id="valorAvaliado"
                name="valorAvaliado"
                type="number"
                min="0"
                step="0.01"
                defaultValue={decimalParaInput(laudo.valorAvaliado)}
                placeholder="0,00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-6 text-lg font-semibold text-slate-900">
            Vínculos
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="clienteId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Cliente *
              </label>
              <select
                id="clienteId"
                name="clienteId"
                required
                defaultValue={laudo.clienteId ?? ""}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Selecione o cliente</option>
                {clientes.map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.codigo} - {cliente.nome}
                    {cliente.cpfCnpj ? ` - ${cliente.cpfCnpj}` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="imovelId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Imóvel *
              </label>
              <select
                id="imovelId"
                name="imovelId"
                required
                defaultValue={laudo.imovelId ?? ""}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Selecione o imóvel</option>
                {imoveis.map((imovel) => {
                  const localizacao = [
                    imovel.logradouro,
                    imovel.numero,
                    imovel.bairro,
                    imovel.cidade,
                    imovel.estado,
                  ]
                    .filter(Boolean)
                    .join(" - ");

                  return (
                    <option key={imovel.id} value={imovel.id}>
                      {imovel.codigo} - {imovel.titulo}
                      {localizacao ? ` - ${localizacao}` : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="avaliacaoId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Avaliação vinculada
              </label>
              <select
                id="avaliacaoId"
                name="avaliacaoId"
                defaultValue={laudo.avaliacaoId ?? ""}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Nenhuma avaliação vinculada</option>
                {avaliacoes.map((avaliacao) => (
                  <option key={avaliacao.id} value={avaliacao.id}>
                    {avaliacao.codigo} - {avaliacao.titulo} -{" "}
                    {avaliacao.status
                      .toLowerCase()
                      .replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-6 text-lg font-semibold text-slate-900">
            Informações técnicas
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="metodoAvaliacao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Método de avaliação
              </label>
              <input
                id="metodoAvaliacao"
                name="metodoAvaliacao"
                type="text"
                defaultValue={laudo.metodoAvaliacao ?? ""}
                placeholder="Ex.: Método comparativo direto de dados de mercado"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="grauFundamentacao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Grau de fundamentação
              </label>
              <input
                id="grauFundamentacao"
                name="grauFundamentacao"
                type="text"
                defaultValue={laudo.grauFundamentacao ?? ""}
                placeholder="Ex.: Grau II"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="responsavelTecnico"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Responsável técnico
              </label>
              <input
                id="responsavelTecnico"
                name="responsavelTecnico"
                type="text"
                defaultValue={laudo.responsavelTecnico ?? ""}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="registroProfissional"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Registro profissional
              </label>
              <input
                id="registroProfissional"
                name="registroProfissional"
                type="text"
                defaultValue={laudo.registroProfissional ?? ""}
                placeholder="Ex.: CREA, CAU ou CNAI"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="arquivoUrl"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                URL do arquivo
              </label>
              <input
                id="arquivoUrl"
                name="arquivoUrl"
                type="url"
                defaultValue={laudo.arquivoUrl ?? ""}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-6 text-lg font-semibold text-slate-900">
            Conteúdo do laudo
          </h2>

          <div className="space-y-5">
            <div>
              <label
                htmlFor="descricaoImovel"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Descrição do imóvel
              </label>
              <textarea
                id="descricaoImovel"
                name="descricaoImovel"
                rows={6}
                defaultValue={laudo.descricaoImovel ?? ""}
                className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="conclusao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Conclusão
              </label>
              <textarea
                id="conclusao"
                name="conclusao"
                rows={6}
                defaultValue={laudo.conclusao ?? ""}
                className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="observacoes"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Observações
              </label>
              <textarea
                id="observacoes"
                name="observacoes"
                rows={4}
                defaultValue={laudo.observacoes ?? ""}
                className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:justify-end">
          <Link
            href={`/laudos/${laudo.id}`}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancelar
          </Link>

          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            Salvar alterações
          </button>
        </div>
      </form>
    </AppLayout>
  );
}
