import AppLayout from "@/components/AppLayout";
import Link from "next/link";

const pesquisas = [
  {
    id: "PES-001",
    titulo: "Apartamentos - Centro",
    cidade: "São Paulo",
    tipologia: "Apartamento",
    amostras: 12,
    data: "15/07/2026",
    status: "Em andamento",
  },
  {
    id: "PES-002",
    titulo: "Casas - Jardim América",
    cidade: "Campinas",
    tipologia: "Casa",
    amostras: 8,
    data: "10/07/2026",
    status: "Concluída",
  },
  {
    id: "PES-003",
    titulo: "Salas Comerciais - Centro",
    cidade: "Santos",
    tipologia: "Sala Comercial",
    amostras: 15,
    data: "08/07/2026",
    status: "Concluída",
  },
];

const statusStyles: Record<string, string> = {
  "Em andamento": "bg-blue-100 text-blue-700",
  Concluída: "bg-emerald-100 text-emerald-700",
};

export default function PesquisaMercadoPage() {
  return (
    <AppLayout
      title="Pesquisa de Mercado"
      subtitle="Gerencie pesquisas de mercado imobiliário"
      activeItem="Pesquisa de Mercado"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/pesquisa-mercado/nova"
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          + Nova Pesquisa
        </Link>

        <input
          type="search"
          placeholder="Pesquisar..."
          className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100 sm:max-w-sm"
        />
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="min-w-[900px] w-full text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Código</th>
                <th className="px-5 py-4">Pesquisa</th>
                <th className="px-5 py-4">Cidade</th>
                <th className="px-5 py-4">Tipologia</th>
                <th className="px-5 py-4">Amostras</th>
                <th className="px-5 py-4">Data</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {pesquisas.map((pesquisa) => (
                <tr
                  key={pesquisa.id}
                  className="transition hover:bg-slate-50"
                >
                  <td className="px-5 py-4 font-medium text-slate-900">
                    {pesquisa.id}
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    {pesquisa.titulo}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {pesquisa.cidade}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {pesquisa.tipologia}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {pesquisa.amostras}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {pesquisa.data}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        statusStyles[pesquisa.status]
                      }`}
                    >
                      {pesquisa.status}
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