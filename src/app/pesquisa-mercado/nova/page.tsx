import { exigirSessaoPagina } from "@/lib/auth";
import NovaPesquisaMercadoForm from "@/components/NovaPesquisaMercadoForm";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

export default async function NovaPesquisaMercadoPage() {
  await exigirSessaoPagina();

  const avaliacoes = await prisma.avaliacao.findMany({
    where: {
      excluidoEm: null,
    },
    select: {
      id: true,
      codigo: true,
      titulo: true,
    },
    orderBy: {
      codigo: "asc",
    },
  });

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-blue-700">
            Pesquisa de mercado
          </p>

          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Nova pesquisa de mercado
          </h1>

          <p className="mt-2 text-sm text-slate-600">
            Cadastre os critérios e a abrangência da pesquisa de mercado.
          </p>
        </div>

        <Link
          href="/pesquisa-mercado"
          className="inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Voltar
        </Link>
      </div>

      {avaliacoes.length === 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Nenhuma avaliação foi cadastrada ainda. Você pode criar a pesquisa
          sem vínculo ou cadastrar uma avaliação antes.
        </div>
      )}

      <NovaPesquisaMercadoForm
        avaliacoes={avaliacoes}
      />
    </main>
  );
}
