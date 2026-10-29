import { exigirSessaoPagina } from "@/lib/auth";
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
  await exigirSessaoPagina();

  const {
    id: avaliacaoId,
    pesquisaId,
  } = await params;

  console.log(
    "[NovaAmostraPage] Parâmetros recebidos:",
    {
      avaliacaoId,
      pesquisaId,
    },
  );

  const pesquisa =
    await prisma.pesquisaMercado.findUnique({
      where: {
        id: pesquisaId,
      },

      select: {
        id: true,
        codigo: true,
        titulo: true,
        avaliacaoId: true,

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
   * =========================================================
   * DIAGNÓSTICO
   * =========================================================
   */

  if (!pesquisa) {
    return (
      <AppLayout
        title="Diagnóstico da amostra"
        subtitle="Pesquisa não encontrada"
        activeItem="Avaliações"
      >
        <div className="rounded-xl border border-red-300 bg-red-50 p-6">
          <h2 className="text-xl font-bold text-red-900">
            Pesquisa não encontrada
          </h2>

          <div className="mt-4 space-y-2 text-sm text-red-900">
            <p>
              <strong>
                Avaliação recebida:
              </strong>{" "}
              {avaliacaoId}
            </p>

            <p>
              <strong>
                Pesquisa recebida:
              </strong>{" "}
              {pesquisaId}
            </p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (
    pesquisa.avaliacaoId !==
    avaliacaoId
  ) {
    return (
      <AppLayout
        title="Diagnóstico da amostra"
        subtitle="Pesquisa vinculada a outra avaliação"
        activeItem="Avaliações"
      >
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-6">
          <h2 className="text-xl font-bold text-amber-950">
            A pesquisa existe, mas o vínculo
            com a avaliação é diferente.
          </h2>

          <div className="mt-4 space-y-2 text-sm text-amber-950">
            <p>
              <strong>
                Avaliação da URL:
              </strong>{" "}
              {avaliacaoId}
            </p>

            <p>
              <strong>
                Avaliação gravada na pesquisa:
              </strong>{" "}
              {pesquisa.avaliacaoId ??
                "NENHUMA"}
            </p>

            <p>
              <strong>
                Pesquisa:
              </strong>{" "}
              {pesquisa.id}
            </p>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!pesquisa.avaliacao) {
    return (
      <AppLayout
        title="Diagnóstico da amostra"
        subtitle="Avaliação não encontrada"
        activeItem="Avaliações"
      >
        <div className="rounded-xl border border-red-300 bg-red-50 p-6">
          <h2 className="text-xl font-bold text-red-900">
            A pesquisa possui um avaliacaoId,
            mas a avaliação relacionada não foi
            encontrada.
          </h2>

          <p className="mt-4 text-sm text-red-900">
            Avaliação vinculada:{" "}
            {pesquisa.avaliacaoId}
          </p>
        </div>
      </AppLayout>
    );
  }

  /*
   * =========================================================
   * TUDO CERTO
   * =========================================================
   */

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
      <div>
        <Link
          href={pesquisaUrl}
          className="text-sm font-medium text-blue-600 hover:underline"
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

      <div className="mt-6">
        <NovaAmostraForm
          avaliacaoId={avaliacaoId}
          pesquisaId={pesquisaId}
        />
      </div>
    </AppLayout>
  );
}