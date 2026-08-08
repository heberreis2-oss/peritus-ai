import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

type NovoLaudoPageProps = {
  searchParams: Promise<{
    avaliacaoId?: string;
  }>;
};

type DecimalLike = {
  toString(): string;
};

function gerarCodigoLaudo() {
  const agora = new Date();
  const ano = agora.getFullYear();

  const timestamp = agora
    .getTime()
    .toString()
    .slice(-6);

  const aleatorio = Math.floor(
    Math.random() * 900 + 100,
  );

  return `LAU-${ano}-${timestamp}${aleatorio}`;
}

function formatarNomeEnum(
  valor: string,
) {
  return valor
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(
      /\b\w/g,
      (letra) => letra.toUpperCase(),
    );
}

function formatarDataInput(
  data: Date | null,
) {
  if (!data) {
    return "";
  }

  return data
    .toISOString()
    .slice(0, 10);
}

function formatarMoeda(
  valor:
    | DecimalLike
    | number
    | null
    | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(
          valor.toString(),
        );

  if (!Number.isFinite(numero)) {
    return "Não informado";
  }

  return new Intl.NumberFormat(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  ).format(numero);
}

function formatarDecimal(
  valor:
    | DecimalLike
    | number
    | null
    | undefined,
  sufixo = "",
  casas = 2,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(
          valor.toString(),
        );

  if (!Number.isFinite(numero)) {
    return "Não informado";
  }

  const texto =
    new Intl.NumberFormat(
      "pt-BR",
      {
        minimumFractionDigits:
          casas,
        maximumFractionDigits:
          casas,
      },
    ).format(numero);

  return sufixo
    ? `${texto} ${sufixo}`
    : texto;
}

function formatarPercentualFator(
  valor:
    | DecimalLike
    | number
    | null
    | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(
          valor.toString(),
        );

  if (!Number.isFinite(numero)) {
    return "Não informado";
  }

  return new Intl.NumberFormat(
    "pt-BR",
    {
      style: "percent",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  ).format(numero);
}

function normalizarMetodo(
  metodo:
    | string
    | null
    | undefined,
) {
  return (metodo ?? "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    );
}

async function criarLaudo(
  formData: FormData,
) {
  "use server";

  const titulo = String(
    formData.get("titulo") ?? "",
  ).trim();

  const tipo = String(
    formData.get("tipo") ?? "",
  ).trim();

  const avaliacaoId = String(
    formData.get("avaliacaoId") ?? "",
  ).trim();

  const dataEmissaoInformada =
    String(
      formData.get(
        "dataEmissao",
      ) ?? "",
    ).trim();

  const descricaoImovel =
    String(
      formData.get(
        "descricaoImovel",
      ) ?? "",
    ).trim();

  const conclusao = String(
    formData.get("conclusao") ?? "",
  ).trim();

  const observacoes = String(
    formData.get("observacoes") ?? "",
  ).trim();

  if (!titulo) {
    throw new Error(
      "Informe o título do laudo.",
    );
  }

  if (!tipo) {
    throw new Error(
      "Informe o tipo do laudo.",
    );
  }

  if (!avaliacaoId) {
    throw new Error(
      "Vincule uma avaliação ao laudo.",
    );
  }

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id: avaliacaoId,
      },

      select: {
        id: true,
        clienteId: true,
        imovelId: true,
        finalidade: true,
        valorAvaliado: true,
        metodoAvaliacao: true,
        grauFundamentacao: true,
        responsavelTecnico: true,
        registroProfissional: true,
      },
    });

  if (!avaliacao) {
    throw new Error(
      "A avaliação vinculada não foi encontrada.",
    );
  }

  if (
    !avaliacao.clienteId ||
    !avaliacao.imovelId
  ) {
    throw new Error(
      "A avaliação precisa possuir cliente e imóvel vinculados.",
    );
  }

  const dataEmissao =
    dataEmissaoInformada
      ? new Date(
          `${dataEmissaoInformada}T12:00:00.000Z`,
        )
      : null;

  if (
    dataEmissao &&
    Number.isNaN(
      dataEmissao.getTime(),
    )
  ) {
    throw new Error(
      "A data de emissão informada é inválida.",
    );
  }

  let codigo =
    gerarCodigoLaudo();

  while (
    await prisma.laudo.findUnique({
      where: {
        codigo,
      },

      select: {
        id: true,
      },
    })
  ) {
    codigo =
      gerarCodigoLaudo();
  }

  await prisma.laudo.create({
    data: {
      codigo,
      titulo,
      tipo,

      clienteId:
        avaliacao.clienteId,

      imovelId:
        avaliacao.imovelId,

      avaliacaoId:
        avaliacao.id,

      finalidade:
        avaliacao.finalidade,

      dataEmissao,

      valorAvaliado:
        avaliacao.valorAvaliado,

      /*
       * Não inventamos mais um método
       * Comparativo quando a avaliação
       * não possui método informado.
       */
      metodoAvaliacao:
        avaliacao.metodoAvaliacao,

      grauFundamentacao:
        avaliacao.grauFundamentacao,

      responsavelTecnico:
        avaliacao.responsavelTecnico,

      registroProfissional:
        avaliacao.registroProfissional,

      descricaoImovel:
        descricaoImovel ||
        null,

      conclusao:
        conclusao || null,

      observacoes:
        observacoes || null,
    },
  });

  revalidatePath("/laudos");

  revalidatePath(
    `/avaliacoes/${avaliacao.id}`,
  );

  redirect("/laudos");
}

