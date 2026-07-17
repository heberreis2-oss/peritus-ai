import AppLayout from "@/components/AppLayout";
import Link from "next/link";

const movimentacoes = [
  {
    id: "FIN-001",
    descricao: "Avaliação residencial - Maria Silva",
    categoria: "Receita",
    vencimento: "18/07/2026",
    valor: "R$ 3.500,00",
    status: "Pago",
  },
  {
    id: "FIN-002",
    descricao: "Perícia judicial - João Pereira",
    categoria: "Receita",
    vencimento: "22/07/2026",
    valor: "R$ 5.200,00",
    status: "Pendente",
  },
  {
    id: "FIN-003",
    descricao: "Assinatura de software",
    categoria: "Despesa",
    vencimento: "10/07/2026",
    valor: "R$ 249,90",
    status: "Pago",
  },
  {
    id: "FIN-004",
    descricao: "Deslocamento para vistoria",
    categoria: "Despesa",
    vencimento: "25/07/2026",
    valor: "R$ 180,00",
    status: "Pendente",
  },
];

const statusStyles: Record<string, string> = {
  Pago: "bg-emerald-100 text-emerald-700",
  Pendente: "bg-amber-100 text-amber-700",
  Atrasado: "bg-red-100 text-red-700",
};

const categoriaStyles: Record<string, string> = {
  Receita: "text-emerald-700",
  Despesa: "text-red-700",
};

export default function FinanceiroPage() {
  return (
    <AppLayout
      title="Financeiro"
      subtitle="Gerencie receitas, despesas e pagamentos"
      activeItem="Financeiro"
    >
      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Receitas do mês</p>

          <p className="mt-2 text-2xl font-bold text-emerald-700">
            R$ 8.700,00
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Despesas do mês</p>

          <p className="mt-2 text-2xl font-bold text-red-700">R$ 429,90</p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Saldo do mês</p>

          <p className="mt-2 text-2xl font-bold text-blue-700">
            R$ 8.270,10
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

        <input
          type="search"
          placeholder="Pesquisar movimentações..."
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:max-w-sm"
        />
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Código</th>
                <th className="px-5 py-4">Descrição</th>
                <th className="px-5 py-4">Categoria</th>
                <th className="px-5 py-4">Vencimento</th>
                <th className="px-5 py-4">Valor</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {movimentacoes.map((movimentacao) => (
                <tr
                  key={movimentacao.id}
                  className="transition hover:bg-slate-50"
                >
                  <td className="px-5 py-4 font-medium text-slate-900">
                    {movimentacao.id}
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    {movimentacao.descricao}
                  </td>

                  <td
                    className={`px-5 py-4 font-semibold ${
                      categoriaStyles[movimentacao.categoria]
                    }`}
                  >
                    {movimentacao.categoria}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {movimentacao.vencimento}
                  </td>

                  <td className="px-5 py-4 font-semibold text-slate-800">
                    {movimentacao.valor}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        statusStyles[movimentacao.status]
                      }`}
                    >
                      {movimentacao.status}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-right">
                    <button
                      type="button"
                      className="mr-3 text-sm font-semibold text-blue-600 hover:text-blue-800"
                    >
                      Ver
                    </button>

                    <button
                      type="button"
                      className="text-sm font-semibold text-slate-600 hover:text-slate-900"
                    >
                      Editar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppLayout>
  );
}