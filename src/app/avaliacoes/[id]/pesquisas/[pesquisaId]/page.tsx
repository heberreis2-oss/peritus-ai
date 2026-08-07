import PesquisaPrincipalButton from "@/components/pesquisas/PesquisaPrincipalButton";
import AppLayout from "@/components/AppLayout";
import ExcluirAmostraButton from "@/components/pesquisas/ExcluirAmostraButton";
import FinalizarPesquisaButton from "@/components/pesquisas/FinalizarPesquisaButtonTeste";
import { analisarPesquisaMercado } from "@/lib/avaliacoes/comparativo/analiseMercado";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

type PesquisaMercadoPageProps = {
  params: Promise<{
    id: string;
    pesquisaId: string;
  }>;
};

type ValorDecimal = {
  toString(): string;
};

function formatarData(data: Date | null) {
  if (!data) {
    return "Não informada";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(data);
}

function formatarDecimal(
  valor: ValorDecimal | null,
  sufixo?: string,
) {
  if (valor === null) {
    return "Não informado";
  }

  const numero = Number(valor.toString());

  const texto = new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numero);

  return sufixo ? `${texto} ${sufixo}` : texto;
}

function formatarNumero(
  valor: number | null,
  casasDecimais = 2,
) {
  if (valor === null) {
    return "Não calculado";
  }

  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: casasDecimais,
    maximumFractionDigits: casasDecimais,
  }).format(valor);
}

function formatarMoeda(valor: ValorDecimal | null) {
  if (valor === null) {
    return "Não informado";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(valor.toString()));
}

function formatarMoedaNumero(
  valor: number | null,
) {
  if (valor === null) {
    return "Não calculado";
  }

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
}

function formatarMoedaMetroQuadrado(
  valor: ValorDecimal | null,
) {
  if (valor === null) {
    return "Não informado";
  }

  const moeda = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(valor.toString()));

  return `${moeda}/m²`;
}

function formatarMoedaMetroQuadradoNumero(
  valor: number | null,
) {
  if (valor === null) {
    return "Não calculado";
  }

  const moeda = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);

  return `${moeda}/m²`;
}

function formatarFator(valor: ValorDecimal | null) {
  if (valor === null) {
    return "Não informado";
  }

  return new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  }).format(Number(valor.toString()));
}

function formatarTextoEnum(valor: string | null) {
  if (!valor) {
    return "Não informado";
  }

  return valor
    .toLowerCase()
    .split("_")
    .map(
      (parte) =>
        parte.charAt(0).toUpperCase() +
        parte.slice(1),
    )
    .join(" ");
}

function obterClasseStatus(status: string) {
  switch (status) {
    case "CONCLUIDA":
      return "border-emerald-200 bg-emerald-50 text-emerald-700";

    case "EM_ANDAMENTO":
      return "border-amber-200 bg-amber-50 text-amber-700";

    case "CANCELADA":
      return "border-red-200 bg-red-50 text-red-700";

    default:
      return "border-slate-200 bg-slate-100 text-slate-700";
  }
}

