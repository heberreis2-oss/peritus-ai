import AppLayout from "@/components/AppLayout";
import Link from "next/link";

export default function NovoLaudoPage() {
  return (
    <AppLayout
      title="Novo Laudo"
      subtitle="Cadastre as informações para emissão de um novo laudo"
      activeItem="Laudos"
    >
      <form className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Dados do Laudo
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Cliente
              </label>

              <select className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option value="">Selecione o cliente</option>
                <option value="maria-silva">Maria Silva</option>
                <option value="joao-pereira">João Pereira</option>
                <option value="tech-solutions">Tech Solutions Ltda</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Imóvel
              </label>

              <select className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option value="">Selecione o imóvel</option>
                <option value="apartamento-paulista">
                  Apartamento - Av. Paulista
                </option>
                <option value="casa-flores">Casa - Rua das Flores</option>
                <option value="sala-comercial">Sala Comercial</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Tipo de laudo
              </label>

              <select className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option value="">Selecione o tipo</option>
                <option value="avaliacao-residencial">
                  Avaliação Residencial
                </option>
                <option value="avaliacao-comercial">
                  Avaliação Comercial
                </option>
                <option value="pericia-judicial">Perícia Judicial</option>
                <option value="garantia-bancaria">Garantia Bancária</option>
                <option value="inventario">Inventário</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Data de emissão
              </label>

              <input
                type="date"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Responsável técnico
              </label>

              <input
                type="text"
                placeholder="Nome do responsável técnico"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Registro profissional
              </label>

              <input
                type="text"
                placeholder="Ex.: CREA 123456"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Informações da Avaliação
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Finalidade
              </label>

              <select className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option value="">Selecione a finalidade</option>
                <option value="compra-venda">Compra e venda</option>
                <option value="financiamento">Financiamento</option>
                <option value="judicial">Processo judicial</option>
                <option value="inventario">Inventário</option>
                <option value="garantia">Garantia</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Valor avaliado
              </label>

              <input
                type="text"
                placeholder="R$ 0,00"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Método de avaliação
              </label>

              <select className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option value="">Selecione o método</option>
                <option value="comparativo">
                  Método Comparativo Direto de Dados de Mercado
                </option>
                <option value="evolutivo">Método Evolutivo</option>
                <option value="involutivo">Método Involutivo</option>
                <option value="capitalizacao">Capitalização da Renda</option>
              </select>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Grau de fundamentação
              </label>

              <select className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100">
                <option value="">Selecione</option>
                <option value="grau-i">Grau I</option>
                <option value="grau-ii">Grau II</option>
                <option value="grau-iii">Grau III</option>
              </select>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Descrição e conclusão
          </h2>

          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Descrição do imóvel
              </label>

              <textarea
                rows={5}
                placeholder="Descreva as características do imóvel..."
                className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Conclusão do laudo
              </label>

              <textarea
                rows={5}
                placeholder="Digite a conclusão da avaliação..."
                className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Observações adicionais
              </label>

              <textarea
                rows={4}
                placeholder="Digite informações adicionais..."
                className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href="/laudos"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Cancelar
          </Link>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Salvar Laudo
          </button>
        </div>
      </form>
    </AppLayout>
  );
}