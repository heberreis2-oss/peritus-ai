import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";

export default async function ConfiguracoesPage() {
  await exigirSessaoPagina();

  return (
    <AppLayout
      title="Configurações"
      subtitle="Personalize o sistema PERITUS AI"
      activeItem="Configurações"
    >
      <div className="grid gap-6 lg:grid-cols-2">

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">
            Dados da Empresa
          </h2>

          <div className="space-y-4">
            <input
              type="text"
              placeholder="Nome da empresa"
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
            />

            <input
              type="text"
              placeholder="CNPJ"
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
            />

            <input
              type="email"
              placeholder="E-mail"
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
            />

            <input
              type="text"
              placeholder="Telefone"
              className="w-full rounded-lg border border-slate-300 px-4 py-3"
            />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">
            Preferências
          </h2>

          <div className="space-y-4">

            <label className="flex items-center justify-between">
              <span>Modo Escuro</span>
              <input type="checkbox" />
            </label>

            <label className="flex items-center justify-between">
              <span>Receber notificações</span>
              <input type="checkbox" defaultChecked />
            </label>

            <label className="flex items-center justify-between">
              <span>Salvar automaticamente</span>
              <input type="checkbox" defaultChecked />
            </label>

          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <button
            className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
          >
            Salvar Configurações
          </button>
        </div>

      </div>
    </AppLayout>
  );
}