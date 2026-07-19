import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

type AvaliacoesPageProps = {
  searchParams: Promise<{
    busca?: string;
  }>;
};

const finalidadeLabels: Record<string, string> = {
  COMPRA_VENDA: "Compra e venda",
  LOCACAO: "Locação",
  FINANCIAMENTO: "Financiamento",
  GARANTIA: "Garantia",
  JUDICIAL: "Judicial",
  INVENTARIO: "Inventário",
  DESAPROPRIACAO: "Desapropriação",
  OUTRA: "Outra",
};

const statusLabels: Record<string, string> = {
  RASCUNHO: "Rascunho",
  EM_ANDAMENTO: "Em andamento",
  EM_REVISAO: "Em revisão",
  CONCLUIDA: "Concluída",
  CANCELADA: "Cancelada",
};

const statusStyles: Record<string, string> = {
  RASCUNHO:
    "bg-slate-100 text-slate-700",
  EM_ANDAMENTO:
    "bg-blue-100 text-blue-700",
  EM_REVISAO:
    "bg-amber-100 text-amber-700",
  CONCLUIDA:
    "bg-emerald-100 text-emerald-700",
  CANCELADA:
    "bg-red-100 text-red-700",
};

function formatarData(
  data: Date | null,
) {
  if (!data) {
    return "Não informada";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
  }).format(data);
}

function montarDescricaoImovel(imovel: {
  titulo: string;
  logradouro: string | null;
  numero: string | null;
  bairro: string | null;
  cidade: string | null;
} | null) {
  if (!imovel) {
    return "Não vinculado";
  }

  const partesEndereco = [
    imovel.logradouro,
    imovel.numero,
    imovel.bairro,
    imovel.cidade,
  ].filter(Boolean);

  if (partesEndereco.length === 0) {
    return imovel.titulo;
  }

  return `${imovel.titulo} — ${partesEndereco.join(
    ", ",
  )}`;
}

export default async function AvaliacoesPage({
  searchParams,
}: AvaliacoesPageProps) {
  const parametros = await searchParams;
  const busca = parametros.busca?.trim() ?? "";

  const avaliacoes =
    await prisma.avaliacao.findMany({
      where: busca
        ? {
            OR: [
              {
                codigo: {
                  contains: busca,
                  mode: "insensitive",
                },
              },
              {
                titulo: {
                  contains: busca,
                  mode: "insensitive",
                },
              },
              {
                cliente: {
                  is: {
                    nome: {
                      contains: busca,
                      mode: "insensitive",
                    },
                  },
                },
              },
              {
                imovel: {
                  is: {
                    titulo: {
                      contains: busca,
                      mode: "insensitive",
                    },
                  },
                },
              },
            ],
          }
        : undefined,

      select: {
        id: true,
        codigo: true,
        titulo: true,
        finalidade: true,
        dataVistoria: true,
        status: true,

        cliente: {
          select: {
            nome: true,
          },
        },

        imovel: {
          select: {
            titulo: true,
            logradouro: true,
            numero: true,
            bairro: true,
            cidade: true,
          },
        },
      },

      orderBy: {
        criadoEm: "desc",
      },
    });

  return (
    <AppLayout
      title="Avaliações"
      subtitle="Gerencie todas as avaliações imobiliárias"
      activeItem="Avaliações"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/avaliacoes/novo"
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          + Nova Avaliação
        </Link>

        <form
          action="/avaliacoes"
          method="get"
          className="flex w-full gap-2 sm:max-w-md"
        >
          <input
            type="search"
            name="busca"
            defaultValue={busca}
            placeholder="Pesquisar avaliações..."
            className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <button
            type="submit"
            className="rounded-lg bg-slate-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-900"
          >
            Buscar
          </button>
        </form>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1000px] text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">
                  Código
                </th>

                <th className="px-5 py-4">
                  Cliente
                </th>

                <th className="px-5 py-4">
                  Imóvel
                </th>

                <th className="px-5 py-4">
                  Finalidade
                </th>

                <th className="px-5 py-4">
                  Vistoria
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
              {avaliacoes.map((avaliacao) => (
                <tr
                  key={avaliacao.id}
                  className="transition hover:bg-slate-50"
                >
                  <td className="px-5 py-4 font-medium text-slate-900">
                    {avaliacao.codigo}
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    {avaliacao.cliente?.nome ??
                      "Não vinculado"}
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    {montarDescricaoImovel(
                      avaliacao.imovel,
                    )}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {finalidadeLabels[
                      avaliacao.finalidade
                    ] ?? avaliacao.finalidade}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {formatarData(
                      avaliacao.dataVistoria,
                    )}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        statusStyles[
                          avaliacao.status
                        ] ??
                        "bg-slate-100 text-slate-700"
                      }`}
                    >
                      {statusLabels[
                        avaliacao.status
                      ] ?? avaliacao.status}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/avaliacoes/${avaliacao.id}`}
                      className="mr-3 text-sm font-semibold text-blue-600 hover:text-blue-800"
                    >
                      Ver
                    </Link>

                    <Link
                      href={`/avaliacoes/${avaliacao.id}/editar`}
                      className="text-sm font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Editar
                    </Link>
                  </td>
                </tr>
              ))}

              {avaliacoes.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-5 py-12 text-center text-sm text-slate-500"
                  >
                    {busca
                      ? "Nenhuma avaliação encontrada para a pesquisa informada."
                      : "Nenhuma avaliação cadastrada."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AppLayout>
  );
}