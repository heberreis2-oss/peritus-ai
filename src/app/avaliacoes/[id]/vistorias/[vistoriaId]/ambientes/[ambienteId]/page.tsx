import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";

import GerenciadorFotos from "@/app/vistorias/[id]/fotos/GerenciadorFotos";
import AppLayout from "@/components/AppLayout";
import ExcluirAmbienteButton from "@/components/vistorias/ExcluirAmbienteButton";
import { prisma } from "@/lib/prisma";

type Props = {
  params: Promise<{
    id: string;
    vistoriaId: string;
    ambienteId: string;
  }>;
};

export default async function AmbienteDetalhesPage({
  params,
}: Props) {
  await exigirSessaoPagina();

  const { id, vistoriaId, ambienteId } = await params;

  const ambiente =
    await prisma.ambienteVistoria.findFirst({
      where: {
        id: ambienteId,
        vistoriaId,
        vistoria: {
          avaliacaoId: id,
        },
      },
      select: {
        id: true,
        nome: true,
        tipo: true,
        descricao: true,
        caracteristicas: true,
        observacoes: true,
        ordem: true,
        fotos: {
          orderBy: [
            {
              ordem: "asc",
            },
            {
              criadoEm: "asc",
            },
          ],
          select: {
            id: true,
            nomeArquivo: true,
            arquivo: true,
            legenda: true,
            ordem: true,
            tipoMime: true,
            tamanho: true,
            origemImagem: true,
            criadoEm: true,
          },
        },
      },
    });

  if (!ambiente) {
    notFound();
  }

  const ambientesDisponiveis =
    await prisma.ambienteVistoria.findMany({
      where: {
        vistoriaId,
      },
      orderBy: [
        {
          ordem: "asc",
        },
        {
          criadoEm: "asc",
        },
      ],
      select: {
        id: true,
        nome: true,
      },
    });

  const urlAmbientes =
    `/avaliacoes/${id}/vistorias/${vistoriaId}/ambientes`;

  const urlEditarAmbiente =
    `/avaliacoes/${id}/vistorias/${vistoriaId}/ambientes/${ambiente.id}/editar`;

  const fotos = ambiente.fotos.map((foto) => ({
    ...foto,
    criadoEm: foto.criadoEm.toISOString(),
  }));

  return (
    <AppLayout
      title={ambiente.nome}
      subtitle={
        ambiente.tipo
          ? `Ambiente da vistoria • ${ambiente.tipo}`
          : "Ambiente da vistoria"
      }
      activeItem="Vistorias"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <Link
            href={urlAmbientes}
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            ← Voltar para os ambientes
          </Link>

          <div className="flex flex-wrap items-start gap-3">
            <span className="inline-flex w-fit rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
              {ambiente.fotos.length}{" "}
              {ambiente.fotos.length === 1
                ? "foto"
                : "fotos"}
            </span>

            <Link
              href={urlEditarAmbiente}
              className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Editar ambiente
            </Link>

            <ExcluirAmbienteButton
              avaliacaoId={id}
              vistoriaId={vistoriaId}
              ambienteId={ambiente.id}
              ambienteNome={ambiente.nome}
            />
          </div>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-600">
                Ambiente
              </p>

              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                {ambiente.nome}
              </h1>

              {ambiente.tipo ? (
                <p className="mt-2 text-sm font-medium text-slate-600">
                  {ambiente.tipo}
                </p>
              ) : null}
            </div>

            <span className="inline-flex w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              Ordem {ambiente.ordem}
            </span>
          </div>

          <dl className="mt-6 grid gap-5 md:grid-cols-2">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Descrição
              </dt>

              <dd className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                {ambiente.descricao?.trim() ||
                  "Nenhuma descrição informada."}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Características
              </dt>

              <dd className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                {ambiente.caracteristicas?.trim() ||
                  "Nenhuma característica informada."}
              </dd>
            </div>

            <div className="md:col-span-2">
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Observações
              </dt>

              <dd className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                {ambiente.observacoes?.trim() ||
                  "Nenhuma observação informada."}
              </dd>
            </div>
          </dl>
        </section>

        <GerenciadorFotos
          vistoriaId={vistoriaId}
          ambienteId={ambiente.id}
          ambientesDisponiveis={
            ambientesDisponiveis
          }
          fotos={fotos}
          tituloGaleria="Registro fotográfico"
          descricaoGaleria="Fotos vinculadas exclusivamente a este ambiente. Use os botões Subir e Descer para definir a ordem."
          descricaoEstadoVazio="Nenhuma foto foi cadastrada neste ambiente. Selecione as imagens acima para iniciar o registro fotográfico."
        />
      </div>
    </AppLayout>
  );
}
