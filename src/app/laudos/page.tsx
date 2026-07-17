import AppLayout from "@/components/AppLayout";
import Link from "next/link";

const laudos = [
  {
    id: "LAU-001",
    cliente: "Maria Silva",
    imovel: "Apartamento - Av. Paulista",
    tipo: "Avaliação Residencial",
    emissao: "18/07/2026",
    status: "Concluído",
  },
  {
    id: "LAU-002",
    cliente: "João Pereira",
    imovel: "Casa - Rua das Flores",
    tipo: "Perícia Judicial",
    emissao: "20/07/2026",
    status: "Em elaboração",
  },
  {
    id: "LAU-003",
    cliente: "Tech Solutions Ltda",
    imovel: "Sala Comercial",
    tipo: "Avaliação Comercial",
    emissao: "15/07/2026",
    status: "Revisão",
  },
];

const statusStyles: Record<string, string> = {
  Concluído: "bg-emerald-100 text-emerald-700",
  "Em elaboração": "bg-blue-100 text-blue-700",
  Revisão: "bg-amber-100 text-amber-700",
};

export default function LaudosPage() {
  return (
    <AppLayout
      title="Laudos"
      subtitle="Gerencie todos os laudos emitidos"
      activeItem="Laudos"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/laudos/novo"
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
        >
          + Novo Laudo
        </Link>

        <input
          type="search"
          placeholder="Pesquisar laudos..."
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
                <th className="px-5 py-4">Tipo</th>
                <th className="px-5 py-4">Emissão</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {laudos.map((laudo) => (
                <tr
                  key={laudo.id}
                  className="transition hover:bg-slate-50"
                >
                  <td className="px-5 py-4 font-medium text-slate-900">
                    {laudo.id}
                  </td>

                  <td className="px-5 py-4 text-slate-700">
                    {laudo.cliente}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {laudo.imovel}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {laudo.tipo}
                  </td>

                  <td className="px-5 py-4 text-slate-600">
                    {laudo.emissao}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        statusStyles[laudo.status]
                      }`}
                    >
                      {laudo.status}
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