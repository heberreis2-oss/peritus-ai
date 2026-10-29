import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import {
  notFound,
  redirect,
} from "next/navigation";

import {
  StatusVistoria,
} from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";

type PageProps = {
  params: Promise<{
    id: string;
    vistoriaId: string;
  }>;
};

function formatarDataHoraInput(
  data: Date | null,
) {
  if (!data) {
    return "";
  }

  const ano =
    data.getFullYear();

  const mes = String(
    data.getMonth() + 1,
  ).padStart(2, "0");

  const dia = String(
    data.getDate(),
  ).padStart(2, "0");

  const hora = String(
    data.getHours(),
  ).padStart(2, "0");

  const minuto = String(
    data.getMinutes(),
  ).padStart(2, "0");

  return `${ano}-${mes}-${dia}T${hora}:${minuto}`;
}

function obterTexto(
  formData: FormData,
  campo: string,
) {
  const valor =
    formData.get(campo);

  return typeof valor === "string"
    ? valor.trim()
    : "";
}

function converterDataOpcional(
  valor: string,
) {
  if (!valor) {
    return null;
  }

  const data =
    new Date(valor);

  if (
    Number.isNaN(
      data.getTime(),
    )
  ) {
    throw new Error(
      "A data informada é inválida.",
    );
  }

  return data;
}

function statusValido(
  valor: string,
): valor is StatusVistoria {
  return Object.values(
    StatusVistoria,
  ).includes(
    valor as StatusVistoria,
  );
}

