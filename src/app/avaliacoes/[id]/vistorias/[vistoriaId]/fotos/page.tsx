import Image from "next/image";
import Link from "next/link";

import {
  notFound,
  redirect,
} from "next/navigation";

import {
  revalidatePath,
} from "next/cache";

import {
  obterUsuarioSessao,
} from "@/lib/auth";

import {
  prisma,
} from "@/lib/prisma";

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
  const valor =
    formData.get(campo);

  return typeof valor ===
    "string"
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
  const buffer =
    Buffer.from(
      await arquivo.arrayBuffer(),
    );

  return `data:${arquivo.type};base64,${buffer.toString(
    "base64",
  )}`;
}

async function exigirUsuarioAutenticado() {
  const usuario =
    await obterUsuarioSessao();

  if (!usuario) {
    throw new Error(
      "Usuário não autenticado.",
    );
  }

  return usuario;
}

function revalidarRotas({
  avaliacaoId,
  vistoriaId,
}: {
  avaliacaoId: string;
  vistoriaId: string;
}) {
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

            _count: {
              select: {
                fotos: true,
              },
            },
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

            ambienteId: true,

            /*
             * Campo antigo mantido
             * apenas para compatibilidade.
             */
            ambiente: true,

            ordem: true,
            tipoMime: true,
            tamanho: true,

            ambienteVistoria: {
              select: {
                id: true,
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

    await exigirUsuarioAutenticado();

    const arquivos = [
      ...formData.getAll(
        "fotoCamera",
      ),

      ...formData.getAll(
        "arquivos",
      ),
    ].filter(
      (
        valor,
      ): valor is File =>
        valor instanceof File &&
        valor.size > 0,
    );

    if (
      arquivos.length === 0
    ) {
      throw new Error(
        "Selecione ou tire pelo menos uma fotografia.",
      );
    }

    for (
      const arquivo of arquivos
    ) {
      if (
        !arquivoEhImagemPermitida(
          arquivo,
        )
      ) {
        throw new Error(
          "Envie somente imagens JPG, PNG ou WEBP.",
        );
      }

      if (
        arquivo.size >
        TAMANHO_MAXIMO_ARQUIVO
      ) {
        throw new Error(
          "Cada fotografia deve possuir no máximo 5 MB.",
        );
      }
    }

    const ambienteId =
      obterTexto(
        formData,
        "ambienteId",
      );

    const ambienteLivre =
      obterTexto(
        formData,
        "ambienteLivre",
      );

    /*
     * Evita a situação que encontramos:
     * um ambiente cadastrado e,
     * ao mesmo tempo, outro nome livre
     * competindo pela identificação
     * da mesma fotografia.
     */
    if (
      ambienteId &&
      ambienteLivre
    ) {
      throw new Error(
        "Escolha um ambiente cadastrado ou informe um ambiente livre. Não utilize os dois ao mesmo tempo.",
      );
    }

    if (
      !ambienteId &&
      !ambienteLivre
    ) {
      throw new Error(
        "Informe o ambiente da fotografia.",
      );
    }

    let ambienteSelecionado:
      | {
          id: string;
          nome: string;
        }
      | null = null;

    if (ambienteId) {
      ambienteSelecionado =
        await prisma
          .ambienteVistoria
          .findFirst({
            where: {
              id: ambienteId,
              vistoriaId,
            },

            select: {
              id: true,
              nome: true,
            },
          });

      if (
        !ambienteSelecionado
      ) {
        throw new Error(
          "O ambiente selecionado não pertence a esta vistoria.",
        );
      }
    }

    const vistoriaAtual =
      await prisma
        .vistoria
        .findFirst({
          where: {
            id: vistoriaId,
            avaliacaoId,
          },

          select: {
            id: true,

            fotos: {
              orderBy: {
                ordem: "desc",
              },

              take: 1,

              select: {
                ordem: true,
              },
            },
          },
        });

    if (!vistoriaAtual) {
      throw new Error(
        "Vistoria não encontrada.",
      );
    }

    const legendaBase =
      obterTexto(
        formData,
        "legenda",
      );

    const confirmarMesmoAmbiente =
      obterTexto(
        formData,
        "confirmarMesmoAmbiente",
      ) === "sim";

    if (
      arquivos.length > 1 &&
      !confirmarMesmoAmbiente
    ) {
      throw new Error(
        "Para enviar várias fotografias de uma vez, confirme que todas pertencem ao mesmo ambiente e receberão a mesma legenda.",
      );
    }
    /*
     * Não usamos mais quantidade de
     * fotos como ordem, porque exclusões
     * podem gerar ordens repetidas.
     */
    let proximaOrdem =
      (vistoriaAtual
        .fotos[0]
        ?.ordem ?? -1) + 1;

    for (
      const arquivo of arquivos
    ) {
      const dataUrl =
        await converterArquivoParaDataUrl(
          arquivo,
        );

      await prisma
        .fotoVistoria
        .create({
          data: {
            vistoriaId,

            /*
             * Ambiente relacional é
             * sempre preferido.
             */
            ambienteId:
              ambienteSelecionado
                ?.id ?? null,

            /*
             * Só grava texto livre
             * quando não existe
             * ambiente cadastrado.
             */
            ambiente:
              ambienteSelecionado
                ? null
                : ambienteLivre,

            nomeArquivo:
              arquivo.name ||
              `foto-${Date.now()}`,

            arquivo:
              dataUrl,

            legenda:
              legendaBase ||
              null,

            ordem:
              proximaOrdem,

            tipoMime:
              arquivo.type ||
              null,

            tamanho:
              arquivo.size,
          },
        });

      proximaOrdem += 1;
    }

    revalidarRotas({
      avaliacaoId,
      vistoriaId,
    });

    redirect(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/fotos`,
    );
  }

  async function atualizarFoto(
    formData: FormData,
  ) {
    "use server";

    await exigirUsuarioAutenticado();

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
      await prisma
        .fotoVistoria
        .findFirst({
          where: {
            id: fotoId,
            vistoriaId,

            vistoria: {
              avaliacaoId,
            },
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

    const ambienteId =
      obterTexto(
        formData,
        "ambienteId",
      );

    const ambienteLivre =
      obterTexto(
        formData,
        "ambienteLivre",
      );

    const legenda =
      obterTexto(
        formData,
        "legenda",
      );

    if (
      ambienteId &&
      ambienteLivre
    ) {
      throw new Error(
        "Escolha o ambiente cadastrado ou utilize o campo livre, não ambos.",
      );
    }

    if (
      !ambienteId &&
      !ambienteLivre
    ) {
      throw new Error(
        "A fotografia precisa possuir um ambiente identificado.",
      );
    }

    let ambienteSelecionado:
      | {
          id: string;
        }
      | null = null;

    if (ambienteId) {
      ambienteSelecionado =
        await prisma
          .ambienteVistoria
          .findFirst({
            where: {
              id:
                ambienteId,

              vistoriaId,
            },

            select: {
              id: true,
            },
          });

      if (
        !ambienteSelecionado
      ) {
        throw new Error(
          "O ambiente selecionado não pertence a esta vistoria.",
        );
      }
    }

    await prisma
      .fotoVistoria
      .update({
        where: {
          id:
            foto.id,
        },

        data: {
          ambienteId:
            ambienteSelecionado
              ?.id ?? null,

          ambiente:
            ambienteSelecionado
              ? null
              : ambienteLivre,

          legenda:
            legenda || null,
        },
      });

    revalidarRotas({
      avaliacaoId,
      vistoriaId,
    });

    redirect(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/fotos`,
    );
  }

  async function excluirFoto(
    formData: FormData,
  ) {
    "use server";

    await exigirUsuarioAutenticado();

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
      await prisma
        .fotoVistoria
        .findFirst({
          where: {
            id:
              fotoId,

            vistoriaId,

            vistoria: {
              avaliacaoId,
            },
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

    await prisma
      .fotoVistoria
      .delete({
        where: {
          id:
            foto.id,
        },
      });

    revalidarRotas({
      avaliacaoId,
      vistoriaId,
    });

    redirect(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/fotos`,
    );
  }

  const rotaVistoria =
    `/avaliacoes/${avaliacaoId}` +
    `/vistorias/${vistoriaId}`;

  const fotosSemAmbiente =
    vistoria.fotos.filter(
      (foto) =>
        !foto.ambienteVistoria &&
        !foto.ambiente?.trim(),
    );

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
              {
                vistoria
                  .avaliacao
                  .codigo
              }
              {" — "}
              {
                vistoria
                  .avaliacao
                  .titulo
              }
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Imóvel:{" "}
              {
                vistoria
                  .imovel
                  .titulo
              }
            </p>
          </div>

          {fotosSemAmbiente.length >
          0 ? (
            <div className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4">
              <p className="text-sm font-bold text-amber-950">
                Atenção ao vínculo das
                fotografias
              </p>

              <p className="mt-2 text-sm leading-6 text-amber-900">
                Existem{" "}
                {
                  fotosSemAmbiente.length
                }{" "}
                fotografia
                {fotosSemAmbiente.length ===
                1
                  ? ""
                  : "s"}{" "}
                sem ambiente
                identificado. Revise
                antes de emitir o
                laudo.
              </p>
            </div>
          ) : null}

          <section className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
            <h2 className="text-base font-bold text-slate-950">
              Resumo dos ambientes
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Confira a quantidade de
              fotos realmente
              vinculadas a cada
              ambiente.
            </p>

            {vistoria.ambientes.length ===
            0 ? (
              <p className="mt-4 text-sm text-amber-700">
                Nenhum ambiente foi
                cadastrado nesta
                vistoria.
              </p>
            ) : (
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {vistoria.ambientes.map(
                  (ambiente) => (
                    <div
                      key={
                        ambiente.id
                      }
                      className="rounded-lg border border-slate-200 bg-white p-4"
                    >
                      <p className="text-sm font-semibold text-slate-900">
                        {
                          ambiente.nome
                        }
                      </p>

                      <p
                        className={`mt-1 text-xs font-semibold ${
                          ambiente
                            ._count
                            .fotos ===
                          0
                            ? "text-amber-700"
                            : "text-emerald-700"
                        }`}
                      >
                        {
                          ambiente
                            ._count
                            .fotos
                        }{" "}
                        foto
                        {ambiente
                          ._count
                          .fotos ===
                        1
                          ? ""
                          : "s"}{" "}
                        vinculada
                        {ambiente
                          ._count
                          .fotos ===
                        1
                          ? ""
                          : "s"}
                      </p>
                    </div>
                  ),
                )}
              </div>
            )}
          </section>

          <form
            action={adicionarFoto}
            className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-slate-50 p-5"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-950">
                Adicionar
                fotografias
              </h2>

              <p className="mt-1 text-sm leading-6 text-slate-500">
                Antes de enviar,
                identifique
                corretamente o
                ambiente. As fotos
                serão apresentadas no
                laudo conforme esse
                vínculo.
              </p>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
              <p className="text-sm font-semibold text-blue-950">
                Regra de vínculo
              </p>

              <p className="mt-1 text-xs leading-5 text-blue-900">
                Prefira sempre um
                ambiente já cadastrado.
                Use “ambiente livre”
                somente para registros
                como fachada, rua,
                vista externa ou área
                comum que não tenham
                sido cadastrados como
                ambiente da unidade.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <div className="rounded-2xl border border-blue-200 bg-blue-50/60 p-5">
                  <div className="grid gap-5 md:grid-cols-2">
                    <div>
                      <label
                        htmlFor="fotoCamera"
                        className="block text-sm font-semibold text-slate-700"
                      >
                        Câmera
                      </label>

                      <input
                        id="fotoCamera"
                        name="fotoCamera"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        capture="environment"
                        className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                      />

                      <p className="mt-2 text-xs text-slate-500">
                        Tire uma foto
                        diretamente pelo
                        celular.
                      </p>
                    </div>

                    <div>
                      <label
                        htmlFor="arquivos"
                        className="block text-sm font-semibold text-slate-700"
                      >
                        Galeria /
                        arquivos
                      </label>

                      <input
                        id="arquivos"
                        name="arquivos"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        multiple
                        className="mt-2 block w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-blue-50 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-blue-700 hover:file:bg-blue-100"
                      />

                      <p className="mt-2 text-xs text-slate-500">
                        JPG, PNG ou
                        WEBP, até 5 MB
                        por fotografia.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="sm:col-span-2 rounded-xl border border-amber-300 bg-amber-50 p-4">
                <p className="text-sm font-bold text-amber-950">
                  Atenção ao envio de várias fotos
                </p>

                <p className="mt-1 text-xs leading-5 text-amber-900">
                  Todas as fotografias selecionadas neste envio receberão o mesmo ambiente e a mesma legenda. Se forem fotos de ambientes diferentes, envie cada grupo separadamente.
                </p>

                <label className="mt-3 flex items-start gap-3 text-sm text-amber-950">
                  <input
                    type="checkbox"
                    name="confirmarMesmoAmbiente"
                    value="sim"
                    className="mt-1 h-4 w-4 rounded border-amber-400"
                  />

                  <span>
                    Se eu selecionar mais de uma fotografia, confirmo que todas pertencem ao mesmo ambiente e podem receber a mesma legenda.
                  </span>
                </label>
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
                    Selecione se
                    aplicável
                  </option>

                  {vistoria.ambientes.map(
                    (ambiente) => (
                      <option
                        key={
                          ambiente.id
                        }
                        value={
                          ambiente.id
                        }
                      >
                        {
                          ambiente.nome
                        }
                      </option>
                    ),
                  )}
                </select>

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Para sala, cozinha,
                  quarto, banheiro e
                  outros ambientes
                  cadastrados, use esta
                  opção.
                </p>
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
                  placeholder="Ex.: Fachada principal"
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-2 text-xs leading-5 text-slate-500">
                  Use somente quando a
                  foto não corresponder
                  a um ambiente
                  cadastrado.
                </p>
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
                  placeholder="Ex.: Vista geral da cozinha"
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />

                <p className="mt-2 text-xs text-slate-500">
                  A legenda deve
                  descrever o que a
                  fotografia demonstra,
                  e não apenas repetir
                  o nome do ambiente.
                </p>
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
                  Fotografias
                  cadastradas
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Revise o ambiente e
                  a legenda de cada
                  imagem antes da
                  emissão do laudo.
                </p>
              </div>

              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
                {
                  vistoria
                    .fotos
                    .length
                }{" "}
                foto
                {vistoria
                  .fotos
                  .length ===
                1
                  ? ""
                  : "s"}
              </span>
            </div>

            {vistoria.fotos.length ===
            0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
                <p className="font-semibold text-slate-800">
                  Nenhuma fotografia
                  cadastrada
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Adicione pelo menos
                  uma imagem para
                  formar o registro
                  fotográfico da
                  vistoria.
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
                      foto
                        .ambiente ??
                      null;

                    const semAmbiente =
                      !ambiente?.trim();

                    return (
                      <article
                        key={
                          foto.id
                        }
                        className={`overflow-hidden rounded-2xl border bg-white shadow-sm ${
                          semAmbiente
                            ? "border-amber-300"
                            : "border-slate-200"
                        }`}
                      >
                        <div className="relative aspect-[4/3] bg-slate-100">
                          <Image
                            src={
                              foto.arquivo
                            }
                            alt={
                              foto.legenda ??
                              foto.nomeArquivo
                            }
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>

                        <div className="p-4">
                          {semAmbiente ? (
                            <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900">
                              Ambiente não
                              identificado.
                              Corrija antes
                              de emitir o
                              laudo.
                            </div>
                          ) : (
                            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                              {
                                ambiente
                              }
                            </p>
                          )}

                          <p className="mt-1 text-sm font-semibold text-slate-900">
                            {foto.legenda ||
                              foto.nomeArquivo}
                          </p>

                          <form
                            action={
                              atualizarFoto
                            }
                            className="mt-5 space-y-4 border-t border-slate-200 pt-4"
                          >
                            <input
                              type="hidden"
                              name="fotoId"
                              value={
                                foto.id
                              }
                            />

                            <div>
                              <label
                                htmlFor={`ambiente-${foto.id}`}
                                className="block text-xs font-semibold text-slate-600"
                              >
                                Ambiente
                                cadastrado
                              </label>

                              <select
                                id={`ambiente-${foto.id}`}
                                name="ambienteId"
                                defaultValue={
                                  foto.ambienteId ??
                                  ""
                                }
                                className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                              >
                                <option value="">
                                  Nenhum
                                </option>

                                {vistoria.ambientes.map(
                                  (
                                    item,
                                  ) => (
                                    <option
                                      key={
                                        item.id
                                      }
                                      value={
                                        item.id
                                      }
                                    >
                                      {
                                        item.nome
                                      }
                                    </option>
                                  ),
                                )}
                              </select>
                            </div>

                            <div>
                              <label
                                htmlFor={`ambiente-livre-${foto.id}`}
                                className="block text-xs font-semibold text-slate-600"
                              >
                                Ambiente
                                livre
                              </label>

                              <input
                                id={`ambiente-livre-${foto.id}`}
                                name="ambienteLivre"
                                type="text"
                                defaultValue={
                                  foto.ambiente ??
                                  ""
                                }
                                placeholder="Ex.: Fachada"
                                className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                              />
                            </div>

                            <div>
                              <label
                                htmlFor={`legenda-${foto.id}`}
                                className="block text-xs font-semibold text-slate-600"
                              >
                                Legenda
                              </label>

                              <input
                                id={`legenda-${foto.id}`}
                                name="legenda"
                                type="text"
                                defaultValue={
                                  foto.legenda ??
                                  ""
                                }
                                className="mt-1 min-h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                              />
                            </div>

                            <button
                              type="submit"
                              className="inline-flex w-full items-center justify-center rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-slate-800"
                            >
                              Salvar vínculo
                              da foto
                            </button>
                          </form>

                          <div className="mt-4 flex items-center justify-between gap-3 text-xs text-slate-500">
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
                            action={
                              excluirFoto
                            }
                            className="mt-4"
                          >
                            <input
                              type="hidden"
                              name="fotoId"
                              value={
                                foto.id
                              }
                            />

                            <button
                              type="submit"
                              className="inline-flex w-full items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                            >
                              Excluir
                              fotografia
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
              href={
                rotaVistoria
              }
              className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
            >
              Voltar para a
              vistoria
            </Link>

            <Link
              href={`${rotaVistoria}/observacoes`}
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
            >
              Continuar para
              observações
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}