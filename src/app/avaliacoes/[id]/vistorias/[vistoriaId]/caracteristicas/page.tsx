import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

import { prisma } from "@/lib/prisma";

type CaracteristicasVistoriaPageProps = {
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

export default async function CaracteristicasVistoriaPage({
  params,
}: CaracteristicasVistoriaPageProps) {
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
        estadoConservacao: true,
        infraestrutura: true,
        caracteristicasObservadas: true,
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
            tipo: true,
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

  async function salvarCaracteristicas(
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
        estadoConservacao:
          obterTexto(
            formData,
            "estadoConservacao",
          ) || null,

        infraestrutura:
          obterTexto(
            formData,
            "infraestrutura",
          ) || null,

        caracteristicasObservadas:
          obterTexto(
            formData,
            "caracteristicasObservadas",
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
      `/avaliacoes/${avaliacaoId}/vistorias/${vistoriaId}/caracteristicas`,
    );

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
              Características da vistoria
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
            action={salvarCaracteristicas}
            className="mt-8 space-y-8"
          >
            <section>
              <h2 className="text-lg font-bold text-slate-950">
                Estado de conservação
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Informe a condição geral observada no imóvel.
              </p>

              <div className="mt-5">
                <label
                  htmlFor="estadoConservacao"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Classificação
                </label>

                <select
                  id="estadoConservacao"
                  name="estadoConservacao"
                  defaultValue={
                    vistoria.estadoConservacao ??
                    ""
                  }
                  className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                >
                  <option value="">
                    Selecione
                  </option>

                  <option value="NOVO">
                    Novo
                  </option>

                  <option value="EXCELENTE">
                    Excelente
                  </option>

                  <option value="BOM">
                    Bom
                  </option>

                  <option value="REGULAR">
                    Regular
                  </option>

                  <option value="RUIM">
                    Ruim
                  </option>

                  <option value="PESSIMO">
                    Péssimo
                  </option>
                </select>
              </div>
            </section>

            <section className="border-t border-slate-200 pt-8">
              <h2 className="text-lg font-bold text-slate-950">
                Infraestrutura observada
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Registre os serviços, instalações e recursos disponíveis.
              </p>

              <div className="mt-5">
                <label
                  htmlFor="infraestrutura"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Descrição da infraestrutura
                </label>

                <textarea
                  id="infraestrutura"
                  name="infraestrutura"
                  rows={6}
                  defaultValue={
                    vistoria.infraestrutura ??
                    ""
                  }
                  placeholder="Ex.: rede de água, energia elétrica, esgoto, pavimentação, iluminação pública, elevadores, portaria, área de lazer..."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>
            </section>

            <section className="border-t border-slate-200 pt-8">
              <h2 className="text-lg font-bold text-slate-950">
                Características observadas
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Descreva os aspectos construtivos e técnicos verificados.
              </p>

              <div className="mt-5">
                <label
                  htmlFor="caracteristicasObservadas"
                  className="block text-sm font-semibold text-slate-700"
                >
                  Relato técnico
                </label>

                <textarea
                  id="caracteristicasObservadas"
                  name="caracteristicasObservadas"
                  rows={8}
                  defaultValue={
                    vistoria.caracteristicasObservadas ??
                    ""
                  }
                  placeholder="Ex.: padrão construtivo, estrutura, revestimentos, cobertura, esquadrias, ventilação, iluminação, acessibilidade e demais aspectos relevantes..."
                  className="mt-2 w-full resize-y rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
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
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-700 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-800"
              >
                Salvar características
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}