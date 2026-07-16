import AppLayout from "@/components/AppLayout";
import Link from "next/link";

export default function ImoveisPage() {
  return (
    <AppLayout
      title="Imóveis"
      subtitle="Gerencie todos os imóveis cadastrados"
      activeItem="Imóveis"
    >
      <div className="flex items-center justify-between mb-6">
        <Link
          href="/imoveis/novo"
          className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition"
        >
          + Novo Imóvel
        </Link>

        <input
          type="text"
          placeholder="Pesquisar imóveis..."
          className="w-80 rounded-lg border border-slate-300 px-4 py-2"
        />
      </div>

      <div className="rounded-xl border bg-white overflow-hidden">
        <table className="w-full">
          <thead className="bg-slate-100">
            <tr>
              <th className="p-4 text-left">Código</th>
              <th className="p-4 text-left">Tipo</th>
              <th className="p-4 text-left">Endereço</th>
              <th className="p-4 text-left">Cidade</th>
              <th className="p-4 text-left">Situação</th>
              <th className="p-4 text-center">Ações</th>
            </tr>
          </thead>

          <tbody>
            <tr className="border-t">
              <td className="p-4">IMV-001</td>
              <td className="p-4">Casa</td>
              <td className="p-4">Rua das Flores, 120</td>
              <td className="p-4">São Paulo</td>
              <td className="p-4">
                <span className="rounded-full bg-green-100 px-3 py-1 text-sm text-green-700">
                  Disponível
                </span>
              </td>
              <td className="p-4 text-center">👁 ✏️</td>
            </tr>

            <tr className="border-t">
              <td className="p-4">IMV-002</td>
              <td className="p-4">Apartamento</td>
              <td className="p-4">Av. Paulista, 800</td>
              <td className="p-4">São Paulo</td>
              <td className="p-4">
                <span className="rounded-full bg-yellow-100 px-3 py-1 text-sm text-yellow-700">
                  Em avaliação
                </span>
              </td>
              <td className="p-4 text-center">👁 ✏️</td>
            </tr>
          </tbody>
        </table>
      </div>
    </AppLayout>
  );
}