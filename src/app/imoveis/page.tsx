import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import {
  obterLabelStatusImovel,
  obterLabelTipoImovel,
} from "@/data/imoveis";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

import BotaoExcluirImovel from "./components/BotaoExcluirImovel";

type ImoveisPageProps = {
  searchParams: Promise<{
    q?: string;
  }>;
};

function montarEndereco(imovel: {
  logradouro: string | null;
  numero: string | null;
  bairro: string | null;
}) {
  const ruaNumero = [
    imovel.logradouro,
    imovel.numero,
  ]
    .filter(Boolean)
    .join(", ");

  const partes = [
    ruaNumero,
    imovel.bairro,
  ].filter(Boolean);

  if (partes.length === 0) {
    return "Endereço não informado";
  }

  return partes.join(" - ");
}

export default async function ImoveisPage({
  searchParams,
}: ImoveisPageProps) {
  await exigirSessaoPagina();

  const parametros = await searchParams;
  const pesquisa = parametros.q?.trim() ?? "";

  const imoveis = await prisma.imovel.findMany({
    where: {
      status: "ATIVO",

      ...(pesquisa
        ? {
            OR: [
              {
                codigo: {
                  contains: pesquisa,
                  mode: "insensitive" as const,
                },
              },
              {
                titulo: {
                  contains: pesquisa,
                  mode: "insensitive" as const,
                },
              },
              {
                logradouro: {
                  contains: pesquisa,
                  mode: "insensitive" as const,
                },
              },
              {
                bairro: {
                  contains: pesquisa,
                  mode: "insensitive" as const,
                },
              },
              {
                cidade: {
                  contains: pesquisa,
                  mode: "insensitive" as const,
                },
              },
              {
                cliente: {
                  nome: {
                    contains: pesquisa,
                    mode: "insensitive" as const,
                  },
                },
              },
            ],
          }
        : {}),
    },

    select: {
      id: true,
      codigo: true,
      titulo: true,
      tipo: true,
      logradouro: true,
      numero: true,
      bairro: true,
      cidade: true,
      estado: true,
      status: true,

      cliente: {
        select: {
          nome: true,
        },
      },
    },

    orderBy: {
      criadoEm: "desc",
    },
  });

  return (
    <AppLayout
      title="Imóveis"
      subtitle="Gerencie todos os imóveis cadastrados"
      activeItem="Imóveis"
    >
      <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <Link
          href="/imoveis/novo"
          className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white transition hover:bg-blue-700"
        >
          + Novo Imóvel
        </Link>

        <form
          method="GET"
          className="flex w-full gap-2 lg:w-auto"
        >
          <input
            type="search"
            name="q"
            defaultValue={pesquisa}
            placeholder="Código, título, cidade ou cliente..."
            className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100 lg:w-80"
          />

          <button
            type="submit"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Pesquisar
          </button>

          {pesquisa ? (
            <Link
              href="/imoveis"
              className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Limpar
            </Link>
          ) : null}
        </form>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {imoveis.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <h2 className="text-lg font-semibold text-slate-900">
              {pesquisa
                ? "Nenhum imóvel encontrado"
                : "Nenhum imóvel cadastrado"}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {pesquisa
                ? "Tente pesquisar usando outro código, título, endereço, cidade ou cliente."
                : "Cadastre o primeiro imóvel para começar."}
            </p>

            {!pesquisa ? (
              <Link
                href="/imoveis/novo"
                className="mt-5 inline-flex items-center justify-center rounded-lg bg-blue-600 px-4 py-2.5 font-medium text-white transition hover:bg-blue-700"
              >
                Cadastrar imóvel
              </Link>
            ) : null}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1120px]">
              <thead className="bg-slate-100">
                <tr>
                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">
                    Código
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">
                    Imóvel
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">
                    Tipo
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">
                    Endereço
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">
                    Cidade
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">
                    Cliente
                  </th>

                  <th className="px-4 py-3 text-left text-sm font-semibold text-slate-700">
                    Status
                  </th>

                  <th className="px-4 py-3 text-center text-sm font-semibold text-slate-700">
                    Ações
                  </th>
                </tr>
              </thead>

              <tbody>
                {imoveis.map((imovel) => (
                  <tr
                    key={imovel.id}
                    className="border-t border-slate-200 transition hover:bg-slate-50"
                  >
                    <td className="whitespace-nowrap px-4 py-4 text-sm font-medium text-slate-900">
                      {imovel.codigo}
                    </td>

                    <td className="px-4 py-4">
                      <div className="max-w-56">
                        <p className="truncate text-sm font-medium text-slate-900">
                          {imovel.titulo}
                        </p>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">
                      {obterLabelTipoImovel(
                        imovel.tipo,
                      )}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-600">
                      <div className="max-w-64">
                        <p className="truncate">
                          {montarEndereco(imovel)}
                        </p>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4 text-sm text-slate-600">
                      {imovel.cidade
                        ? `${imovel.cidade}${
                            imovel.estado
                              ? `/${imovel.estado}`
                              : ""
                          }`
                        : "Não informada"}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-600">
                      <div className="max-w-48">
                        <p className="truncate">
                          {imovel.cliente?.nome ??
                            "Sem cliente vinculado"}
                        </p>
                      </div>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      <span className="inline-flex rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-700">
                        {obterLabelStatusImovel(
                          imovel.status,
                        )}
                      </span>
                    </td>

                    <td className="whitespace-nowrap px-4 py-4">
                      <div className="flex items-start justify-center gap-2">
                        <Link
                          href={`/imoveis/${imovel.id}`}
                          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
                        >
                          Visualizar
                        </Link>

                        <Link
                          href={`/imoveis/${imovel.id}/editar`}
                          className="rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
                        >
                          Editar
                        </Link>

                        <BotaoExcluirImovel
                          imovelId={imovel.id}
                          nomeImovel={imovel.titulo}
                        />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {imoveis.length > 0 ? (
        <p className="mt-4 text-sm text-slate-500">
          {imoveis.length}{" "}
          {imoveis.length === 1
            ? "imóvel encontrado"
            : "imóveis encontrados"}
          .
        </p>
      ) : null}
    </AppLayout>
  );
}