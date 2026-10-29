import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import {
  notFound,
  redirect,
} from "next/navigation";
import { revalidatePath } from "next/cache";

import { StatusVistoria } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

type ObservacoesVistoriaPageProps = {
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

export default async function ObservacoesVistoriaPage({
  params,
}: ObservacoesVistoriaPageProps) {
  await exigirSessaoPagina();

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
        status: true,
        dataRealizada: true,
        anotacoesTecnicas: true,
        observacoes: true,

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

        _count: {
          select: {
            fotos: true,
            ambientes: true,
            patologias: true,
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

  async function salvarObservacoes(
    formData: FormData,
  ) {
    "use server";
  await exigirSessaoPagina();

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
        anotacoesTecnicas:
          obterTexto(
            formData,
            "anotacoesTecnicas",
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
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/observacoes`,
    );

    redirect(
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}`,
    );
  }

  async function finalizarVistoria(
    formData: FormData,
  ) {
    "use server";
  await exigirSessaoPagina();

    const vistoriaAtual =
      await prisma.vistoria.findFirst({
        where: {
          id: vistoriaId,
          avaliacaoId,
        },
        select: {
          id: true,
          dataRealizada: true,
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

    const dataRealizada =
      vistoriaAtual.dataRealizada ??
      new Date();

    await prisma.vistoria.update({
      where: {
        id: vistoriaId,
      },
      data: {
        anotacoesTecnicas:
          obterTexto(
            formData,
            "anotacoesTecnicas",
          ) || null,

        observacoes:
          obterTexto(
            formData,
            "observacoes",
          ) || null,

        dataRealizada,

        status:
          StatusVistoria.REALIZADA,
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
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/observacoes`,
    );

    revalidatePath(
      `/avaliacoes/${avaliacaoId}/laudo`,
    );

    revalidatePath("/laudos");
    revalidatePath("/");

    redirect(
      `/avaliacoes/${avaliacaoId}`,
    );
  }

  const rotaVistoria =
    `/avaliacoes/${avaliacaoId}` +
    `/vistorias/${vistoriaId}`;

  const vistoriaConcluida =
    vistoria.status ===
      StatusVistoria.REALIZADA ||
    vistoria.dataRealizada !== null;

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
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                {vistoria.codigo}
              </span>

              <span
                className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                  vistoriaConcluida
                    ? "bg-emerald-100 text-emerald-700"
                    : "bg-amber-100 text-amber-700"
                }`}
              >
                {vistoriaConcluida
                  ? "Realizada"
                  : "Em andamento"}
              </span>
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Observações da vistoria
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

          <section className="mt-8 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Ambientes
              </p>

              <p className="mt-2 text-2xl font-bold text-slate-950">
                {vistoria._count.ambientes}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Fotografias
              </p>

              <p className="mt-2 text-2xl font-bold text-slate-950">
                {vistoria._count.fotos}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Patologias
              </p>

              <p className="mt-2 text-2xl font-bold text-slate-950">
                {vistoria._count.patologias}
              </p>
            </div>
          </section>

          {vistoria._count.fotos === 0 ? (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <p className="font-semibold">
                Nenhuma fotografia cadastrada
              </p>

              <p className="mt-1">
                Você pode finalizar a vistoria, mas o laudo continuará indicando a fotografia como pendência.
              </p>

              <Link
                href={`${rotaVistoria}/fotos`}
                className="mt-3 inline-flex font-semibold underline underline-offset-4"
              >
                Cadastrar fotografias →
              </Link>
            </div>
          ) : null}

          <form
            action={salvarObservacoes}
            className="mt-8 space-y-8"
          >
            <section>
              <h2 className="text-lg font-bold text-slate-950">
                Anotações técnicas
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Registre informações técnicas relevantes que poderão auxiliar na avaliação e no laudo.
              </p>

              <div className="mt-5">
                <label
                  htmlFor="anotacoesTecnicas"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Relato técnico
                </label>

                <textarea
                  id="anotacoesTecnicas"
                  name="anotacoesTecnicas"
                  rows={8}
                  defaultValue={
                    vistoria.anotacoesTecnicas ??
                    ""
                  }
                  placeholder="Ex.: divergências de área, limitações da inspeção, documentos apresentados, aspectos construtivos relevantes, necessidade de diligências complementares..."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </section>

            <section className="border-t border-slate-200 pt-8">
              <h2 className="text-lg font-bold text-slate-950">
                Observações finais
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Informe condições gerais, limitações e observações complementares da vistoria.
              </p>

              <div className="mt-5">
                <label
                  htmlFor="observacoes"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Observações
                </label>

                <textarea
                  id="observacoes"
                  name="observacoes"
                  rows={7}
                  defaultValue={
                    vistoria.observacoes ??
                    ""
                  }
                  placeholder="Ex.: imóvel ocupado, acesso parcial a determinados ambientes, informações prestadas pelo acompanhante, documentos pendentes..."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </section>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
              <Link
                href={rotaVistoria}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Voltar para a vistoria
              </Link>

              <div className="flex flex-col gap-3 sm:flex-row">
                <button
                  type="submit"
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 px-6 py-3 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                >
                  Salvar observações
                </button>

                <button
                  type="submit"
                  formAction={finalizarVistoria}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-emerald-800"
                >
                  {vistoriaConcluida
                    ? "Salvar e voltar à avaliação"
                    : "Finalizar vistoria"}
                </button>
              </div>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}