export default async function DadosGeraisVistoriaPage({
  params,
}: PageProps) {
  await exigirSessaoPagina();

  const {
    id: avaliacaoId,
    vistoriaId,
  } = await params;

  const vistoria =
    await prisma.vistoria.findUnique({
      where: {
        id: vistoriaId,
      },

      select: {
        id: true,
        codigo: true,
        titulo: true,
        status: true,
        dataAgendada: true,
        dataRealizada: true,
        responsavelTecnico: true,
        registroProfissional: true,
        acompanhante: true,
        telefoneAcompanhante: true,
        condicoesAcesso: true,
        observacoes: true,
        avaliacaoId: true,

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
      },
    });

  if (!vistoria) {
    notFound();
  }

  if (
    vistoria.avaliacaoId !==
    avaliacaoId
  ) {
    throw new Error(
      `A vistoria ${vistoriaId} pertence à avaliação ${vistoria.avaliacaoId ?? "sem avaliação"}, mas a URL informou ${avaliacaoId}.`,
    );
  }

  async function atualizarDadosGerais(
    formData: FormData,
  ) {
    "use server";
  await exigirSessaoPagina();

    const titulo =
      obterTexto(
        formData,
        "titulo",
      );

    const statusInformado =
      obterTexto(
        formData,
        "status",
      );

    const dataAgendada =
      converterDataOpcional(
        obterTexto(
          formData,
          "dataAgendada",
        ),
      );

    const dataRealizada =
      converterDataOpcional(
        obterTexto(
          formData,
          "dataRealizada",
        ),
      );

    if (!titulo) {
      throw new Error(
        "Informe o título da vistoria.",
      );
    }

    if (
      !statusValido(
        statusInformado,
      )
    ) {
      throw new Error(
        "Selecione uma situação válida.",
      );
    }

    const statusFinal =
      dataRealizada
        ? StatusVistoria.REALIZADA
        : statusInformado;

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

    await prisma.vistoria.update({
      where: {
        id: vistoriaId,
      },

      data: {
        titulo,
        status:
          statusFinal,
        dataAgendada,
        dataRealizada,

        responsavelTecnico:
          obterTexto(
            formData,
            "responsavelTecnico",
          ) || null,

        registroProfissional:
          obterTexto(
            formData,
            "registroProfissional",
          ) || null,

        acompanhante:
          obterTexto(
            formData,
            "acompanhante",
          ) || null,

        telefoneAcompanhante:
          obterTexto(
            formData,
            "telefoneAcompanhante",
          ) || null,

        condicoesAcesso:
          obterTexto(
            formData,
            "condicoesAcesso",
          ) || null,

        observacoes:
          obterTexto(
            formData,
            "observacoes",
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
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/dados-gerais`,
    );

    revalidatePath("/");

    if (
      statusFinal ===
      StatusVistoria.REALIZADA
    ) {
      redirect(
        `/avaliacoes/${avaliacaoId}`,
      );
    }

    redirect(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}`,
    );
  }

  const rotaVistoria =
    `/avaliacoes/${avaliacaoId}` +
    `/vistorias/${vistoriaId}`;

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-10">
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
              Dados gerais da vistoria
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              {vistoria.avaliacao
                ? `${vistoria.avaliacao.codigo} — ${vistoria.avaliacao.titulo}`
                : "Avaliação vinculada"}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Imóvel:{" "}
              {vistoria.imovel?.titulo ??
                "Não informado"}
            </p>
          </div>

          <form
            action={atualizarDadosGerais}
            className="mt-8 space-y-8"
          >
            <section>
              <h2 className="text-lg font-bold text-slate-950">
                Identificação
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="titulo"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Título *
                  </label>

                  <input
                    id="titulo"
                    name="titulo"
                    type="text"
                    required
                    defaultValue={
                      vistoria.titulo
                    }
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dataAgendada"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Data agendada
                  </label>

                  <input
                    id="dataAgendada"
                    name="dataAgendada"
                    type="datetime-local"
                    defaultValue={
                      formatarDataHoraInput(
                        vistoria.dataAgendada,
                      )
                    }
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="dataRealizada"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Data realizada
                  </label>

                  <input
                    id="dataRealizada"
                    name="dataRealizada"
                    type="datetime-local"
                    defaultValue={
                      formatarDataHoraInput(
                        vistoria.dataRealizada,
                      )
                    }
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />

                  <p className="mt-2 text-xs text-slate-500">
                    Ao preencher esta data, a
                    vistoria será marcada
                    automaticamente como
                    realizada.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="status"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Situação
                  </label>

                  <select
                    id="status"
                    name="status"
                    defaultValue={
                      vistoria.status
                    }
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  >
                    <option
                      value={
                        StatusVistoria.AGENDADA
                      }
                    >
                      Agendada
                    </option>

                    <option
                      value={
                        StatusVistoria.EM_ANDAMENTO
                      }
                    >
                      Em andamento
                    </option>

                    <option
                      value={
                        StatusVistoria.REALIZADA
                      }
                    >
                      Realizada
                    </option>

                    <option
                      value={
                        StatusVistoria.CANCELADA
                      }
                    >
                      Cancelada
                    </option>
                  </select>
                </div>
              </div>
            </section>

            <section className="border-t border-slate-200 pt-8">
              <h2 className="text-lg font-bold text-slate-950">
                Responsável técnico
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="responsavelTecnico"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Nome
                  </label>

                  <input
                    id="responsavelTecnico"
                    name="responsavelTecnico"
                    type="text"
                    defaultValue={
                      vistoria.responsavelTecnico ??
                      ""
                    }
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="registroProfissional"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Registro profissional
                  </label>

                  <input
                    id="registroProfissional"
                    name="registroProfissional"
                    type="text"
                    defaultValue={
                      vistoria.registroProfissional ??
                      ""
                    }
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>
              </div>
            </section>

            <section className="border-t border-slate-200 pt-8">
              <h2 className="text-lg font-bold text-slate-950">
                Acompanhante
              </h2>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="acompanhante"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Nome
                  </label>

                  <input
                    id="acompanhante"
                    name="acompanhante"
                    type="text"
                    defaultValue={
                      vistoria.acompanhante ??
                      ""
                    }
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="telefoneAcompanhante"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Telefone
                  </label>

                  <input
                    id="telefoneAcompanhante"
                    name="telefoneAcompanhante"
                    type="tel"
                    defaultValue={
                      vistoria.telefoneAcompanhante ??
                      ""
                    }
                    className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>
              </div>
            </section>

            <section className="border-t border-slate-200 pt-8">
              <h2 className="text-lg font-bold text-slate-950">
                Informações adicionais
              </h2>

              <div className="mt-5 space-y-5">
                <div>
                  <label
                    htmlFor="condicoesAcesso"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Condições de acesso
                  </label>

                  <textarea
                    id="condicoesAcesso"
                    name="condicoesAcesso"
                    rows={4}
                    defaultValue={
                      vistoria.condicoesAcesso ??
                      ""
                    }
                    className="mt-2 w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>

                <div>
                  <label
                    htmlFor="observacoes"
                    className="block text-sm font-semibold text-slate-700"
                  >
                    Observações
                  </label>

                  <textarea
                    id="observacoes"
                    name="observacoes"
                    rows={5}
                    defaultValue={
                      vistoria.observacoes ??
                      ""
                    }
                    className="mt-2 w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                  />
                </div>
              </div>
            </section>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
              <Link
                href={rotaVistoria}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Cancelar
              </Link>

              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-6 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Salvar dados gerais
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}