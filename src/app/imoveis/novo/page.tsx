import AppLayout from "@/components/AppLayout";
import Link from "next/link";

export default function NovoImovelPage() {
  return (
    <AppLayout
      title="Novo Imóvel"
      subtitle="Cadastre um novo imóvel no sistema"
      activeItem="Imóveis"
    >
      <form className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Identificação do imóvel
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">
                Código
              </span>
              <input
                type="text"
                placeholder="IMV-003"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">
                Tipo do imóvel
              </span>
              <select className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option value="">Selecione</option>
                <option>Casa</option>
                <option>Apartamento</option>
                <option>Terreno</option>
                <option>Sala comercial</option>
                <option>Galpão</option>
                <option>Rural</option>
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">
                Proprietário
              </span>
              <select className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option value="">Selecione um cliente</option>
                <option>Maria Silva</option>
                <option>João Pereira</option>
                <option>Tech Solutions Ltda</option>
              </select>
            </label>

            <label className="space-y-2">
              <span className="text-sm font-medium text-slate-700">
                Matrícula
              </span>
              <input
                type="text"
                placeholder="Número da matrícula"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </label>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Endereço
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            {[
              ["CEP", "00000-000"],
              ["Rua", "Nome da rua"],
              ["Número", "Nº"],
              ["Complemento", "Apto, sala, bloco..."],
              ["Bairro", "Bairro"],
              ["Cidade", "Cidade"],
              ["Estado", "UF"],
            ].map(([label, placeholder]) => (
              <label key={label} className="space-y-2">
                <span className="text-sm font-medium text-slate-700">
                  {label}
                </span>
                <input
                  type="text"
                  placeholder={placeholder}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </label>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Características
          </h2>

          <div className="grid gap-5 md:grid-cols-3">
            {[
              ["Área do terreno (m²)", "0"],
              ["Área construída (m²)", "0"],
              ["Quartos", "0"],
              ["Banheiros", "0"],
              ["Vagas", "0"],
              ["Ano de construção", "2026"],
            ].map(([label, placeholder]) => (
              <label key={label} className="space-y-2">
                <span className="text-sm font-medium text-slate-700">
                  {label}
                </span>
                <input
                  type="number"
                  placeholder={placeholder}
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
                />
              </label>
            ))}
          </div>

          <label className="mt-5 block space-y-2">
            <span className="text-sm font-medium text-slate-700">
              Observações
            </span>
            <textarea
              rows={5}
              placeholder="Informações adicionais sobre o imóvel..."
              className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </label>
        </section>

        <div className="flex justify-end gap-3">
          <Link
            href="/imoveis"
            className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancelar
          </Link>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Salvar Imóvel
          </button>
        </div>
      </form>
    </AppLayout>
  );
}