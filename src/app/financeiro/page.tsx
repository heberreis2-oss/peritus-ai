import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

import BotaoExcluirMovimentacao from "./components/BotaoExcluirMovimentacao";

type FinanceiroPageProps = {
  searchParams: Promise<{
    q?: string;
  }>;
};

const statusLabels: Record<string, string> = {
  PAGO: "Pago",
  PENDENTE: "Pendente",
  ATRASADO: "Atrasado",
  CANCELADO: "Cancelado",
};

const statusStyles: Record<string, string> = {
  PAGO: "bg-emerald-100 text-emerald-700",
  PENDENTE: "bg-amber-100 text-amber-700",
  ATRASADO: "bg-red-100 text-red-700",
  CANCELADO: "bg-slate-200 text-slate-700",
};

const tipoLabels: Record<string, string> = {
  RECEITA: "Receita",
  DESPESA: "Despesa",
};

const tipoStyles: Record<string, string> = {
  RECEITA: "text-emerald-700",
  DESPESA: "text-red-700",
};

const categoriaLabels: Record<string, string> = {
  AVALIACAO_IMOBILIARIA: "Avaliação imobiliária",
  PTAM_LAUDO: "PTAM / Laudo",
  VISTORIA: "Vistoria",
  PERICIA_JUDICIAL: "Perícia judicial",
  CONSULTORIA_IMOBILIARIA: "Consultoria imobiliária",
  CORRETAGEM_COMISSAO: "Corretagem / Comissão",
  REEMBOLSO: "Reembolso",
  OUTRAS_RECEITAS: "Outras receitas",
  DESLOCAMENTO_COMBUSTIVEL: "Deslocamento / Combustível",
  PEDAGIO_ESTACIONAMENTO: "Pedágio / Estacionamento",
  SOFTWARE_ASSINATURAS: "Software / Assinaturas",
  MARKETING_PUBLICIDADE: "Marketing / Publicidade",
  IMPOSTOS_TAXAS: "Impostos / Taxas",
  CARTORIO_CERTIDOES: "Cartório / Certidões",
  SERVICOS_TERCEIROS: "Serviços de terceiros",
  EQUIPAMENTOS_MATERIAIS: "Equipamentos / Materiais",
  OUTRAS_DESPESAS: "Outras despesas",
};

function formatarMoeda(valor: unknown): string {
  const numero = Number(valor);

  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number.isFinite(numero) ? numero : 0);
}