export default async function PesquisaMercadoPage({
  params,
}: PesquisaMercadoPageProps) {
  const {
    id: avaliacaoId,
    pesquisaId,
  } = await params;

  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: pesquisaId,
        avaliacaoId,
      },

      include: {
        avaliacao: {
          select: {
            id: true,
            codigo: true,
            titulo: true,
          },
        },

        amostras: {
          orderBy: {
            criadoEm: "desc",
          },
        },

        _count: {
          select: {
            amostras: true,
          },
        },
      },
    });

  if (!pesquisa || !pesquisa.avaliacao) {
    notFound();
  }

  const avaliacao = pesquisa.avaliacao;

  const pesquisasUrl =
    `/avaliacoes/${avaliacaoId}/pesquisas`;

  const editarUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}/editar`;

  const novaAmostraUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}` +
    `/amostras/nova`;

  const analise = analisarPesquisaMercado(
    pesquisa.amostras,
  );

  const estatisticas =
    analise.estatisticasSaneadas;

  return (
    <AppLayout
      title="Pesquisa de Mercado"
      subtitle={`${avaliacao.codigo} — ${avaliacao.titulo}`}
      activeItem="Avaliações"
    >
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link
              href={pesquisasUrl}
              className="text-sm font-semibold text-blue-700 transition hover:text-blue-800"
            >
              ← Voltar para pesquisas
            </Link>

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                {pesquisa.titulo}
              </h2>

              <span
                className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${obterClasseStatus(
                  pesquisa.status,
                )}`}
              >
                {formatarTextoEnum(
                  pesquisa.status,
                )}
              </span>
            </div>

            <p className="mt-2 text-sm text-slate-500">
              Código: {pesquisa.codigo}
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
  <PesquisaPrincipalButton
    pesquisaId={pesquisa.id}
    principal={pesquisa.principal}
  />

  <Link
    href={editarUrl}
    className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
  >
    Editar pesquisa
  </Link>
</div>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Amostras
            </p>

            <p className="mt-2 text-2xl font-bold text-slate-900">
              {pesquisa._count.amostras}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Data da pesquisa
            </p>

            <p className="mt-2 text-base font-semibold text-slate-900">
              {formatarData(
                pesquisa.dataPesquisa,
              )}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Finalidade
            </p>

            <p className="mt-2 text-base font-semibold text-slate-900">
              {formatarTextoEnum(
                pesquisa.finalidade,
              )}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Tipologia
            </p>

            <p className="mt-2 text-base font-semibold text-slate-900">
              {formatarTextoEnum(
                pesquisa.tipologia,
              )}
            </p>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Resultado do saneamento
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Resultado automático da análise das amostras pelo
              critério de Chauvenet.
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
              <p className="text-sm font-medium text-blue-700">
                Valor unitário adotado
              </p>

              <p className="mt-2 text-xl font-bold text-blue-900">
                {formatarMoedaMetroQuadradoNumero(
                  analise.valorUnitarioAdotado,
                )}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5">
              <p className="text-sm font-medium text-slate-600">
                Amostras iniciais
              </p>

              <p className="mt-2 text-2xl font-bold text-slate-900">
                {analise.quantidadeInicial}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="text-sm font-medium text-emerald-700">
                Amostras aceitas
              </p>

              <p className="mt-2 text-2xl font-bold text-emerald-900">
                {analise.quantidadeFinal}
              </p>
            </div>

            <div className="rounded-xl border border-red-200 bg-red-50 p-5">
              <p className="text-sm font-medium text-red-700">
                Amostras excluídas
              </p>

              <p className="mt-2 text-2xl font-bold text-red-900">
                {analise.quantidadeExcluida}
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-sm text-slate-700">
              {analise.quantidadeValida === 0
                ? "Nenhuma amostra válida está disponível para o saneamento."
                : analise.houveSaneamento
                  ? `O saneamento excluiu ${analise.quantidadeExcluida} ${
                      analise.quantidadeExcluida === 1
                        ? "amostra"
                        : "amostras"
                    } considerada(s) discrepante(s).`
                  : "Nenhuma amostra discrepante foi identificada pelo critério de Chauvenet."}
            </p>

            {analise.quantidadeIgnorada > 0 ? (
              <p className="mt-2 text-sm text-amber-700">
                {analise.quantidadeIgnorada} {analise.quantidadeIgnorada === 1
                  ? "amostra foi ignorada"
                  : "amostras foram ignoradas"} por não possuir valor
                homogeneizado válido.
              </p>
            ) : null}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Análise estatística saneada
            </h3>

            <p className="mt-1 text-sm text-slate-500">
              Indicadores calculados com base nos
              valores unitários homogeneizados das
              amostras.
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
              <p className="text-sm font-medium text-blue-700">
                Média
              </p>

              <p className="mt-2 text-xl font-bold text-blue-900">
                {formatarMoedaMetroQuadradoNumero(
                  estatisticas.media,
                )}
              </p>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
              <p className="text-sm font-medium text-blue-700">
                Mediana
              </p>

              <p className="mt-2 text-xl font-bold text-blue-900">
                {formatarMoedaMetroQuadradoNumero(
                  estatisticas.mediana,
                )}
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="text-sm font-medium text-emerald-700">
                Desvio-padrão
              </p>

              <p className="mt-2 text-xl font-bold text-emerald-900">
                {formatarMoedaMetroQuadradoNumero(
                  estatisticas.desvioPadraoAmostral,
                )}
              </p>
            </div>

            <div className="rounded-xl border border-violet-200 bg-violet-50 p-5">
              <p className="text-sm font-medium text-violet-700">
                Coeficiente de variação
              </p>

              <p className="mt-2 text-xl font-bold text-violet-900">
                {estatisticas.coeficienteVariacao !==
                null
                  ? `${formatarNumero(
                      estatisticas.coeficienteVariacao,
                    )}%`
                  : "Não calculado"}
              </p>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
              <p className="text-sm font-medium text-amber-700">
                Amplitude
              </p>

              <p className="mt-2 text-xl font-bold text-amber-900">
                {formatarMoedaMetroQuadradoNumero(
                  estatisticas.amplitude,
                )}
              </p>
            </div>
          </div>

          <dl className="mt-6 grid gap-4 border-t border-slate-200 pt-6 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-sm font-medium text-slate-500">
                Valores válidos
              </dt>

              <dd className="mt-1 text-base font-semibold text-slate-900">
                {estatisticas.quantidade}
              </dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-slate-500">
                Menor valor
              </dt>

              <dd className="mt-1 text-base font-semibold text-slate-900">
                {formatarMoedaMetroQuadradoNumero(
                  estatisticas.menorValor,
                )}
              </dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-slate-500">
                Maior valor
              </dt>

              <dd className="mt-1 text-base font-semibold text-slate-900">
                {formatarMoedaMetroQuadradoNumero(
                  estatisticas.maiorValor,
                )}
              </dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-slate-500">
                Variância amostral
              </dt>

              <dd className="mt-1 text-base font-semibold text-slate-900">
                {formatarNumero(
                  estatisticas.varianciaAmostral,
                )}
              </dd>
            </div>
          </dl>

          {estatisticas.quantidade === 0 ? (
            <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
              <p className="text-sm text-amber-800">
                Nenhuma amostra possui valor
                homogeneizado válido para o cálculo
                estatístico.
              </p>
            </div>
          ) : null}

          {estatisticas.quantidade === 1 ? (
            <div className="mt-6 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
              <p className="text-sm text-blue-800">
                Com apenas uma amostra, não é possível
                calcular o desvio-padrão amostral, a
                variância amostral e o coeficiente de
                variação.
              </p>
            </div>
          ) : null}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">
            Delimitação da pesquisa
          </h3>

          <dl className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-sm font-medium text-slate-500">
                Cidade
              </dt>

              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {pesquisa.cidade ??
                  "Não informada"}
              </dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-slate-500">
                Estado
              </dt>

              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {pesquisa.estado ??
                  "Não informado"}
              </dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-slate-500">
                Bairro ou região
              </dt>

              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {pesquisa.bairroRegiao ??
                  "Não informado"}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">
            Faixas consideradas
          </h3>

          <dl className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-sm font-medium text-slate-500">
                Área mínima
              </dt>

              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {formatarDecimal(
                  pesquisa.areaMinima,
                  "m²",
                )}
              </dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-slate-500">
                Área máxima
              </dt>

              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {formatarDecimal(
                  pesquisa.areaMaxima,
                  "m²",
                )}
              </dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-slate-500">
                Valor mínimo
              </dt>

              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {formatarMoeda(
                  pesquisa.valorMinimo,
                )}
              </dd>
            </div>

            <div>
              <dt className="text-sm font-medium text-slate-500">
                Valor máximo
              </dt>

              <dd className="mt-1 text-sm font-semibold text-slate-900">
                {formatarMoeda(
                  pesquisa.valorMaximo,
                )}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">
            Observações
          </h3>

          <p className="mt-4 whitespace-pre-wrap text-sm leading-6 text-slate-600">
            {pesquisa.observacoes ??
              "Nenhuma observação registrada."}
          </p>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-200 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Amostras de mercado
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Imóveis utilizados na composição da
                pesquisa.
              </p>
            </div>

            <Link
              href={novaAmostraUrl}
              className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Nova amostra
            </Link>
          </div>

          {pesquisa.amostras.length === 0 ? (
            <div className="m-6 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-6 py-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                Nenhuma amostra cadastrada
              </p>

              <p className="mt-2 text-sm text-slate-500">
                Cadastre os imóveis comparáveis
                utilizados nesta pesquisa.
              </p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[1250px] text-left">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-4">
                        Fonte
                      </th>

                      <th className="px-5 py-4">
                        Tipo
                      </th>

                      <th className="px-5 py-4">
                        Localização
                      </th>

                      <th className="px-5 py-4 text-right">
                        Área
                      </th>

                      <th className="px-5 py-4 text-right">
                        Oferta
                      </th>

                      <th className="px-5 py-4 text-right">
                        R$/m²
                      </th>

                      <th className="px-5 py-4 text-right">
                        Fator
                      </th>

                      <th className="px-5 py-4 text-right">
                        Homogeneizado
                      </th>

                      <th className="px-5 py-4 text-right">
                        Ações
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {pesquisa.amostras.map(
                      (amostra) => {
                        const localizacao = [
                          amostra.bairro,
                          amostra.cidade,
                          amostra.estado,
                        ]
                          .filter(Boolean)
                          .join(" — ");

                        const editarAmostraUrl =
                          `/avaliacoes/${avaliacaoId}` +
                          `/pesquisas/${pesquisaId}` +
                          `/amostras/${amostra.id}/editar`;

                        return (
                          <tr
                            key={amostra.id}
                            className="transition hover:bg-slate-50"
                          >
                            <td className="px-5 py-4">
                              <p className="font-semibold text-slate-900">
                                {amostra.fonte ??
                                  "Não informada"}
                              </p>

                              {amostra.telefoneContato ? (
                                <p className="mt-1 text-xs text-slate-500">
                                  {
                                    amostra.telefoneContato
                                  }
                                </p>
                              ) : null}
                            </td>

                            <td className="px-5 py-4 text-sm text-slate-600">
                              {formatarTextoEnum(
                                amostra.tipoImovel,
                              )}
                            </td>

                            <td className="px-5 py-4">
                              <p className="text-sm text-slate-700">
                                {localizacao ||
                                  "Não informada"}
                              </p>

                              {amostra.endereco ? (
                                <p className="mt-1 max-w-60 truncate text-xs text-slate-500">
                                  {amostra.endereco}
                                </p>
                              ) : null}
                            </td>

                            <td className="px-5 py-4 text-right text-sm font-medium text-slate-700">
                              {formatarDecimal(
                                amostra.area,
                                "m²",
                              )}
                            </td>

                            <td className="px-5 py-4 text-right text-sm font-medium text-slate-700">
                              {formatarMoeda(
                                amostra.valorOferta,
                              )}
                            </td>

                            <td className="px-5 py-4 text-right text-sm font-semibold text-blue-700">
                              {formatarMoedaMetroQuadrado(
                                amostra.valorMetroQuadrado,
                              )}
                            </td>

                            <td className="px-5 py-4 text-right text-sm text-slate-600">
                              {formatarFator(
                                amostra.fatorOferta,
                              )}
                            </td>

                            <td className="px-5 py-4 text-right text-sm font-semibold text-emerald-700">
                              {formatarMoedaMetroQuadrado(
                                amostra.valorHomogeneizado,
                              )}
                            </td>

                            <td className="px-5 py-4">
                              <div className="flex items-center justify-end gap-4 whitespace-nowrap">
                                {amostra.link ? (
                                  <a
                                    href={amostra.link}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-sm font-semibold text-blue-700 transition hover:text-blue-900"
                                  >
                                    Anúncio
                                  </a>
                                ) : (
                                  <span className="text-sm text-slate-400">
                                    Sem link
                                  </span>
                                )}

                                <Link
                                  href={editarAmostraUrl}
                                  className="text-sm font-semibold text-emerald-700 transition hover:text-emerald-900"
                                >
                                  Editar
                                </Link>

                                <ExcluirAmostraButton
                                  avaliacaoId={
                                    avaliacaoId
                                  }
                                  pesquisaId={
                                    pesquisaId
                                  }
                                  amostraId={
                                    amostra.id
                                  }
                                />
                              </div>
                            </td>
                          </tr>
                        );
                      },
                    )}
                  </tbody>
                </table>
              </div>

              <div className="border-t border-slate-200 bg-slate-50 px-6 py-4">
                <p className="text-sm text-slate-600">
                  Total:{" "}
                  <strong className="text-slate-900">
                    {pesquisa.amostras.length}
                  </strong>{" "}
                  {pesquisa.amostras.length === 1
                    ? "amostra cadastrada"
                    : "amostras cadastradas"}
                  .
                </p>
              </div>
            </>
          )}
        </section>
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="text-lg font-semibold text-slate-900">
                Conclusão da pesquisa
              </h3>

              <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">
                Finalize a pesquisa quando todas as amostras estiverem
                cadastradas e revisadas. Depois disso, o fluxo da avaliação
                avançará automaticamente para a etapa de laudo.
              </p>
            </div>

            <FinalizarPesquisaButton
              avaliacaoId={avaliacaoId}
              pesquisaId={pesquisa.id}
              titulo={pesquisa.titulo}
              quantidadeAmostras={pesquisa.amostras.length}
              status={pesquisa.status}
            />
          </div>
        </section>

      </div>
    </AppLayout>
  );
}