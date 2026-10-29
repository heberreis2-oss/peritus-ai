import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";

import {
  atualizarQuesitoJudicial,
  criarQuesitoJudicial,
  excluirQuesitoJudicial,
} from "./actions";

type QuesitosPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const origemLabels = {
  JUIZO: "Juízo",
  AUTOR: "Autor / Requerente",
  REU: "Réu / Requerido",
} as const;

function QuesitoForm({
  avaliacaoId,
  quesito,
}: {
  avaliacaoId: string;
  quesito?: {
    id: string;
    origem: "JUIZO" | "AUTOR" | "REU";
    ordem: number;
    texto: string;
    resposta: string | null;
    naoAplicavel: boolean;
  };
}) {
  const salvar = quesito
    ? atualizarQuesitoJudicial.bind(
        null,
        avaliacaoId,
        quesito.id,
      )
    : criarQuesitoJudicial.bind(
        null,
        avaliacaoId,
      );

  return (
    <form
      action={salvar}
      className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="grid gap-5 md:grid-cols-[220px_1fr]">
        <div>
          <label
            htmlFor={
              quesito
                ? `origem-${quesito.id}`
                : "origem-novo"
            }
            className="block text-sm font-semibold text-slate-700"
          >
            Origem
          </label>

          <select
            id={
              quesito
                ? `origem-${quesito.id}`
                : "origem-novo"
            }
            name="origem"
            defaultValue={
              quesito?.origem ?? "JUIZO"
            }
            className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
          >
            <option value="JUIZO">
              Juízo
            </option>

            <option value="AUTOR">
              Autor / Requerente
            </option>

            <option value="REU">
              Réu / Requerido
            </option>
          </select>
        </div>

        <div>
          <label
            htmlFor={
              quesito
                ? `texto-${quesito.id}`
                : "texto-novo"
            }
            className="block text-sm font-semibold text-slate-700"
          >
            Quesito
          </label>

          <textarea
            id={
              quesito
                ? `texto-${quesito.id}`
                : "texto-novo"
            }
            name="texto"
            defaultValue={
              quesito?.texto ?? ""
            }
            rows={4}
            required
            placeholder="Digite o quesito apresentado nos autos."
            className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
          />
        </div>
      </div>

      <div className="mt-5">
        <label
          htmlFor={
            quesito
              ? `resposta-${quesito.id}`
              : "resposta-novo"
          }
          className="block text-sm font-semibold text-slate-700"
        >
          Resposta do perito
        </label>

        <textarea
          id={
            quesito
              ? `resposta-${quesito.id}`
              : "resposta-novo"
          }
          name="resposta"
          defaultValue={
            quesito?.resposta ?? ""
          }
          rows={5}
          placeholder="Digite a resposta técnica e objetiva ao quesito."
          className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
        />
      </div>

      <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="inline-flex items-center gap-3 text-sm font-medium text-slate-700">
          <input
            type="checkbox"
            name="naoAplicavel"
            defaultChecked={
              quesito?.naoAplicavel ??
              false
            }
            className="h-4 w-4 rounded border-slate-300"
          />

          Marcar como não aplicável
        </label>

        <div className="flex flex-wrap items-center gap-3">
          {quesito ? (
            <span className="text-xs font-semibold text-slate-400">
              Quesito {quesito.ordem}
            </span>
          ) : null}

          <button
            type="submit"
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            {quesito
              ? "Salvar alterações"
              : "Adicionar quesito"}
          </button>
        </div>
      </div>
    </form>
  );
}

