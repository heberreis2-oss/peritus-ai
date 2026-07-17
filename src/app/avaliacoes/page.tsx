import AppLayout from "@/components/AppLayout";
import Link from "next/link";

const avaliacoes = [
  {
    id: "AVL-001",
    cliente: "Maria Silva",
    imovel: "Apartamento — Av. Paulista, 1200",
    finalidade: "Compra e venda",
    vistoria: "18/07/2026",
    status: "Em andamento",
  },
  {
    id: "AVL-002",
    cliente: "João Pereira",
    imovel: "Casa — Rua das Flores, 45",
    finalidade: "Financiamento",
    vistoria: "20/07/2026",
    status: "Vistoria agendada",
  },
  {
    id: "AVL-003",
    cliente: "Tech Solutions Ltda",
    imovel: "Sala comercial — Centro Empresarial",
    finalidade: "Locação",
    vistoria: "12/07/2026",
    status: "Concluída",
  },
  {
    id: "AVL-004",
    cliente: "Ana Costa",
    imovel: "Terreno — Jardim Verde",
    finalidade: "Inventário",
    vistoria: "22/07/2026",
    status: "Em andamento",
  },
];

const statusStyles: Record<string, string> = {
  "Em andamento": "bg-blue-100 text-blue-700",
  "Vistoria agendada": "bg-amber-100 text-amber-700",
  Concluída: "bg-emerald-100 text-emerald-700",
};

export default function AvaliacoesPage() {
  return (
    <AppLayout
      title="Avaliações"
      subtitle="Gerencie todas as avaliações imobiliárias"
      activeItem="Avaliações"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/avaliacoes/new"
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          + Nova Avaliação
        </Link>

        <input
          type="search"
          placeholder="Pesquisar avaliações..."
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:max-w-sm"
        />
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Código</th>
                <th className="px-5 py-4">Cliente</th>
                <th className="px-5 py-4">Imóvel</th>
                <th className="px-5 py-4">Finalidade</th>
                <th className="px-5 py-4">Vistoria</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {avaliacoes.map((avaliacao) => (
                <tr
                  key={avaliacao.id}
                  className="transition hover:bg-slate-50"
                >
                  <td className="px-5 py-4 font-medium text-slate-900">
                    {avaliacao.id}
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    {avaliacao.cliente}
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    {avaliacao.imovel}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {avaliacao.finalidade}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {avaliacao.vistoria}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        statusStyles[avaliacao.status]
                      }`}
                    >
                      {avaliacao.status}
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