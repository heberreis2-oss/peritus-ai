"use client";

import SearchInput from "@/components/ui/SearchInput";
import Link from "next/link";
import {
  useMemo,
  useState,
  useTransition,
} from "react";

export type ClienteTipo =
  | "Pessoa Física"
  | "Pessoa Jurídica";

export type ClienteListItem = {
  id: string;
  nome: string;
  cpfCnpj: string;
  telefone: string;
  cidade: string;
  tipo: ClienteTipo;
};

type ExcluirClienteAction = (
  formData: FormData,
) => Promise<void>;

type ClientesListProps = {
  clientes: ClienteListItem[];
  excluirClienteAction: ExcluirClienteAction;
};

const tipoStyles: Record<ClienteTipo, string> = {
  "Pessoa Física":
    "bg-blue-100 text-blue-700",
  "Pessoa Jurídica":
    "bg-purple-100 text-purple-700",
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
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

function TrashIcon() {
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
      <polyline points="3 6 5 6 21 6" />
      <path d="M19 6l-1 14H6L5 6" />
      <path d="M10 11v6" />
      <path d="M14 11v6" />
      <path d="M9 6V4h6v2" />
    </svg>
  );
}

function somenteNumeros(valor: string) {
  return valor.replace(/\D/g, "");
}

function formatarCpfCnpj(valor: string) {
  const numeros = somenteNumeros(valor);

  if (numeros.length === 11) {
    return numeros.replace(
      /^(\d{3})(\d{3})(\d{3})(\d{2})$/,
      "$1.$2.$3-$4",
    );
  }

  if (numeros.length === 14) {
    return numeros.replace(
      /^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/,
      "$1.$2.$3/$4-$5",
    );
  }

  return valor || "Não informado";
}

function filterClientes(
  clientes: ClienteListItem[],
  query: string,
): ClienteListItem[] {
  const termo = query.trim().toLowerCase();
  const termoNumerico = somenteNumeros(query);

  if (!termo) {
    return clientes;
  }

  return clientes.filter((cliente) => {
    const cpfCnpjNumerico = somenteNumeros(
      cliente.cpfCnpj,
    );

    const telefoneNumerico = somenteNumeros(
      cliente.telefone,
    );

    return (
      cliente.nome.toLowerCase().includes(termo) ||
      cliente.cpfCnpj
        .toLowerCase()
        .includes(termo) ||
      cliente.telefone
        .toLowerCase()
        .includes(termo) ||
      cliente.cidade
        .toLowerCase()
        .includes(termo) ||
      cliente.tipo
        .toLowerCase()
        .includes(termo) ||
      (termoNumerico.length > 0 &&
        cpfCnpjNumerico.includes(
          termoNumerico,
        )) ||
      (termoNumerico.length > 0 &&
        telefoneNumerico.includes(
          termoNumerico,
        ))
    );
  });
}

export default function ClientesList({
  clientes,
  excluirClienteAction,
}: ClientesListProps) {
  const [search, setSearch] = useState("");
  const [clienteExcluindo, setClienteExcluindo] =
    useState<string | null>(null);

  const [pending, startTransition] =
    useTransition();

  const filteredClientes = useMemo(
    () => filterClientes(clientes, search),
    [clientes, search],
  );

  function handleExcluir(
    cliente: ClienteListItem,
  ) {
    const confirmado = window.confirm(
      `Deseja realmente excluir o cliente "${cliente.nome}"?\n\nO cliente será desativado, mas o histórico será preservado.`,
    );

    if (!confirmado) {
      return;
    }

    const formData = new FormData();
    formData.set("clienteId", cliente.id);

    setClienteExcluindo(cliente.id);

    startTransition(async () => {
      try {
        await excluirClienteAction(formData);
      } catch (error) {
        console.error(
          "Erro ao excluir cliente:",
          error,
        );

        window.alert(
          "Não foi possível excluir o cliente.",
        );
      } finally {
        setClienteExcluindo(null);
      }
    });
  }

  return (
    <>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href="/clientes/novo"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          <span className="text-lg leading-none">
            +
          </span>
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
                <th className="px-5 py-3 font-semibold">
                  Nome
                </th>

                <th className="px-5 py-3 font-semibold">
                  CPF/CNPJ
                </th>

                <th className="px-5 py-3 font-semibold">
                  Telefone
                </th>

                <th className="px-5 py-3 font-semibold">
                  Cidade
                </th>

                <th className="px-5 py-3 font-semibold">
                  Tipo
                </th>

                <th className="px-5 py-3 font-semibold">
                  Ações
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {filteredClientes.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-8 text-center text-slate-500"
                  >
                    {clientes.length === 0
                      ? "Nenhum cliente cadastrado."
                      : "Nenhum cliente encontrado."}
                  </td>
                </tr>
              ) : (
                filteredClientes.map(
                  (cliente) => {
                    const excluindo =
                      pending &&
                      clienteExcluindo ===
                        cliente.id;

                    return (
                      <tr
                        key={cliente.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4 font-medium text-slate-900">
                          {cliente.nome}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {formatarCpfCnpj(
                            cliente.cpfCnpj,
                          )}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {cliente.telefone ||
                            "Não informado"}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {cliente.cidade ||
                            "Não informada"}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              tipoStyles[
                                cliente.tipo
                              ]
                            }`}
                          >
                            {cliente.tipo}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2">
                            <Link
                              href={`/clientes/${cliente.id}`}
                              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-blue-600"
                              aria-label={`Visualizar ${cliente.nome}`}
                              title="Visualizar cliente"
                            >
                              <ViewIcon />
                            </Link>

                            <Link
                              href={`/clientes/${cliente.id}/editar`}
                              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-100 hover:text-blue-600"
                              aria-label={`Editar ${cliente.nome}`}
                              title="Editar cliente"
                            >
                              <EditIcon />
                            </Link>

                            <button
                              type="button"
                              onClick={() =>
                                handleExcluir(
                                  cliente,
                                )
                              }
                              disabled={
                                pending
                              }
                              className="rounded-lg p-1.5 text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                              aria-label={`Excluir ${cliente.nome}`}
                              title="Excluir cliente"
                            >
                              {excluindo ? (
                                <span className="block h-4 w-4 animate-spin rounded-full border-2 border-red-200 border-t-red-600" />
                              ) : (
                                <TrashIcon />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  },
                )
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}