function GrupoQuesitos({
  titulo,
  origem,
  avaliacaoId,
  quesitos,
}: {
  titulo: string;
  origem: "JUIZO" | "AUTOR" | "REU";
  avaliacaoId: string;
  quesitos: Array<{
    id: string;
    origem: "JUIZO" | "AUTOR" | "REU";
    ordem: number;
    texto: string;
    resposta: string | null;
    naoAplicavel: boolean;
  }>;
}) {
  const itens =
    quesitos.filter(
      (quesito) =>
        quesito.origem === origem,
    );

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-950">
            {titulo}
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {itens.length} quesito
            {itens.length === 1
              ? ""
              : "s"}
          </p>
        </div>
      </div>

      {itens.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-6 text-sm text-slate-500">
          Nenhum quesito cadastrado nesta origem.
        </div>
      ) : (
        <div className="space-y-4">
          {itens.map(
            (quesito) => {
              const excluir =
                excluirQuesitoJudicial.bind(
                  null,
                  avaliacaoId,
                  quesito.id,
                );

              return (
                <div
                  key={quesito.id}
                  className="space-y-2"
                >
                  <QuesitoForm
                    avaliacaoId={
                      avaliacaoId
                    }
                    quesito={
                      quesito
                    }
                  />

                  <form
                    action={excluir}
                    className="flex justify-end"
                  >
                    <button
                      type="submit"
                      className="text-sm font-semibold text-red-600 transition hover:text-red-700"
                    >
                      Excluir quesito
                    </button>
                  </form>
                </div>
              );
            },
          )}
        </div>
      )}
    </section>
  );
}

export default async function QuesitosPage({
  params,
}: QuesitosPageProps) {
  await exigirSessaoPagina();

  const {
    id,
  } = await params;

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id,
      },

      select: {
        id: true,
        codigo: true,
        titulo: true,
        naturezaTrabalho: true,

        dadosJudiciais: {
          select: {
            id: true,

            quesitos: {
              orderBy: [
                {
                  origem: "asc",
                },
                {
                  ordem: "asc",
                },
              ],

              select: {
                id: true,
                origem: true,
                ordem: true,
                texto: true,
                resposta: true,
                naoAplicavel: true,
              },
            },
          },
        },
      },
    });

  if (!avaliacao) {
    notFound();
  }

  if (
    avaliacao.naturezaTrabalho !==
    "JUDICIAL"
  ) {
    notFound();
  }

  if (!avaliacao.dadosJudiciais) {
    return (
      <main className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          <Link
            href={`/avaliacoes/${avaliacao.id}`}
            className="text-sm font-semibold text-slate-600 transition hover:text-slate-950"
          >
            ← Voltar para a avaliação
          </Link>

          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h1 className="text-xl font-bold text-amber-950">
              Dados judiciais pendentes
            </h1>

            <p className="mt-2 text-sm leading-6 text-amber-800">
              Preencha primeiro os dados judiciais da avaliação antes de cadastrar os quesitos.
            </p>

            <Link
              href={`/avaliacoes/${avaliacao.id}/dados-judiciais`}
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-amber-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-amber-800"
            >
              Ir para Dados Judiciais
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const quesitos =
    avaliacao.dadosJudiciais
      .quesitos;

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Link
              href={`/avaliacoes/${avaliacao.id}`}
              className="text-sm font-semibold text-slate-600 transition hover:text-slate-950"
            >
              ← Voltar para a avaliação
            </Link>

            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.18em] text-violet-600">
              Avaliação Judicial
            </p>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">
              Quesitos e Respostas
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              {avaliacao.codigo} — {avaliacao.titulo}
            </p>
          </div>

          <span className="inline-flex w-fit rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
            Judicial
          </span>
        </div>

        <section className="mt-8">
          <div className="mb-4">
            <h2 className="text-lg font-bold text-slate-950">
              Adicionar novo quesito
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Selecione a origem, transcreva o quesito e registre a resposta técnica.
            </p>
          </div>

          <QuesitoForm
            avaliacaoId={
              avaliacao.id
            }
          />
        </section>

        <div className="mt-10 space-y-10">
          <GrupoQuesitos
            titulo={
              origemLabels.JUIZO
            }
            origem="JUIZO"
            avaliacaoId={
              avaliacao.id
            }
            quesitos={
              quesitos
            }
          />

          <GrupoQuesitos
            titulo={
              origemLabels.AUTOR
            }
            origem="AUTOR"
            avaliacaoId={
              avaliacao.id
            }
            quesitos={
              quesitos
            }
          />

          <GrupoQuesitos
            titulo={
              origemLabels.REU
            }
            origem="REU"
            avaliacaoId={
              avaliacao.id
            }
            quesitos={
              quesitos
            }
          />
        </div>
      </div>
    </main>
  );
}