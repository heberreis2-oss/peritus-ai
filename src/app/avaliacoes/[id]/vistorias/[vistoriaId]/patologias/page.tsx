import Image from "next/image";
import Link from "next/link";
import {
  notFound,
  redirect,
} from "next/navigation";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

type PatologiasVistoriaPageProps = {
  params: Promise<{
    id: string;
    vistoriaId: string;
  }>;
};

function obterTexto(
  formData: FormData,
  campo: string,
) {
  const valor = formData.get(campo);

  return typeof valor === "string"
    ? valor.trim()
    : "";
}

export default async function PatologiasVistoriaPage({
  params,
}: PatologiasVistoriaPageProps) {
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
            arquivo: true,
            legenda: true,
            nomeArquivo: true,
            ambiente: true,
            ambienteVistoria: {
              select: {
                nome: true,
              },
            },
          },
        },

        patologias: {
          orderBy: {
            criadoEm: "desc",
          },
          select: {
            id: true,
            localizacao: true,
            tipo: true,
            descricao: true,
            gravidade: true,
            recomendacao: true,

            ambiente: {
              select: {
                nome: true,
              },
            },

            foto: {
              select: {
                id: true,
                arquivo: true,
                legenda: true,
                nomeArquivo: true,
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

  async function criarPatologia(
    formData: FormData,
  ) {
    "use server";

    const tipo =
      obterTexto(
        formData,
        "tipo",
      );

    const descricao =
      obterTexto(
        formData,
        "descricao",
      );

    if (!tipo) {
      throw new Error(
        "Informe o tipo da patologia.",
      );
    }

    if (!descricao) {
      throw new Error(
        "Informe a descrição da patologia.",
      );
    }

    const ambienteId =
      obterTexto(
        formData,
        "ambienteId",
      );

    const fotoId =
      obterTexto(
        formData,
        "fotoId",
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

    if (fotoId) {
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
          "A fotografia selecionada não pertence a esta vistoria.",
        );
      }
    }

    const vistoriaAtual =
      await prisma.vistoria.findFirst({
        where: {
          id: vistoriaId,
          avaliacaoId,
        },
        select: {
          id: true,
        },
      });

    if (!vistoriaAtual) {
      throw new Error(
        "Vistoria não encontrada.",
      );
    }

    await prisma.patologiaVistoria.create({
      data: {
        vistoriaId,

        ambienteId:
          ambienteId || null,

        fotoId:
          fotoId || null,

        localizacao:
          obterTexto(
            formData,
            "localizacao",
          ) || null,

        tipo,

        descricao,

        gravidade:
          obterTexto(
            formData,
            "gravidade",
          ) || null,

        recomendacao:
          obterTexto(
            formData,
            "recomendacao",
          ) || null,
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
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/patologias`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/laudo`,
    );

    redirect(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/patologias`,
    );
  }

  async function excluirPatologia(
    formData: FormData,
  ) {
    "use server";

    const patologiaId =
      obterTexto(
        formData,
        "patologiaId",
      );

    if (!patologiaId) {
      throw new Error(
        "Patologia não informada.",
      );
    }

    const patologia =
      await prisma.patologiaVistoria.findFirst({
        where: {
          id: patologiaId,
          vistoriaId,
        },
        select: {
          id: true,
        },
      });

    if (!patologia) {
      throw new Error(
        "Patologia não encontrada.",
      );
    }

    await prisma.patologiaVistoria.delete({
      where: {
        id: patologia.id,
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
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/patologias`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/laudo`,
    );

    redirect(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/patologias`,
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
              Patologias da vistoria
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
            action={criarPatologia}
            className="mt-8 space-y-6 rounded-2xl border border-slate-200 bg-slate-50 p-5"
          >
            <div>
              <h2 className="text-lg font-bold text-slate-950">
                Registrar patologia
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Cadastre fissuras, umidade, infiltrações, mofo e outras manifestações observadas.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="tipo"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Tipo *
                </label>

                <select
                  id="tipo"
                  name="tipo"
                  required
                  defaultValue=""
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                >
                  <option
                    value=""
                    disabled
                  >
                    Selecione
                  </option>

                  <option value="FISSURA">
                    Fissura
                  </option>

                  <option value="TRINCA">
                    Trinca
                  </option>

                  <option value="RACHADURA">
                    Rachadura
                  </option>

                  <option value="INFILTRACAO">
                    Infiltração
                  </option>

                  <option value="UMIDADE">
                    Umidade
                  </option>

                  <option value="MOFO">
                    Mofo
                  </option>

                  <option value="CORROSAO">
                    Corrosão
                  </option>

                  <option value="DESPRENDIMENTO">
                    Desprendimento de revestimento
                  </option>

                  <option value="RECALQUE">
                    Recalque
                  </option>

                  <option value="OUTRA">
                    Outra
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="gravidade"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Gravidade
                </label>

                <select
                  id="gravidade"
                  name="gravidade"
                  defaultValue=""
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">
                    Não classificada
                  </option>

                  <option value="BAIXA">
                    Baixa
                  </option>

                  <option value="MEDIA">
                    Média
                  </option>

                  <option value="ALTA">
                    Alta
                  </option>

                  <option value="CRITICA">
                    Crítica
                  </option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="ambienteId"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Ambiente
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
              </div>

              <div>
                <label
                  htmlFor="localizacao"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Localização específica
                </label>

                <input
                  id="localizacao"
                  name="localizacao"
                  type="text"
                  placeholder="Ex.: parede norte, teto junto à janela..."
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="fotoId"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Fotografia relacionada
                </label>

                <select
                  id="fotoId"
                  name="fotoId"
                  defaultValue=""
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">
                    Nenhuma fotografia selecionada
                  </option>

                  {vistoria.fotos.map(
                    (foto) => {
                      const ambiente =
                        foto.ambienteVistoria
                          ?.nome ??
                        foto.ambiente ??
                        "Sem ambiente";

                      const descricao =
                        foto.legenda ??
                        foto.nomeArquivo;

                      return (
                        <option
                          key={foto.id}
                          value={foto.id}
                        >
                          {ambiente}
                          {" — "}
                          {descricao}
                        </option>
                      );
                    },
                  )}
                </select>

                {vistoria.fotos.length ===
                0 ? (
                  <p className="mt-2 text-xs text-amber-700">
                    Nenhuma fotografia foi cadastrada nesta vistoria.
                  </p>
                ) : null}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="descricao"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Descrição *
                </label>

                <textarea
                  id="descricao"
                  name="descricao"
                  rows={5}
                  required
                  placeholder="Descreva a manifestação observada, sua extensão e características..."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="recomendacao"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Recomendação
                </label>

                <textarea
                  id="recomendacao"
                  name="recomendacao"
                  rows={4}
                  placeholder="Ex.: realizar inspeção especializada, corrigir impermeabilização, monitorar evolução..."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                Salvar patologia
              </button>
            </div>
          </form>

          <section className="mt-8">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-950">
                  Patologias cadastradas
                </h2>

                <p className="mt-1 text-sm text-slate-500">
                  Histórico das manifestações registradas nesta vistoria.
                </p>
              </div>

              <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-700">
                {vistoria.patologias.length} registro
                {vistoria.patologias.length ===
                1
                  ? ""
                  : "s"}
              </span>
            </div>

            {vistoria.patologias.length ===
            0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
                <p className="font-semibold text-slate-800">
                  Nenhuma patologia cadastrada
                </p>

                <p className="mt-2 text-sm text-slate-500">
                  Caso não tenham sido observadas manifestações, você pode seguir para as observações finais.
                </p>
              </div>
            ) : (
              <div className="mt-5 grid gap-5 lg:grid-cols-2">
                {vistoria.patologias.map(
                  (patologia) => (
                    <article
                      key={patologia.id}
                      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                    >
                      {patologia.foto ? (
                        <div className="relative aspect-[16/9] bg-slate-100">
                          <Image
                            src={
                              patologia.foto
                                .arquivo
                            }
                            alt={
                              patologia.foto
                                .legenda ??
                              patologia.foto
                                .nomeArquivo
                            }
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                      ) : null}

                      <div className="space-y-4 p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                              {patologia.ambiente
                                ?.nome ??
                                "Sem ambiente"}
                            </p>

                            <h3 className="mt-1 text-lg font-bold text-slate-950">
                              {patologia.tipo}
                            </h3>
                          </div>

                          {patologia.gravidade ? (
                            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                              {patologia.gravidade}
                            </span>
                          ) : null}
                        </div>

                        {patologia.localizacao ? (
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Localização
                            </p>

                            <p className="mt-1 text-sm text-slate-700">
                              {patologia.localizacao}
                            </p>
                          </div>
                        ) : null}

                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            Descrição
                          </p>

                          <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                            {patologia.descricao}
                          </p>
                        </div>

                        {patologia.recomendacao ? (
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                              Recomendação
                            </p>

                            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">
                              {patologia.recomendacao}
                            </p>
                          </div>
                        ) : null}

                        <form
                          action={excluirPatologia}
                          className="border-t border-slate-100 pt-4"
                        >
                          <input
                            type="hidden"
                            name="patologiaId"
                            value={patologia.id}
                          />

                          <button
                            type="submit"
                            className="inline-flex w-full items-center justify-center rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-100"
                          >
                            Excluir patologia
                          </button>
                        </form>
                      </div>
                    </article>
                  ),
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