"use client";

import SearchInput from "@/components/ui/SearchInput";
import { clientesMock, type Cliente, type ClienteTipo } from "@/data/clientes";
import Link from "next/link";
import { useMemo, useState } from "react";

const tipoStyles: Record<ClienteTipo, string> = {
  "Pessoa Física": "bg-blue-100 text-blue-700",
  "Pessoa Jurídica": "bg-purple-100 text-purple-700",
};

function EditIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function ViewIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function filterClientes(clientes: Cliente[], query: string): Cliente[] {
  const term = query.trim().toLowerCase();
  if (!term) return clientes;

  return clientes.filter(
    (cliente) =>
      cliente.nome.toLowerCase().includes(term) ||
      cliente.cpfCnpj.includes(term) ||
      cliente.telefone.includes(term) ||
      cliente.cidade.toLowerCase().includes(term) ||
      cliente.tipo.toLowerCase().includes(term),
  );
}

export default function ClientesList() {
  const [search, setSearch] = useState("");

  const filteredClientes = useMemo(
    () => filterClientes(clientesMock, search),
    [search],
  );

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/clientes/novo"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          <span className="text-lg leading-none">+</span>
          Novo Cliente
        </Link>

        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Pesquisar clientes..."
        />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-semibold">Nome</th>
                <th className="px-5 py-3 font-semibold">CPF/CNPJ</th>
                <th className="px-5 py-3 font-semibold">Telefone</th>
                <th className="px-5 py-3 font-semibold">Cidade</th>
                <th className="px-5 py-3 font-semibold">Tipo</th>
                <th className="px-5 py-3 font-semibold">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredClientes.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-slate-500"
                  >
                    Nenhum cliente encontrado.
                  </td>
                </tr>
              ) : (
                filteredClientes.map((cliente) => (
                  <tr
                    key={cliente.id}
                    className="transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4 font-medium text-slate-900">
                      {cliente.nome}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {cliente.cpfCnpj}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {cliente.telefone}
                    </td>
                    <td className="px-5 py-4 text-slate-600">
                      {cliente.cidade}
                    </td>
                    <td className="px-5 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${tipoStyles[cliente.tipo]}`}
                      >
                        {cliente.tipo}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-blue-600"
                          aria-label={`Visualizar ${cliente.nome}`}
                        >
                          <ViewIcon />
                        </button>
                        <button
                          type="button"
                          className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-blue-600"
                          aria-label={`Editar ${cliente.nome}`}
                        >
                          <EditIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