export default async function NovoLaudoPage({
  searchParams,
}: NovoLaudoPageProps) {
  const parametros =
    await searchParams;

  const avaliacaoIdInformada =
    typeof parametros.avaliacaoId ===
    "string"
      ? parametros.avaliacaoId
      : "";

  const [
    clientes,
    imoveis,
    avaliacoes,
  ] = await Promise.all([
    prisma.cliente.findMany({
      where: {
        status: "ATIVO",
      },

      select: {
        id: true,
        nome: true,
      },

      orderBy: {
        nome: "asc",
      },
    }),

    prisma.imovel.findMany({
      where: {
        status: "ATIVO",
      },

      select: {
        id: true,
        titulo: true,
        clienteId: true,
      },

      orderBy: {
        titulo: "asc",
      },
    }),

    prisma.avaliacao.findMany({
      where: {
        status: {
          not: "CANCELADA",
        },
      },

      select: {
        id: true,
        codigo: true,
        titulo: true,
        status: true,
        clienteId: true,
        imovelId: true,
        finalidade: true,
        dataReferencia: true,

        valorAvaliado: true,
        metodoAvaliacao: true,
        grauFundamentacao: true,
        grauPrecisao: true,

        responsavelTecnico: true,
        registroProfissional: true,

        calculoInvolutivo: {
          select: {
            pesquisaMercadoId:
              true,

            areaComercializavel:
              true,

            valorUnitarioReferencia:
              true,

            receitaGeralVendas:
              true,

            custosUrbanizacao:
              true,

            custosConstrucao:
              true,

            despesasAdicionais:
              true,

            lucroEmpreendedor:
              true,

            valorCalculado:
              true,

            valorAdotado:
              true,

            observacoes:
              true,
          },
        },

        cliente: {
          select: {
            nome: true,
            status: true,
          },
        },

        imovel: {
          select: {
            titulo: true,
            status: true,
          },
        },
      },

      orderBy: {
        atualizadoEm: "desc",
      },
    }),
  ]);

  const avaliacoesDisponiveis =
    avaliacoes.filter(
      (avaliacao) =>
        avaliacao.cliente
          ?.status ===
          "ATIVO" &&
        avaliacao.imovel
          ?.status ===
          "ATIVO",
    );

  const avaliacaoSelecionada =
    avaliacoesDisponiveis.find(
      (avaliacao) =>
        avaliacao.id ===
        avaliacaoIdInformada,
    ) ?? null;

  const clienteSelecionado =
    avaliacaoSelecionada
      ? clientes.find(
          (cliente) =>
            cliente.id ===
            avaliacaoSelecionada.clienteId,
        ) ?? null
      : null;

  const imovelSelecionado =
    avaliacaoSelecionada
      ? imoveis.find(
          (imovel) =>
            imovel.id ===
            avaliacaoSelecionada.imovelId,
        ) ?? null
      : null;

  /*
   * No schema atual, pesquisaMercadoId
   * é apenas um String? dentro de
   * CalculoInvolutivo. Por isso a
   * pesquisa é carregada separadamente.
   */
  const pesquisaInvolutivo =
    avaliacaoSelecionada
      ?.calculoInvolutivo
      ?.pesquisaMercadoId
      ? await prisma.pesquisaMercado.findFirst({
          where: {
            id:
              avaliacaoSelecionada
                .calculoInvolutivo
                .pesquisaMercadoId,

            avaliacaoId:
              avaliacaoSelecionada.id,
          },

          select: {
            id: true,
            codigo: true,
            titulo: true,
            tipologia: true,
            cidade: true,
            estado: true,
            bairroRegiao: true,

            _count: {
              select: {
                amostras:
                  true,
              },
            },
          },
        })
      : null;

  const tituloInicial =
    avaliacaoSelecionada &&
    imovelSelecionado
      ? `Laudo ${imovelSelecionado.titulo}`
      : "";

  const dataEmissaoInicial =
    formatarDataInput(
      avaliacaoSelecionada
        ?.dataReferencia ??
        null,
    );

  const finalidadeInicial =
    avaliacaoSelecionada
      ?.finalidade ?? "";

  const responsavelInicial =
    avaliacaoSelecionada
      ?.responsavelTecnico ??
    "";

  const registroInicial =
    avaliacaoSelecionada
      ?.registroProfissional ??
    "";

  const metodoInicial =
    avaliacaoSelecionada
      ?.metodoAvaliacao ??
    "";

  const grauFundamentacaoInicial =
    avaliacaoSelecionada
      ?.grauFundamentacao ??
    "";

  const grauPrecisaoInicial =
    avaliacaoSelecionada
      ?.grauPrecisao ??
    "";

  const calculoInvolutivo =
    avaliacaoSelecionada
      ?.calculoInvolutivo ??
    null;

  const ehInvolutivo =
    normalizarMetodo(
      metodoInicial,
    ).includes(
      "INVOLUTIVO",
    );

  return (
    <AppLayout
      title="Novo Laudo"
      subtitle="Cadastre as informações para emissão de um novo laudo"
      activeItem="Laudos"
    >
      <form
        action={criarLaudo}
        className="space-y-6"
      >
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Dados do Laudo
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label
                htmlFor="titulo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Título do laudo *
              </label>

              <input
                id="titulo"
                name="titulo"
                type="text"
                required
                defaultValue={
                  tituloInicial
                }
                placeholder="Ex.: Laudo de avaliação do imóvel residencial"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="avaliacaoId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Avaliação vinculada *
              </label>

              <select
                id="avaliacaoId"
                name="avaliacaoId"
                required
                defaultValue={
                  avaliacaoSelecionada
                    ?.id ?? ""
                }
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">
                  Selecione a avaliação
                </option>

                {avaliacoesDisponiveis.map(
                  (avaliacao) => (
                    <option
                      key={
                        avaliacao.id
                      }
                      value={
                        avaliacao.id
                      }
                    >
                      {
                        avaliacao.codigo
                      }
                      {" — "}
                      {
                        avaliacao.titulo
                      }
                      {" ("}
                      {formatarNomeEnum(
                        avaliacao.status,
                      )}
                      {")"}
                    </option>
                  ),
                )}
              </select>

              {avaliacoesDisponiveis.length ===
              0 ? (
                <p className="mt-2 text-xs text-amber-700">
                  Nenhuma avaliação válida está disponível.
                </p>
              ) : null}

              <p className="mt-2 text-xs text-slate-500">
                Cliente, imóvel, finalidade e dados técnicos são carregados da avaliação vinculada.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Cliente
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {clienteSelecionado
                  ?.nome ??
                  "Carregado pela avaliação selecionada"}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Imóvel
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {imovelSelecionado
                  ?.titulo ??
                  "Carregado pela avaliação selecionada"}
              </div>
            </div>

            <div>
              <label
                htmlFor="tipo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Tipo de laudo *
              </label>

              <select
                id="tipo"
                name="tipo"
                required
                defaultValue=""
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option
                  value=""
                  disabled
                >
                  Selecione o tipo
                </option>

                <option value="Avaliação Residencial">
                  Avaliação Residencial
                </option>

                <option value="Avaliação Comercial">
                  Avaliação Comercial
                </option>

                <option value="Perícia Judicial">
                  Perícia Judicial
                </option>

                <option value="Garantia Bancária">
                  Garantia Bancária
                </option>

                <option value="Inventário">
                  Inventário
                </option>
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
                defaultValue={
                  dataEmissaoInicial
                }
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Responsável técnico
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {responsavelInicial ||
                  "Não informado na avaliação"}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Registro profissional
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {registroInicial ||
                  "Não informado na avaliação"}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Informações da Avaliação
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Finalidade
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800">
                {finalidadeInicial
                  ? formatarNomeEnum(
                      finalidadeInicial,
                    )
                  : "Não informada"}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Valor avaliado
              </label>

              <div className="min-h-12 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
                {formatarMoeda(
                  avaliacaoSelecionada
                    ?.valorAvaliado,
                )}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Método de avaliação
              </label>

              <div className="min-h-12 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-900">
                {metodoInicial ||
                  "Não informado"}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Grau de fundamentação
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800">
                {grauFundamentacaoInicial ||
                  "Não informado"}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Grau de precisão
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800">
                {grauPrecisaoInicial ||
                  "Não informado"}
              </div>
            </div>
          </div>
        </section>

        {ehInvolutivo &&
        calculoInvolutivo ? (
          <section className="overflow-hidden rounded-xl border border-violet-200 bg-white shadow-sm">
            <div className="border-b border-violet-100 bg-violet-50 px-6 py-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
                Memória técnica
              </p>

              <h2 className="mt-2 text-xl font-bold text-violet-950">
                Método Involutivo
              </h2>

              <p className="mt-2 max-w-4xl text-sm leading-6 text-violet-900">
                Premissas de comercialização e memória do cálculo residual utilizadas na avaliação vinculada.
              </p>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Pesquisa de mercado utilizada
                </h3>

                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  {pesquisaInvolutivo ? (
                    <>
                      <p className="font-semibold text-slate-900">
                        {pesquisaInvolutivo.codigo}
                        {" — "}
                        {pesquisaInvolutivo.titulo}
                      </p>

                      <p className="mt-2 text-sm text-slate-600">
                        Produto pesquisado:{" "}
                        <strong>
                          {pesquisaInvolutivo.tipologia
                            ? formatarNomeEnum(
                                pesquisaInvolutivo.tipologia,
                              )
                            : "Não informado"}
                        </strong>
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        Região:{" "}
                        {[
                          pesquisaInvolutivo.bairroRegiao,
                          pesquisaInvolutivo.cidade,
                          pesquisaInvolutivo.estado,
                        ]
                          .filter(Boolean)
                          .join(" — ") ||
                          "Não informada"}
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        Elementos cadastrados:{" "}
                        <strong>
                          {pesquisaInvolutivo._count.amostras}
                        </strong>
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-amber-800">
                      O cálculo registra uma pesquisa de mercado, mas ela não foi localizada nesta avaliação.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Formação da Receita Geral de Vendas
                </h3>

                <div className="mt-3 grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Área comercializável
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {formatarDecimal(
                        calculoInvolutivo.areaComercializavel,
                        "m²",
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Valor unitário de referência
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {calculoInvolutivo.valorUnitarioReferencia
                        ? `${formatarMoeda(
                            calculoInvolutivo.valorUnitarioReferencia,
                          )}/m²`
                        : "Não informado"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                      VGV
                    </p>

                    <p className="mt-2 text-xl font-bold text-emerald-900">
                      {formatarMoeda(
                        calculoInvolutivo.receitaGeralVendas,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
                  <p className="text-sm text-blue-900">
                    <strong>Memória:</strong>{" "}
                    {formatarDecimal(
                      calculoInvolutivo.areaComercializavel,
                      "m²",
                    )}{" "}
                    ×{" "}
                    {calculoInvolutivo.valorUnitarioReferencia
                      ? `${formatarMoeda(
                          calculoInvolutivo.valorUnitarioReferencia,
                        )}/m²`
                      : "valor unitário não informado"}
                    {" = "}
                    <strong>
                      {formatarMoeda(
                        calculoInvolutivo.receitaGeralVendas,
                      )}
                    </strong>
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Custos e resultado residual
                </h3>

                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Custos de urbanização
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarMoeda(
                        calculoInvolutivo.custosUrbanizacao,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Custos de construção
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarMoeda(
                        calculoInvolutivo.custosConstrucao,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Despesas adicionais
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarMoeda(
                        calculoInvolutivo.despesasAdicionais,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Lucro do empreendedor
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarPercentualFator(
                        calculoInvolutivo.lucroEmpreendedor,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                    <p className="text-xs text-blue-700">
                      Valor residual calculado
                    </p>

                    <p className="mt-1 text-lg font-bold text-blue-950">
                      {formatarMoeda(
                        calculoInvolutivo.valorCalculado,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs text-emerald-700">
                      Valor adotado
                    </p>

                    <p className="mt-1 text-lg font-bold text-emerald-950">
                      {formatarMoeda(
                        calculoInvolutivo.valorAdotado,
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {calculoInvolutivo.observacoes ? (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                    Observações do cálculo
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                    {calculoInvolutivo.observacoes}
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Descrição e conclusão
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
                rows={5}
                placeholder="Descreva as características do imóvel..."
                className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="conclusao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Conclusão do laudo
              </label>

              <textarea
                id="conclusao"
                name="conclusao"
                rows={5}
                placeholder="Digite a conclusão da avaliação..."
                className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="observacoes"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Observações adicionais
              </label>

              <textarea
                id="observacoes"
                name="observacoes"
                rows={4}
                placeholder="Digite informações adicionais..."
                className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href={
              avaliacaoSelecionada
                ? `/avaliacoes/${avaliacaoSelecionada.id}`
                : "/laudos"
            }
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Cancelar
          </Link>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Salvar Laudo
          </button>
        </div>
      </form>
    </AppLayout>
  );
}