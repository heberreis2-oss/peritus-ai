import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

import BotaoExcluirPesquisa from "./components/BotaoExcluirPesquisa";

type PesquisaMercadoPageProps = {
  searchParams: Promise<{
    q?: string;
  }>;
};

const tipologiaLabels: Record<string, string> = {
  APARTAMENTO: "Apartamento",
  CASA: "Casa",
  TERRENO: "Terreno",
  SALA_COMERCIAL: "Sala comercial",
  LOJA: "Loja",
  GALPAO: "Galpão",
  PREDIO: "Prédio",
  RURAL: "Rural",
  OUTRO: "Outro",
};

const statusConfig: Record<
  string,
  {
    label: string;
    className: string;
  }
> = {
  RASCUNHO: {
    label: "Rascunho",
    className:
      "border-slate-200 bg-slate-100 text-slate-700",
  },

  EM_ANDAMENTO: {
    label: "Em andamento",
    className:
      "border-blue-200 bg-blue-50 text-blue-700",
  },

  CONCLUIDA: {
    label: "Concluída",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700",
  },

  CANCELADA: {
    label: "Cancelada",
    className:
      "border-red-200 bg-red-50 text-red-700",
  },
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

export default async function PesquisaMercadoPage({
  searchParams,
}: PesquisaMercadoPageProps) {
  await exigirSessaoPagina();

  const { q } = await searchParams;
  const termoPesquisa = q?.trim() ?? "";

  const pesquisas =
    await prisma.pesquisaMercado.findMany({
      where: {
        status: {
          not: "CANCELADA",
        },

        ...(termoPesquisa
          ? {
              OR: [
                {
                  codigo: {
                    contains: termoPesquisa,
                    mode: "insensitive",
                  },
                },
                {
                  titulo: {
                    contains: termoPesquisa,
                    mode: "insensitive",
                  },
                },
                {
                  cidade: {
                    contains: termoPesquisa,
                    mode: "insensitive",
                  },
                },
                {
                  bairroRegiao: {
                    contains: termoPesquisa,
                    mode: "insensitive",
                  },
                },
              ],
            }
          : {}),
      },

      select: {
        id: true,
        avaliacaoId: true,
        codigo: true,
        titulo: true,
        cidade: true,
        estado: true,
        tipologia: true,
        dataPesquisa: true,
        status: true,

        _count: {
          select: {
            amostras: true,
          },
        },
      },

      orderBy: {
        criadoEm: "desc",
      },
    });

  return (
    <AppLayout
      title="Pesquisa de Mercado"
      subtitle="Gerencie pesquisas de mercado imobiliário"
      activeItem="Pesquisa de Mercado"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/pesquisa-mercado/nova"
            className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            + Nova pesquisa
          </Link>

          <form
            action="/pesquisa-mercado"
            method="get"
            className="flex w-full gap-2 sm:max-w-md"
          >
            <input
              type="search"
              name="q"
              defaultValue={termoPesquisa}
              placeholder="Pesquisar por código, título, cidade..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Buscar
            </button>
          </form>
        </div>

        {termoPesquisa ? (
          <div className="flex flex-col gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 sm:flex-row sm:items-center sm:justify-between">
            <p>
              Resultado da busca por{" "}
              <span className="font-semibold">
                “{termoPesquisa}”
              </span>
              : {pesquisas.length}{" "}
              {pesquisas.length === 1
                ? "pesquisa encontrada"
                : "pesquisas encontradas"}
              .
            </p>

            <Link
              href="/pesquisa-mercado"
              className="font-semibold text-blue-700 transition hover:text-blue-900"
            >
              Limpar busca
            </Link>
          </div>
        ) : null}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {pesquisas.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">
                      Código
                    </th>

                    <th className="px-5 py-4">
                      Pesquisa
                    </th>

                    <th className="px-5 py-4">
                      Cidade
                    </th>

                    <th className="px-5 py-4">
                      Tipologia
                    </th>

                    <th className="px-5 py-4">
                      Amostras
                    </th>

                    <th className="px-5 py-4">
                      Data
                    </th>

                    <th className="px-5 py-4">
                      Status
                    </th>

                    <th className="px-5 py-4 text-right">
                      Ações
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-100">
                  {pesquisas.map((pesquisa) => {
                    const status =
                      statusConfig[
                        pesquisa.status
                      ] ?? {
                        label:
                          pesquisa.status,
                        className:
                          "border-slate-200 bg-slate-100 text-slate-700",
                      };

                    const cidadeEstado = [
                      pesquisa.cidade,
                      pesquisa.estado,
                    ]
                      .filter(Boolean)
                      .join(" - ");

                    const tipologia =
                      pesquisa.tipologia
                        ? tipologiaLabels[
                            pesquisa.tipologia
                          ] ??
                          pesquisa.tipologia
                        : "Não informada";

                    const pesquisaAvaliacaoUrl =
                      `/avaliacoes/${pesquisa.avaliacaoId}` +
                      `/pesquisas/${pesquisa.id}`;

                    const novaAmostraUrl =
                      `${pesquisaAvaliacaoUrl}` +
                      `/amostras/nova`;

                    return (
                      <tr
                        key={pesquisa.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4 font-medium text-slate-900">
                          {pesquisa.codigo}
                        </td>

                        <td className="px-5 py-4">
                          <Link
                            href={`/pesquisa-mercado/${pesquisa.id}`}
                            className="font-semibold text-slate-900 transition hover:text-blue-700"
                          >
                            {pesquisa.titulo}
                          </Link>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {cidadeEstado ||
                            "Não informada"}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {tipologia}
                        </td>

                        <td className="px-5 py-4">
                          <Link
                            href={
                              pesquisaAvaliacaoUrl
                            }
                            className="inline-flex min-w-8 items-center justify-center rounded-md bg-blue-50 px-2.5 py-1 font-semibold text-blue-700 transition hover:bg-blue-100 hover:text-blue-900"
                            title="Ver amostras da pesquisa"
                          >
                            {
                              pesquisa._count
                                .amostras
                            }
                          </Link>
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {formatarData(
                            pesquisa.dataPesquisa,
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${status.className}`}
                          >
                            {status.label}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-4">
                            <Link
                              href={`/pesquisa-mercado/${pesquisa.id}`}
                              className="text-sm font-semibold text-blue-700 transition hover:text-blue-900"
                            >
                              Ver
                            </Link>

                            <Link
                              href={
                                pesquisaAvaliacaoUrl
                              }
                              className="text-sm font-semibold text-emerald-700 transition hover:text-emerald-900"
                            >
                              Amostras
                            </Link>

                            <Link
                              href={novaAmostraUrl}
                              className="text-sm font-semibold text-violet-700 transition hover:text-violet-900"
                            >
                              + Amostra
                            </Link>

                            <Link
                              href={`/pesquisa-mercado/${pesquisa.id}/editar`}
                              className="text-sm font-semibold text-slate-600 transition hover:text-slate-900"
                            >
                              Editar
                            </Link>

                            <BotaoExcluirPesquisa
                              pesquisaId={pesquisa.id}
                              titulo={pesquisa.titulo}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-6 py-16 text-center">
              <h2 className="text-lg font-semibold text-slate-900">
                {termoPesquisa
                  ? "Nenhuma pesquisa encontrada"
                  : "Nenhuma pesquisa cadastrada"}
              </h2>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {termoPesquisa
                  ? "Tente buscar por outro código, título, cidade ou bairro."
                  : "Cadastre a primeira pesquisa de mercado para começar a registrar os dados imobiliários."}
              </p>

              {!termoPesquisa ? (
                <Link
                  href="/pesquisa-mercado/nova"
                  className="mt-6 inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                >
                  Criar primeira pesquisa
                </Link>
              ) : null}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}