import NovoImovelForm from "@/components/imoveis/form/NovoImovelForm";
import { StatusCadastro } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function NovoImovelPage() {
  const clientes = await prisma.cliente.findMany({
    where: {
      status: StatusCadastro.ATIVO,
    },
    orderBy: {
      nome: "asc",
    },
    select: {
      id: true,
      codigo: true,
      nome: true,
    },
  });

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-1 text-sm font-medium text-blue-700">
              Imóveis
            </p>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Cadastrar novo imóvel
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              Preencha os dados cadastrais e as características
              do imóvel.
            </p>
          </div>

          <Link
            href="/imoveis"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Voltar para imóveis
          </Link>
        </div>

        {clientes.length === 0 && (
          <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">
              Nenhum cliente ativo encontrado
            </p>

            <p className="mt-1">
              O imóvel poderá ser cadastrado sem cliente ou você
              pode cadastrar um novo cliente antes de continuar.
            </p>

            <Link
              href="/clientes/novo"
              className="mt-3 inline-flex font-semibold text-amber-900 underline underline-offset-2 hover:text-amber-700"
            >
              Cadastrar cliente
            </Link>
          </div>
        )}

        <NovoImovelForm clientes={clientes} />
      </div>
    </main>
  );
}