import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

import BotaoExcluirLaudo from "./components/BotaoExcluirLaudo";

type LaudosPageProps = {
  searchParams: Promise<{
    q?: string;
  }>;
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

  EM_ELABORACAO: {
    label: "Em elaboração",
    className:
      "border-blue-200 bg-blue-50 text-blue-700",
  },

  REVISAO: {
    label: "Revisão",
    className:
      "border-amber-200 bg-amber-50 text-amber-700",
  },

  CONCLUIDO: {
    label: "Concluído",
    className:
      "border-emerald-200 bg-emerald-50 text-emerald-700",
  },

  CANCELADO: {
    label: "Cancelado",
    className:
      "border-red-200 bg-red-50 text-red-700",
  },
};

function formatarData(
  data: Date | null,
) {
  if (!data) {
    return "Não informada";
  }

  return new Intl.DateTimeFormat(
    "pt-BR",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: "UTC",
    },
  ).format(data);
}

export default async function LaudosPage({
  searchParams,
}: LaudosPageProps) {
  await exigirSessaoPagina();

  const { q } = await searchParams;

  const termoPesquisa =
    q?.trim() ?? "";

  const laudos =
    await prisma.laudo.findMany({
      where: {
        status: {
          not: "CANCELADO",
        },

        ...(termoPesquisa
          ? {
              OR: [
                {
                  codigo: {
                    contains:
                      termoPesquisa,
                    mode: "insensitive" as const,
                  },
                },

                {
                  titulo: {
                    contains:
                      termoPesquisa,
                    mode: "insensitive" as const,
                  },
                },

                {
                  tipo: {
                    contains:
                      termoPesquisa,
                    mode: "insensitive" as const,
                  },
                },

                {
                  cliente: {
                    is: {
                      nome: {
                        contains:
                          termoPesquisa,
                        mode: "insensitive" as const,
                      },
                    },
                  },
                },

                {
                  imovel: {
                    is: {
                      titulo: {
                        contains:
                          termoPesquisa,
                        mode: "insensitive" as const,
                      },
                    },
                  },
                },
              ],
            }
          : {}),
      },

      select: {
        id: true,
        codigo: true,
        titulo: true,
        tipo: true,
        dataEmissao: true,
        status: true,

        cliente: {
          select: {
            nome: true,
          },
        },

        imovel: {
          select: {
            titulo: true,
          },
        },
      },

      orderBy: {
        criadoEm: "desc",
      },
    });

  return (
    <AppLayout
      title="Laudos"
      subtitle="Gerencie todos os laudos emitidos"
      activeItem="Laudos"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/laudos/novo"
            className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            + Novo laudo
          </Link>

          <form
            action="/laudos"
            method="get"
            className="flex w-full gap-2 sm:max-w-md"
          >
            <input
              type="search"
              name="q"
              defaultValue={
                termoPesquisa
              }
              placeholder="Pesquisar por código, título, cliente..."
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
              : {laudos.length}{" "}
              {laudos.length === 1
                ? "laudo encontrado"
                : "laudos encontrados"}
              .
            </p>

            <Link
              href="/laudos"
              className="font-semibold text-blue-700 transition hover:text-blue-900"
            >
              Limpar busca
            </Link>
          </div>
        ) : null}

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {laudos.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] text-left">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4">
                      Código
                    </th>

                    <th className="px-5 py-4">
                      Laudo
                    </th>

                    <th className="px-5 py-4">
                      Cliente
                    </th>

                    <th className="px-5 py-4">
                      Imóvel
                    </th>

                    <th className="px-5 py-4">
                      Tipo
                    </th>

                    <th className="px-5 py-4">
                      Emissão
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
                  {laudos.map(
                    (laudo) => {
                      const status =
                        statusConfig[
                          laudo.status
                        ] ?? {
                          label:
                            laudo.status,

                          className:
                            "border-slate-200 bg-slate-100 text-slate-700",
                        };

                      return (
                        <tr
                          key={laudo.id}
                          className="transition hover:bg-slate-50"
                        >
                          <td className="px-5 py-4 font-medium text-slate-900">
                            {laudo.codigo}
                          </td>

                          <td className="px-5 py-4">
                            <Link
                              href={`/laudos/${laudo.id}`}
                              className="font-semibold text-slate-900 transition hover:text-blue-700"
                            >
                              {laudo.titulo}
                            </Link>
                          </td>

                          <td className="px-5 py-4 text-slate-700">
                            {laudo
                              .cliente
                              ?.nome ??
                              "Não vinculado"}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {laudo
                              .imovel
                              ?.titulo ??
                              "Não vinculado"}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {laudo.tipo}
                          </td>

                          <td className="px-5 py-4 text-slate-600">
                            {formatarData(
                              laudo.dataEmissao,
                            )}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${status.className}`}
                            >
                              {
                                status.label
                              }
                            </span>
                          </td>

                          <td className="px-5 py-4">
                            <div className="flex items-center justify-end gap-4">
                              <Link
                                href={`/laudos/${laudo.id}`}
                                className="text-sm font-semibold text-blue-700 transition hover:text-blue-900"
                              >
                                Ver
                              </Link>

                              <Link
                                href={`/laudos/${laudo.id}/editar`}
                                className="text-sm font-semibold text-slate-600 transition hover:text-slate-900"
                              >
                                Editar
                              </Link>

                              <BotaoExcluirLaudo
                                laudoId={
                                  laudo.id
                                }
                                titulo={
                                  laudo.titulo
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
          ) : (
            <div className="px-6 py-16 text-center">
              <h2 className="text-lg font-semibold text-slate-900">
                {termoPesquisa
                  ? "Nenhum laudo encontrado"
                  : "Nenhum laudo cadastrado"}
              </h2>

              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {termoPesquisa
                  ? "Tente buscar por outro código, título, cliente, imóvel ou tipo."
                  : "Cadastre o primeiro laudo para começar a registrar os documentos de avaliação."}
              </p>

              {!termoPesquisa ? (
                <Link
                  href="/laudos/novo"
                  className="mt-6 inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
                >
                  Criar primeiro laudo
                </Link>
              ) : null}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}