import AppLayout from "@/components/AppLayout";
import NovaAmostraForm from "@/components/pesquisas/AmostraForm";
import { prisma } from "@/lib/prisma";
import Link from "next/link";

type NovaAmostraPageProps = {
  params: Promise<{
    id: string;
    pesquisaId: string;
  }>;
};

export default async function NovaAmostraPage({
  params,
}: NovaAmostraPageProps) {
  const {
    id: avaliacaoId,
    pesquisaId,
  } = await params;

  /*
   * Busca a pesquisa garantindo que ela
   * realmente pertença à avaliação presente
   * na URL.
   */
  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: pesquisaId,
        avaliacaoId,
      },

      select: {
        id: true,
        codigo: true,
        titulo: true,

        avaliacao: {
          select: {
            id: true,
            codigo: true,
            titulo: true,
          },
        },
      },
    });

  /*
   * TEMPORÁRIO PARA DIAGNÓSTICO
   *
   * Antes havia um notFound() aqui.
   * Estamos mostrando os IDs para descobrir
   * exatamente por que a rota retorna 404.
   */
  if (!pesquisa) {
    throw new Error(
      [
        "Pesquisa de mercado não encontrada.",
        `avaliacaoId=${avaliacaoId}`,
        `pesquisaId=${pesquisaId}`,
      ].join(" | "),
    );
  }

  /*
   * Também deixamos este erro explícito
   * durante o diagnóstico.
   */
  if (!pesquisa.avaliacao) {
    throw new Error(
      [
        "A pesquisa foi encontrada,",
        "mas não possui avaliação vinculada.",
        `pesquisaId=${pesquisaId}`,
      ].join(" "),
    );
  }

  const avaliacao =
    pesquisa.avaliacao;

  const pesquisaUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}`;

  return (
    <AppLayout
      title="Nova amostra"
      subtitle={`${avaliacao.codigo} — ${avaliacao.titulo}`}
      activeItem="Avaliações"
    >
      <div className="space-y-6">
        <div>
          <Link
            href={pesquisaUrl}
            className="text-sm font-medium text-blue-700 transition hover:text-blue-800"
          >
            ← Voltar para a pesquisa
          </Link>

          <div className="mt-4">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Cadastrar amostra de mercado
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              Pesquisa {pesquisa.codigo} —{" "}
              {pesquisa.titulo}
            </p>
          </div>
        </div>

        <NovaAmostraForm
          avaliacaoId={avaliacaoId}
          pesquisaId={pesquisaId}
        />
      </div>
    </AppLayout>
  );
}