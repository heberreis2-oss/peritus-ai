import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  DoorOpen,
  Plus,
} from "lucide-react";

import MoverAmbienteButton from "@/components/vistorias/MoverAmbienteButton";
import { prisma } from "@/lib/prisma";

interface AmbientesPageProps {
  params: Promise<{
    id: string;
    vistoriaId: string;
  }>;
}

export default async function AmbientesPage({
  params,
}: AmbientesPageProps) {
  const { id: avaliacaoId, vistoriaId } =
    await params;

  const vistoria = await prisma.vistoria.findFirst({
    where: {
      id: vistoriaId,
      avaliacaoId,
    },
    select: {
      id: true,
      codigo: true,
      titulo: true,
      ambientes: {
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
          tipo: true,
          descricao: true,
          ordem: true,
          _count: {
            select: {
              fotos: true,
            },
          },
        },
      },
    },
  });

  if (!vistoria) {
    notFound();
  }

  const baseUrl =
    `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}`;

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="mb-8">
          <Link
            href={baseUrl}
            className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition hover:text-blue-600"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para a vistoria
          </Link>

          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="mb-2 flex items-center gap-2 text-sm text-gray-500">
                <span>{vistoria.codigo}</span>
                <span>•</span>
                <span>{vistoria.titulo}</span>
              </div>

              <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
                Ambientes
              </h1>

              <p className="mt-2 max-w-2xl text-sm text-gray-600">
                Organize os ambientes inspecionados e
                relacione posteriormente fotos, patologias
                e observações técnicas.
              </p>
            </div>

            <Link
              href={`${baseUrl}/ambientes/novo`}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Plus className="h-5 w-5" />
              Novo ambiente
            </Link>
          </div>
        </header>

        {vistoria.ambientes.length === 0 ? (
          <section className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <DoorOpen className="h-7 w-7" />
            </div>

            <h2 className="mt-5 text-lg font-semibold text-gray-900">
              Nenhum ambiente cadastrado
            </h2>

            <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
              Cadastre o primeiro ambiente vistoriado,
              como fachada, sala, cozinha, dormitório ou
              área externa.
            </p>

            <Link
              href={`${baseUrl}/ambientes/novo`}
              className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              <Plus className="h-5 w-5" />
              Cadastrar primeiro ambiente
            </Link>
          </section>
        ) : (
          <section className="grid gap-4 md:grid-cols-2">
            {vistoria.ambientes.map(
              (ambiente, indice) => {
                const primeiro = indice === 0;
                const ultimo =
                  indice ===
                  vistoria.ambientes.length - 1;

                return (
                  <article
                    key={ambiente.id}
                    className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-blue-400 hover:shadow-md"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <Link
                        href={`${baseUrl}/ambientes/${ambiente.id}`}
                        className="group flex min-w-0 flex-1 gap-4"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                          <DoorOpen className="h-5 w-5" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <h2 className="truncate text-lg font-semibold text-gray-900">
                                {ambiente.nome}
                              </h2>

                              {ambiente.tipo ? (
                                <p className="mt-1 text-sm text-gray-500">
                                  {ambiente.tipo}
                                </p>
                              ) : null}
                            </div>

                            <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-gray-400 transition group-hover:translate-x-1 group-hover:text-blue-600" />
                          </div>

                          {ambiente.descricao ? (
                            <p className="mt-3 line-clamp-2 text-sm text-gray-600">
                              {ambiente.descricao}
                            </p>
                          ) : null}

                          <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-gray-500">
                            <div className="flex items-center gap-2">
                              <Camera className="h-4 w-4" />

                              <span>
                                {ambiente._count.fotos}{" "}
                                {ambiente._count.fotos ===
                                1
                                  ? "foto"
                                  : "fotos"}
                              </span>
                            </div>

                            <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-600">
                              Ordem {ambiente.ordem}
                            </span>
                          </div>
                        </div>
                      </Link>
                    </div>

                    <div className="mt-5 flex flex-wrap justify-end gap-2 border-t border-gray-100 pt-4">
                      <MoverAmbienteButton
                        avaliacaoId={avaliacaoId}
                        vistoriaId={vistoriaId}
                        ambienteId={ambiente.id}
                        direcao="subir"
                        desabilitado={primeiro}
                      />

                      <MoverAmbienteButton
                        avaliacaoId={avaliacaoId}
                        vistoriaId={vistoriaId}
                        ambienteId={ambiente.id}
                        direcao="descer"
                        desabilitado={ultimo}
                      />
                    </div>
                  </article>
                );
              },
            )}
          </section>
        )}
      </div>
    </main>
  );
}