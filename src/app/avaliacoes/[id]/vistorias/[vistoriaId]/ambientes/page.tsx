import { excluirFotoVistoriaComArquivo } from "@/lib/arquivos/excluirFotoVistoria";
import { salvarFotoPrivada } from "@/lib/arquivos/fotos";
import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  Camera,
  ChevronRight,
  DoorOpen,
  ImagePlus,
  Plus,
  Trash2,
} from "lucide-react";

import MoverAmbienteButton from "@/components/vistorias/MoverAmbienteButton";
import { obterUsuarioSessao } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

interface AmbientesPageProps {
  params: Promise<{
    id: string;
    vistoriaId: string;
  }>;
}

const TAMANHO_MAXIMO_ARQUIVO = 4 * 1024 * 1024;

const TIPOS_PERMITIDOS = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

function arquivoEhImagemPermitida(arquivo: File) {
  return TIPOS_PERMITIDOS.includes(
    arquivo.type as (typeof TIPOS_PERMITIDOS)[number],
  );
}



async function exigirUsuarioAutenticado() {
  const usuario = await obterUsuarioSessao();

  if (!usuario) {
    throw new Error("Usuário não autenticado.");
  }

  return usuario;
}

export default async function AmbientesPage({
  params,
}: AmbientesPageProps) {
  await exigirSessaoPagina();

  const { id: avaliacaoId, vistoriaId } = await params;

  const vistoria = await prisma.vistoria.findFirst({
    where: {
      id: vistoriaId,
      avaliacaoId,
    },
    select: {
      id: true,
      codigo: true,
      titulo: true,
      _count: {
        select: {
          fotos: true,
        },
      },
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
          fotos: {
            orderBy: {
              ordem: "asc",
            },
            select: {
              id: true,
              nomeArquivo: true,
              legenda: true,
              arquivo: true,
            },
          },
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

  async function adicionarFotosAmbiente(formData: FormData) {
    "use server";
  await exigirSessaoPagina();

    await exigirUsuarioAutenticado();

    const ambienteId = formData.get("ambienteId");

    if (
      typeof ambienteId !== "string" ||
      !ambienteId.trim()
    ) {
      throw new Error("Ambiente não informado.");
    }

    const ambiente = await prisma.ambienteVistoria.findFirst({
      where: {
        id: ambienteId,
        vistoriaId,
      },
      select: {
        id: true,
        nome: true,
      },
    });

    if (!ambiente) {
      throw new Error(
        "O ambiente selecionado não pertence a esta vistoria.",
      );
    }

    const vistoriaAtual = await prisma.vistoria.findFirst({
      where: {
        id: vistoriaId,
        avaliacaoId,
      },
      select: {
        id: true,
        _count: {
          select: {
            fotos: true,
          },
        },
      },
    });

    if (!vistoriaAtual) {
      throw new Error("Vistoria não encontrada.");
    }

    const arquivos = [
      ...formData.getAll("fotoCamera"),
      ...formData.getAll("arquivos"),
    ].filter(
      (valor): valor is File =>
        valor instanceof File && valor.size > 0,
    );

    if (arquivos.length === 0) {
      throw new Error(
        "Selecione ou tire pelo menos uma fotografia.",
      );
    }

    for (const arquivo of arquivos) {
      if (!arquivoEhImagemPermitida(arquivo)) {
        throw new Error(
          "Envie somente imagens JPG, PNG ou WEBP.",
        );
      }

      if (arquivo.size > TAMANHO_MAXIMO_ARQUIVO) {
        throw new Error(
          "Cada fotografia deve possuir no máximo 4 MB.",
        );
      }
    }

    let proximaOrdem = vistoriaAtual._count.fotos;

    for (const arquivo of arquivos) {


      await salvarFotoPrivada(arquivo, `vistorias/${vistoriaId}`, async (dataUrl, info) => prisma.fotoVistoria.create({
        data: {
          vistoriaId,
          ambienteId: ambiente.id,
          nomeArquivo:
            arquivo.name || "foto-sem-nome",
          arquivo: dataUrl,
          legenda: ambiente.nome,
          ambiente: ambiente.nome,
          ordem: proximaOrdem,
          tipoMime: info.tipoMime,
          tamanho: info.tamanho,
        },
      }));

      proximaOrdem += 1;
    }

    revalidatePath(baseUrl);
    revalidatePath(`${baseUrl}/ambientes`);
    revalidatePath(`${baseUrl}/fotos`);
    revalidatePath(`/avaliacoes/${avaliacaoId}/laudo`);

    redirect(`${baseUrl}/ambientes`);
  }

  async function excluirFotoAmbiente(
    formData: FormData,
  ) {
    "use server";
  await exigirSessaoPagina();

    await exigirUsuarioAutenticado();

    const fotoId = formData.get("fotoId");

    if (
      typeof fotoId !== "string" ||
      !fotoId.trim()
    ) {
      throw new Error(
        "Fotografia não informada.",
      );
    }

    const foto =
      await prisma.fotoVistoria.findFirst({
        where: {
          id: fotoId,
          vistoriaId,
        },
        select: {
          id: true,
        },
      });

    if (!foto) {
      throw new Error(
        "Fotografia não encontrada.",
      );
    }

    await excluirFotoVistoriaComArquivo(foto.id);

    revalidatePath(baseUrl);
    revalidatePath(`${baseUrl}/ambientes`);
    revalidatePath(`${baseUrl}/fotos`);
    revalidatePath(
      `/avaliacoes/${avaliacaoId}/laudo`,
    );

    redirect(`${baseUrl}/ambientes`);
  }

  async function excluirAmbienteLocal(
    formData: FormData,
  ) {
    "use server";
  await exigirSessaoPagina();

    await exigirUsuarioAutenticado();

    const ambienteId =
      formData.get("ambienteId");

    if (
      typeof ambienteId !== "string" ||
      !ambienteId.trim()
    ) {
      throw new Error(
        "Ambiente não informado.",
      );
    }

    const ambiente =
      await prisma.ambienteVistoria.findFirst({
        where: {
          id: ambienteId,
          vistoriaId,
        },
        select: {
          id: true,
          nome: true,
          _count: {
            select: {
              fotos: true,
            },
          },
        },
      });

    if (!ambiente) {
      throw new Error(
        "Ambiente não encontrado.",
      );
    }

    if (ambiente._count.fotos > 0) {
      throw new Error(
        `O ambiente "${ambiente.nome}" ainda possui ${ambiente._count.fotos} foto(s). Exclua as fotos do ambiente antes de removê-lo.`,
      );
    }

    await prisma.$transaction(
      async (tx) => {
        await tx.ambienteVistoria.delete({
          where: {
            id: ambiente.id,
          },
        });

        const ambientesRestantes =
          await tx.ambienteVistoria.findMany({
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
            },
          });

        for (
          let indice = 0;
          indice <
          ambientesRestantes.length;
          indice++
        ) {
          await tx.ambienteVistoria.update({
            where: {
              id:
                ambientesRestantes[
                  indice
                ].id,
            },
            data: {
              ordem: indice + 1,
            },
          });
        }
      },
    );

    revalidatePath(baseUrl);
    revalidatePath(`${baseUrl}/ambientes`);
    revalidatePath(
      `/avaliacoes/${avaliacaoId}/laudo`,
    );

    redirect(`${baseUrl}/ambientes`);
  }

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
                Ambientes e Fotos
              </h1>

              <p className="mt-2 max-w-2xl text-sm text-gray-600">
                Cadastre cada ambiente e registre suas fotografias
                no mesmo lugar. As imagens ficam automaticamente
                vinculadas ao ambiente e à vistoria.
              </p>

              <p className="mt-2 text-sm font-medium text-blue-700">
                {vistoria.ambientes.length}{" "}
                {vistoria.ambientes.length === 1
                  ? "ambiente"
                  : "ambientes"}{" "}
                • {vistoria._count.fotos}{" "}
                {vistoria._count.fotos === 1 ? "foto" : "fotos"}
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
              Cadastre o primeiro ambiente. Depois você poderá
              tirar ou enviar as fotos dele nesta mesma tela.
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
          <section className="space-y-5">
            {vistoria.ambientes.map((ambiente, indice) => {
              const primeiro = indice === 0;
              const ultimo =
                indice === vistoria.ambientes.length - 1;

              return (
                <article
                  key={ambiente.id}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
                >
                  <div className="p-5 sm:p-6">
                    <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                      <Link
                        href={`${baseUrl}/ambientes/${ambiente.id}`}
                        className="group flex min-w-0 flex-1 gap-4"
                      >
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
                          <DoorOpen className="h-5 w-5" />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-start gap-3">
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
                        </div>
                      </Link>

                      <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-4 py-3">
                        <Camera className="h-5 w-5 text-gray-500" />
                        <span className="text-sm font-semibold text-gray-700">
                          {ambiente._count.fotos}{" "}
                          {ambiente._count.fotos === 1
                            ? "foto"
                            : "fotos"}
                        </span>
                      </div>
                    </div>

                    {ambiente.fotos.length > 0 ? (
                      <div className="mt-5 border-t border-gray-100 pt-4">
                        <p className="mb-3 text-xs font-bold uppercase tracking-wide text-gray-500">
                          Fotos vinculadas ao ambiente
                        </p>

                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          {ambiente.fotos.map(
                            (foto) => (
                              <div
                                key={foto.id}
                                className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-gray-50 p-3"
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <Camera className="h-4 w-4 shrink-0 text-gray-500" />

                                  <span
                                    title={
                                      foto.legenda ??
                                      foto.nomeArquivo
                                    }
                                    className="truncate text-xs font-medium text-gray-700"
                                  >
                                    {foto.legenda ??
                                      foto.nomeArquivo}
                                  </span>
                                </div>

                                <form
                                  action={
                                    excluirFotoAmbiente
                                  }
                                >
                                  <input
                                    type="hidden"
                                    name="fotoId"
                                    value={foto.id}
                                  />

                                  <button
                                    type="submit"
                                    title="Excluir foto"
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 transition hover:bg-red-50"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                </form>
                              </div>
                            ),
                          )}
                        </div>
                      </div>
                    ) : null}

                    <form
                      action={adicionarFotosAmbiente}
                      className="mt-5 border-t border-gray-100 pt-5"
                    >
                      <input
                        type="hidden"
                        name="ambienteId"
                        value={ambiente.id}
                      />

                      <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-4 sm:p-5">
                        <div className="flex items-center gap-2">
                          <ImagePlus className="h-5 w-5 text-blue-600" />
                          <h3 className="text-sm font-bold text-gray-900">
                            Fotos de {ambiente.nome}
                          </h3>
                        </div>

                        <p className="mt-1 text-xs leading-5 text-gray-600">
                          As fotos adicionadas aqui serão vinculadas
                          automaticamente a este ambiente.
                        </p>

                        <div className="mt-4 grid gap-4 md:grid-cols-2">
                          <div>
                            <label
                              htmlFor={`camera-${ambiente.id}`}
                              className="block text-sm font-semibold text-gray-700"
                            >
                              Câmera
                            </label>

                            <input
                              id={`camera-${ambiente.id}`}
                              name="fotoCamera"
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              capture="environment"
                              className="mt-2 block w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-blue-700"
                            />

                            <p className="mt-2 text-xs text-gray-500">
                              No celular, use para fotografar o
                              ambiente no local.
                            </p>
                          </div>

                          <div>
                            <label
                              htmlFor={`arquivos-${ambiente.id}`}
                              className="block text-sm font-semibold text-gray-700"
                            >
                              Galeria / arquivos
                            </label>

                            <input
                              id={`arquivos-${ambiente.id}`}
                              name="arquivos"
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              multiple
                              className="mt-2 block w-full rounded-xl border border-gray-300 bg-white px-3 py-3 text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-blue-700"
                            />

                            <p className="mt-2 text-xs text-gray-500">
                              Selecione uma ou várias fotos. Até 4 MB
                              por imagem.
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 flex justify-end">
                          <button
                            type="submit"
                            className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition hover:bg-blue-700"
                          >
                            <Camera className="h-4 w-4" />
                            Salvar fotos do ambiente
                          </button>
                        </div>
                      </div>
                    </form>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
                      <span className="rounded-full bg-gray-100 px-2 py-1 text-xs font-semibold text-gray-600">
                        Ordem {ambiente.ordem}
                      </span>

                      <div className="flex flex-wrap justify-end gap-2">
                        <form
                          action={
                            excluirAmbienteLocal
                          }
                        >
                          <input
                            type="hidden"
                            name="ambienteId"
                            value={ambiente.id}
                          />

                          <button
                            type="submit"
                            disabled={
                              ambiente._count
                                .fotos > 0
                            }
                            title={
                              ambiente._count
                                .fotos > 0
                                ? "Exclua primeiro as fotos vinculadas a este ambiente."
                                : "Excluir ambiente"
                            }
                            className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:cursor-not-allowed disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-400"
                          >
                            <Trash2 className="h-4 w-4" />
                            Excluir ambiente
                          </button>
                        </form>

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
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}