function formatarData(data: Date | null): string {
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

export const dynamic = "force-dynamic";

export default async function FinanceiroPage({
  searchParams,
}: FinanceiroPageProps) {
  await exigirSessaoPagina();

  const { q } = await searchParams;
  const termoPesquisa = q?.trim() ?? "";

  const agora = new Date();

  const inicioMes = new Date(
    Date.UTC(
      agora.getUTCFullYear(),
      agora.getUTCMonth(),
      1,
    ),
  );

  const inicioProximoMes = new Date(
    Date.UTC(
      agora.getUTCFullYear(),
      agora.getUTCMonth() + 1,
      1,
    ),
  );

  const [movimentacoes, totaisDoMes] =
    await Promise.all([
      prisma.movimentacaoFinanceira.findMany({
        where: {
          status: {
            not: "CANCELADO",
          },

          ...(termoPesquisa
            ? {
                OR: [
                  {
                    codigo: {
                      contains: termoPesquisa,
                      mode: "insensitive" as const,
                    },
                  },
                  {
                    descricao: {
                      contains: termoPesquisa,
                      mode: "insensitive" as const,
                    },
                  },
                  {
                    categoria: {
                      contains: termoPesquisa,
                      mode: "insensitive" as const,
                    },
                  },
                  {
                    clienteFornecedor: {
                      contains: termoPesquisa,
                      mode: "insensitive" as const,
                    },
                  },
                  {
                    avaliacao: {
                      is: {
                        titulo: {
                          contains: termoPesquisa,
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
          tipo: true,
          descricao: true,
          categoria: true,
          valor: true,
          dataVencimento: true,
          status: true,
          avaliacao: {
            select: {
              codigo: true,
              titulo: true,
            },
          },
          cliente: {
            select: {
              nome: true,
            },
          },
          clienteFornecedor: true,
        },

        orderBy: [
          {
            dataVencimento: "asc",
          },
          {
            criadoEm: "desc",
          },
        ],
      }),

      prisma.movimentacaoFinanceira.findMany({
        where: {
          status: {
            not: "CANCELADO",
          },
          dataVencimento: {
            gte: inicioMes,
            lt: inicioProximoMes,
          },
        },
        select: {
          tipo: true,
          valor: true,
        },
      }),
    ]);

  const receitasDoMes = totaisDoMes
    .filter(
      (movimentacao) =>
        movimentacao.tipo === "RECEITA",
    )
    .reduce(
      (total, movimentacao) =>
        total + Number(movimentacao.valor),
      0,
    );

  const despesasDoMes = totaisDoMes
    .filter(
      (movimentacao) =>
        movimentacao.tipo === "DESPESA",
    )
    .reduce(
      (total, movimentacao) =>
        total + Number(movimentacao.valor),
      0,
    );

  const saldoDoMes =
    receitasDoMes - despesasDoMes;

  return (
    <AppLayout
      title="Financeiro"
      subtitle="Gerencie receitas, despesas e pagamentos"
      activeItem="Financeiro"
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Receitas do mês
          </p>

          <p className="mt-2 text-2xl font-bold text-emerald-700">
            {formatarMoeda(receitasDoMes)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Despesas do mês
          </p>

          <p className="mt-2 text-2xl font-bold text-red-700">
            {formatarMoeda(despesasDoMes)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">
            Saldo do mês
          </p>

          <p
            className={`mt-2 text-2xl font-bold ${
              saldoDoMes >= 0
                ? "text-blue-700"
                : "text-red-700"
            }`}
          >
            {formatarMoeda(saldoDoMes)}
          </p>
        </div>
      </div>

      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/financeiro/nova"
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          + Nova Movimentação
        </Link>

        <form
          action="/financeiro"
          method="get"
          className="flex w-full gap-2 sm:max-w-md"
        >
          <input
            type="search"
            name="q"
            defaultValue={termoPesquisa}
            placeholder="Pesquisar movimentações..."
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />

          <button
            type="submit"
            className="rounded-lg border border-slate-300 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Buscar
          </button>
        </form>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {movimentacoes.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1250px] text-left">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-4">
                    Código
                  </th>
                  <th className="px-5 py-4">
                    Descrição
                  </th>
                  <th className="px-5 py-4">
                    Tipo
                  </th>
                  <th className="px-5 py-4">
                    Categoria
                  </th>
                  <th className="px-5 py-4">
                    Avaliação
                  </th>
                  <th className="px-5 py-4">
                    Cliente/Fornecedor
                  </th>
                  <th className="px-5 py-4">
                    Vencimento
                  </th>
                  <th className="px-5 py-4">
                    Valor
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
                {movimentacoes.map(
                  (movimentacao) => (
                    <tr
                      key={movimentacao.id}
                      className="transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-4 font-medium text-slate-900">
                        {movimentacao.codigo}
                      </td>

                      <td className="px-5 py-4 text-slate-700">
                        {movimentacao.descricao}
                      </td>

                      <td
                        className={`px-5 py-4 font-semibold ${
                          tipoStyles[
                            movimentacao.tipo
                          ] ??
                          "text-slate-700"
                        }`}
                      >
                        {tipoLabels[
                          movimentacao.tipo
                        ] ??
                          movimentacao.tipo}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {movimentacao.categoria
                          ? categoriaLabels[
                              movimentacao
                                .categoria
                            ] ??
                            movimentacao.categoria
                          : "Não informada"}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {movimentacao.avaliacao
                          ? `${movimentacao.avaliacao.codigo} — ${movimentacao.avaliacao.titulo}`
                          : "Não vinculada"}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {movimentacao
                          .clienteFornecedor ??
                          movimentacao.cliente
                            ?.nome ??
                          "Não informado"}
                      </td>

                      <td className="px-5 py-4 text-slate-600">
                        {formatarData(
                          movimentacao.dataVencimento,
                        )}
                      </td>

                      <td className="px-5 py-4 font-semibold text-slate-800">
                        {formatarMoeda(
                          movimentacao.valor,
                        )}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            statusStyles[
                              movimentacao.status
                            ] ??
                            "bg-slate-100 text-slate-700"
                          }`}
                        >
                          {statusLabels[
                            movimentacao.status
                          ] ??
                            movimentacao.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-4">
                          <Link
                            href={`/financeiro/${movimentacao.id}`}
                            className="text-sm font-semibold text-blue-700 transition hover:text-blue-900"
                          >
                            Ver
                          </Link>

                          <Link
                            href={`/financeiro/${movimentacao.id}/editar`}
                            className="text-sm font-semibold text-slate-600 transition hover:text-slate-900"
                          >
                            Editar
                          </Link>

                          <BotaoExcluirMovimentacao
                            movimentacaoId={
                              movimentacao.id
                            }
                            descricao={
                              movimentacao.descricao
                            }
                          />
                        </div>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-6 py-16 text-center">
            <h2 className="text-lg font-semibold text-slate-900">
              Nenhuma movimentação encontrada
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
              Cadastre a primeira movimentação financeira para começar.
            </p>

            <Link
              href="/financeiro/nova"
              className="mt-6 inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              Criar primeira movimentação
            </Link>
          </div>
        )}
      </section>
    </AppLayout>
  );
}