import AppLayout from "@/components/AppLayout";
import NovaPesquisaForm from "@/components/pesquisas/NovaPesquisaForm";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

type NovaPesquisaPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function NovaPesquisaPage({
  params,
}: NovaPesquisaPageProps) {
  const { id } = await params;

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id,
      },
      select: {
        id: true,
        codigo: true,
        titulo: true,
      },
    });

  if (!avaliacao) {
    notFound();
  }

  return (
    <AppLayout
      title="Nova Pesquisa de Mercado"
      subtitle={`${avaliacao.codigo} — ${avaliacao.titulo}`}
      activeItem="Avaliações"
    >
      <div className="mx-auto w-full max-w-4xl space-y-6">
        <div>
          <Link
            href={`/avaliacoes/${avaliacao.id}/pesquisas`}
            className="text-sm font-semibold text-blue-700 transition hover:text-blue-800"
          >
            ← Voltar para pesquisas
          </Link>

          <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
            Cadastrar pesquisa
          </h2>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            Defina a área de estudo e os
            critérios gerais para a coleta das
            amostras de mercado.
          </p>
        </div>

        <NovaPesquisaForm
          avaliacaoId={avaliacao.id}
        />
      </div>
    </AppLayout>
  );
}