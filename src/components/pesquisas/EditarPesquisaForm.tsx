"use client";

import {
  atualizarPesquisaMercado,
  type PesquisaMercadoActionState,
} from "@/actions/pesquisaMercado";
import Link from "next/link";
import { useActionState } from "react";

type EditarPesquisaFormData = {
  id: string;
  avaliacaoId: string;
  titulo: string;
  finalidade: string;
  cidade: string;
  estado: string;
  bairroRegiao: string;
  tipologia: string;
  areaMinima: string;
  areaMaxima: string;
  valorMinimo: string;
  valorMaximo: string;
  dataPesquisa: string;
  observacoes: string;
  status: string;
};

type EditarPesquisaFormProps = {
  initialData: EditarPesquisaFormData;
};

const estadoInicial: PesquisaMercadoActionState = {
  sucesso: false,
  mensagem: "",
};

const finalidades = [
  { value: "COMPRA_VENDA", label: "Compra e venda" },
  { value: "LOCACAO", label: "Locação" },
  { value: "FINANCIAMENTO", label: "Financiamento" },
  { value: "GARANTIA", label: "Garantia" },
  { value: "JUDICIAL", label: "Judicial" },
  { value: "INVENTARIO", label: "Inventário" },
  { value: "DESAPROPRIACAO", label: "Desapropriação" },
  { value: "OUTRA", label: "Outra" },
];

const tipologias = [
  { value: "APARTAMENTO", label: "Apartamento" },
  { value: "CASA", label: "Casa" },
  { value: "TERRENO", label: "Terreno" },
  { value: "SALA_COMERCIAL", label: "Sala comercial" },
  { value: "LOJA", label: "Loja" },
  { value: "GALPAO", label: "Galpão" },
  { value: "PREDIO", label: "Prédio" },
  { value: "RURAL", label: "Rural" },
  { value: "OUTRO", label: "Outro" },
];

const statuses = [
  { value: "RASCUNHO", label: "Rascunho" },
  { value: "EM_ANDAMENTO", label: "Em andamento" },
  { value: "CONCLUIDA", label: "Concluída" },
  { value: "CANCELADA", label: "Cancelada" },
];

export default function EditarPesquisaForm({
  initialData,
}: EditarPesquisaFormProps) {
  const action = atualizarPesquisaMercado.bind(
    null,
    initialData.id,
  );

  const [estado, formAction, pendente] =
    useActionState(
      action,
      estadoInicial,
    );

  const pesquisaUrl =
    `/avaliacoes/${initialData.avaliacaoId}` +
    `/pesquisas/${initialData.id}`;

  return (
    <form
      action={formAction}
      className="space-y-6"
    >
      <input
        type="hidden"
        name="avaliacaoId"
        value={initialData.avaliacaoId}
      />

      {estado.mensagem &&
      !estado.sucesso ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700"
        >
          {estado.mensagem}
        </div>
      ) : null}

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Identificação da pesquisa
        </h2>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label
              htmlFor="titulo"
              className="block text-sm font-semibold text-slate-700"
            >
              Título *
            </label>

            <input
              id="titulo"
              name="titulo"
              type="text"
              required
              defaultValue={initialData.titulo}
              placeholder="Ex.: Pesquisa de apartamentos no Centro"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />

            {estado.erros?.titulo ? (
              <p className="mt-2 text-sm text-red-600">
                {estado.erros.titulo[0]}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="finalidade"
              className="block text-sm font-semibold text-slate-700"
            >
              Finalidade
            </label>

            <select
              id="finalidade"
              name="finalidade"
              defaultValue={initialData.finalidade}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">
                Selecione
              </option>

              {finalidades.map((item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="tipologia"
              className="block text-sm font-semibold text-slate-700"
            >
              Tipologia
            </label>

            <select
              id="tipologia"
              name="tipologia"
              defaultValue={initialData.tipologia}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">
                Selecione
              </option>

              {tipologias.map((item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="status"
              className="block text-sm font-semibold text-slate-700"
            >
              Status *
            </label>

            <select
              id="status"
              name="status"
              defaultValue={initialData.status}
              required
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            >
              {statuses.map((item) => (
                <option
                  key={item.value}
                  value={item.value}
                >
                  {item.label}
                </option>
              ))}
            </select>

            {estado.erros?.status ? (
              <p className="mt-2 text-sm text-red-600">
                {estado.erros.status[0]}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="dataPesquisa"
              className="block text-sm font-semibold text-slate-700"
            >
              Data da pesquisa
            </label>

            <input
              id="dataPesquisa"
              name="dataPesquisa"
              type="date"
              defaultValue={initialData.dataPesquisa}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Delimitação geográfica
        </h2>

        <div className="mt-6 grid gap-6 sm:grid-cols-[1fr_120px]">
          <div>
            <label
              htmlFor="cidade"
              className="block text-sm font-semibold text-slate-700"
            >
              Cidade
            </label>

            <input
              id="cidade"
              name="cidade"
              type="text"
              defaultValue={initialData.cidade}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="estado"
              className="block text-sm font-semibold text-slate-700"
            >
              Estado
            </label>

            <input
              id="estado"
              name="estado"
              type="text"
              maxLength={2}
              defaultValue={initialData.estado}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm uppercase outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="bairroRegiao"
              className="block text-sm font-semibold text-slate-700"
            >
              Bairro ou região
            </label>

            <input
              id="bairroRegiao"
              name="bairroRegiao"
              type="text"
              defaultValue={initialData.bairroRegiao}
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">
          Faixas da pesquisa
        </h2>

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <label
              htmlFor="areaMinima"
              className="block text-sm font-semibold text-slate-700"
            >
              Área mínima
            </label>

            <input
              id="areaMinima"
              name="areaMinima"
              type="text"
              inputMode="decimal"
              defaultValue={initialData.areaMinima}
              placeholder="0,00"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="areaMaxima"
              className="block text-sm font-semibold text-slate-700"
            >
              Área máxima
            </label>

            <input
              id="areaMaxima"
              name="areaMaxima"
              type="text"
              inputMode="decimal"
              defaultValue={initialData.areaMaxima}
              placeholder="0,00"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="valorMinimo"
              className="block text-sm font-semibold text-slate-700"
            >
              Valor mínimo
            </label>

            <input
              id="valorMinimo"
              name="valorMinimo"
              type="text"
              inputMode="decimal"
              defaultValue={initialData.valorMinimo}
              placeholder="0,00"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div>
            <label
              htmlFor="valorMaximo"
              className="block text-sm font-semibold text-slate-700"
            >
              Valor máximo
            </label>

            <input
              id="valorMaximo"
              name="valorMaximo"
              type="text"
              inputMode="decimal"
              defaultValue={initialData.valorMaximo}
              placeholder="0,00"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
            />
          </div>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <label
          htmlFor="observacoes"
          className="block text-sm font-semibold text-slate-700"
        >
          Observações
        </label>

        <textarea
          id="observacoes"
          name="observacoes"
          rows={6}
          defaultValue={initialData.observacoes}
          className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />
      </section>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Link
          href={pesquisaUrl}
          className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Cancelar
        </Link>

        <button
          type="submit"
          disabled={pendente}
          className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pendente
            ? "Salvando..."
            : "Salvar alterações"}
        </button>
      </div>
    </form>
  );
}