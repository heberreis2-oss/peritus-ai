import Image from "next/image";
import Link from "next/link";
import {
  notFound,
  redirect,
} from "next/navigation";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

type FotosVistoriaPageProps = {
  params: Promise<{
    id: string;
    vistoriaId: string;
  }>;
};

const TAMANHO_MAXIMO_ARQUIVO =
  5 * 1024 * 1024;

const TIPOS_PERMITIDOS = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

function obterTexto(
  formData: FormData,
  campo: string,
) {
  const valor = formData.get(campo);

  return typeof valor === "string"
    ? valor.trim()
    : "";
}

function arquivoEhImagemPermitida(
  arquivo: File,
) {
  return TIPOS_PERMITIDOS.includes(
    arquivo.type as
      (typeof TIPOS_PERMITIDOS)[number],
  );
}

async function converterArquivoParaDataUrl(
  arquivo: File,
) {
  const buffer = Buffer.from(
    await arquivo.arrayBuffer(),
  );

  return `data:${arquivo.type};base64,${buffer.toString(
    "base64",
  )}`;
}

export default async function FotosVistoriaPage({
  params,
}: FotosVistoriaPageProps) {
  const {
    id: avaliacaoId,
    vistoriaId,
  } = await params;

  const vistoria =
    await prisma.vistoria.findFirst({
      where: {
        id: vistoriaId,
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
        imovel: {
          select: {
            titulo: true,
          },
        },
        ambientes: {
          orderBy: [
            {
              ordem: "asc",
            },
            {
              nome: "asc",
            },
          ],
          select: {
            id: true,
            nome: true,
          },
        },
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
            ambiente: true,
            ordem: true,
            tipoMime: true,
            tamanho: true,
            ambienteVistoria: {
              select: {
                nome: true,
              },
            },
          },
        },
      },
    });

  if (
    !vistoria ||
    !vistoria.avaliacao
  ) {
    notFound();
  }

  async function adicionarFoto(
    formData: FormData,
  ) {
    "use server";

    const arquivo =
      formData.get("arquivo");

    if (
      !(arquivo instanceof File) ||
      arquivo.size === 0
    ) {
      throw new Error(
        "Selecione uma fotografia.",
      );
    }

    if (
      !arquivoEhImagemPermitida(
        arquivo,
      )
    ) {
      throw new Error(
        "Envie uma imagem JPG, PNG ou WEBP.",
      );
    }

    if (
      arquivo.size >
      TAMANHO_MAXIMO_ARQUIVO
    ) {
      throw new Error(
        "A fotografia deve possuir no máximo 5 MB.",
      );
    }

    const vistoriaAtual =
      await prisma.vistoria.findFirst({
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
      throw new Error(
        "Vistoria não encontrada.",
      );
    }

    const ambienteId =
      obterTexto(
        formData,
        "ambienteId",
      );

    if (ambienteId) {
      const ambiente =
        await prisma.ambienteVistoria.findFirst({
          where: {
            id: ambienteId,
            vistoriaId,
          },
          select: {
            id: true,
          },
        });

      if (!ambiente) {
        throw new Error(
          "O ambiente selecionado não pertence a esta vistoria.",
        );
      }
    }

    const dataUrl =
      await converterArquivoParaDataUrl(
        arquivo,
      );

    await prisma.fotoVistoria.create({
      data: {
        vistoriaId,
        ambienteId:
          ambienteId || null,
        nomeArquivo:
          arquivo.name ||
          `foto-${Date.now()}`,
        arquivo: dataUrl,
        legenda:
          obterTexto(
            formData,
            "legenda",
          ) || null,
        ambiente:
          obterTexto(
            formData,
            "ambienteLivre",
          ) || null,
        ordem:
          vistoriaAtual._count
            .fotos,
        tipoMime:
          arquivo.type || null,
        tamanho:
          arquivo.size,
      },
    });

    revalidatePath(
      `/avaliacoes/${avaliacaoId}`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/fotos`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/laudo`,
    );

    redirect(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/fotos`,
    );
  }

  async function excluirFoto(
    formData: FormData,
  ) {
    "use server";

    const fotoId =
      obterTexto(
        formData,
        "fotoId",
      );

    if (!fotoId) {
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

    await prisma.fotoVistoria.delete({
      where: {
        id: foto.id,
      },
    });

    revalidatePath(
      `/avaliacoes/${avaliacaoId}`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/fotos`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/laudo`,
    );

    redirect(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/fotos`,
    );
  }

  const rotaVistoria =
    `/avaliacoes/${avaliacaoId}` +
    `/vistorias/${vistoriaId}`;

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
        <Link
          href={rotaVistoria}
          className="inline-flex text-sm font-semibold text-slate-600 transition hover:text-slate-950"
        >
          ← Voltar para a vistoria
        </Link>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="border-b border-slate-200 pb-6">
            <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              {vistoria.codigo}
            </span>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Fotos da vistoria
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              {vistoria.avaliacao.codigo}
              {" — "}
              {vistoria.avaliacao.titulo}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Imóvel: {vistoria.imovel.titulo}
            </p>
          </div>

          <form
            action={adicionarFoto}
            className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-slate-50 p-5"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-950">
                Adicionar fotografia
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Envie imagens JPG, PNG ou WEBP com até 5 MB.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="arquivo"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Fotografia *
                </label>

                <input
                  id="arquivo"
                  name="arquivo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required
                  className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="ambienteId"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Ambiente cadastrado
                </label>

                <select
                  id="ambienteId"
                  name="ambienteId"
                  defaultValue=""
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">
                    Nenhum ambiente selecionado
                  </option>

                  {vistoria.ambientes.map(
                    (ambiente) => (
                      <option
                        key={ambiente.id}
                        value={ambiente.id}
                      >
                        {ambiente.nome}
                      </option>
                    ),
                  )}
                </select>

                {vistoria.ambientes.length ===
                0 ? (
                  <p className="mt-2 text-xs text-amber-700">
                    Nenhum ambiente foi cadastrado. Você ainda pode informar um ambiente livre.
                  </p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="ambienteLivre"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Ambiente livre
                </label>

                <input
                  id="ambienteLivre"
                  name="ambienteLivre"
                  type="text"
                  placeholder="Ex.: Fachada, rua, área comum..."
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="legenda"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Legenda
                </label>

                <input
                  id="legenda"
                  name="legenda"
                  type="text"
                  placeholder="Ex.: Fachada principal do imóvel"
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                Adicionar fotografia
              </button>
            </div>
          </form>

          <section className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-950">
                  Fotografias cadastradas
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Estas imagens serão utilizadas no registro fotográfico do laudo.
                </p>
              </div>

              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
                {vistoria.fotos.length} foto
                {vistoria.fotos.length ===
                1
                  ? ""
                  : "s"}
              </span>
            </div>

            {vistoria.fotos.length ===
            0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
                <p className="font-semibold text-slate-800">
                  Nenhuma fotografia cadastrada
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Adicione pelo menos uma imagem para concluir o registro fotográfico da vistoria.
                </p>
              </div>
            ) : (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {vistoria.fotos.map(
                  (foto) => {
                    const ambiente =
                      foto
                        .ambienteVistoria
                        ?.nome ??
                      foto.ambiente ??
                      "Sem ambiente";

                    return (
                      <article
                        key={foto.id}
                        className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                      >
                        <div className="relative aspect-[4/3] bg-slate-100">
                          <Image
                            src={foto.arquivo}
                            alt={
                              foto.legenda ??
                              foto.nomeArquivo
                            }
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>

                        <div className="space-y-3 p-4">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                              {ambiente}
                            </p>

                            <p className="mt-1 text-sm font-semibold text-slate-900">
                              {foto.legenda ||
                                foto.nomeArquivo}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                            <span>
                              {foto.tipoMime ??
                                "Imagem"}
                            </span>

                            <span>
                              {foto.tamanho
                                ? `${(
                                    foto.tamanho /
                                    1024
                                  ).toFixed(
                                    0,
                                  )} KB`
                                : ""}
                            </span>
                          </div>

                          <form
                            action={excluirFoto}
                          >
                            <input
                              type="hidden"
                              name="fotoId"
                              value={foto.id}
                            />

                            <button
                              type="submit"
                              className="inline-flex w-full items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                            >
                              Excluir fotografia
                            </button>
                          </form>
                        </div>
                      </article>
                    );
                  },
                )}
              </div>
            )}
          </section>

          <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
            <Link
              href={rotaVistoria}
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Voltar para a vistoria
            </Link>

            <Link
              href={`${rotaVistoria}/observacoes`}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Continuar para observações
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}