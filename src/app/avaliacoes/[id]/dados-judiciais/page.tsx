import Link from "next/link";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";

import { salvarDadosJudiciais } from "./actions";

type DadosJudiciaisPageProps = {
  params: Promise<{
    id: string;
  }>;

  searchParams: Promise<{
    salvo?: string;
  }>;
};

function Campo({
  label,
  name,
  defaultValue,
  required = false,
  placeholder,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="block text-sm font-semibold text-slate-700"
      >
        {label}

        {required ? (
          <span className="ml-1 text-red-500">
            *
          </span>
        ) : null}
      </label>

      <input
        id={name}
        name={name}
        type="text"
        defaultValue={defaultValue ?? ""}
        required={required}
        placeholder={placeholder}
        className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
      />
    </div>
  );
}

function AreaTexto({
  label,
  name,
  defaultValue,
  required = false,
  placeholder,
  rows = 5,
}: {
  label: string;
  name: string;
  defaultValue?: string | null;
  required?: boolean;
  placeholder?: string;
  rows?: number;
}) {
  return (
    <div>
      <label
        htmlFor={name}
        className="block text-sm font-semibold text-slate-700"
      >
        {label}

        {required ? (
          <span className="ml-1 text-red-500">
            *
          </span>
        ) : null}
      </label>

      <textarea
        id={name}
        name={name}
        defaultValue={defaultValue ?? ""}
        required={required}
        placeholder={placeholder}
        rows={rows}
        className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
      />
    </div>
  );
}

export default async function DadosJudiciaisPage({
  params,
  searchParams,
}: DadosJudiciaisPageProps) {
  const {
    id,
  } = await params;

  const {
    salvo,
  } = await searchParams;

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
            numeroProcesso: true,
            tribunal: true,
            comarca: true,
            vara: true,
            autorRequerente: true,
            reuRequerido: true,
            magistrado: true,
            objetoPericia: true,
            dataDiligencia: true,
            localDiligencia: true,
            descricaoDiligencia: true,
            documentosAnalisados: true,
            observacoesProcessuais: true,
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

  const salvar =
    salvarDadosJudiciais.bind(
      null,
      avaliacao.id,
    );

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto w-full max-w-5xl px-4 py-6 sm:px-6 lg:py-10">
        <Link
          href={`/avaliacoes/${avaliacao.id}`}
          className="inline-flex text-sm font-semibold text-slate-600 transition hover:text-slate-950"
        >
          ← Voltar para a avaliação
        </Link>

        {salvo === "1" ? (
          <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm font-semibold text-emerald-800">
            Dados judiciais salvos com sucesso.
          </div>
        ) : null}

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="border-b border-slate-200 pb-6">
            <span className="inline-flex rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
              Judicial
            </span>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              Dados Judiciais
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              {avaliacao.codigo} — {avaliacao.titulo}
            </p>

            <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-500">
              Preencha os dados básicos do processo. Estas informações serão utilizadas na estrutura do PTAM judicial.
            </p>
          </div>

          <form
            action={salvar}
            className="mt-8 space-y-8"
          >
            <section>
              <h2 className="text-lg font-bold text-slate-950">
                Identificação processual
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Dados do processo, do juízo e das partes.
              </p>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <Campo
                    label="Número do processo"
                    name="numeroProcesso"
                    defaultValue={
                      avaliacao.dadosJudiciais
                        ?.numeroProcesso
                    }
                    required
                    placeholder="Ex.: 0000000-00.0000.0.00.0000"
                  />
                </div>

                <Campo
                  label="Tribunal"
                  name="tribunal"
                  defaultValue={
                    avaliacao.dadosJudiciais
                      ?.tribunal
                  }
                  required
                  placeholder="Ex.: Tribunal de Justiça do Estado do Paraná"
                />

                <Campo
                  label="Comarca"
                  name="comarca"
                  defaultValue={
                    avaliacao.dadosJudiciais
                      ?.comarca
                  }
                  required
                  placeholder="Ex.: Maringá"
                />

                <Campo
                  label="Vara"
                  name="vara"
                  defaultValue={
                    avaliacao.dadosJudiciais
                      ?.vara
                  }
                  required
                  placeholder="Ex.: 2ª Vara Cível"
                />

                <Campo
                  label="Magistrado"
                  name="magistrado"
                  defaultValue={
                    avaliacao.dadosJudiciais
                      ?.magistrado
                  }
                  placeholder="Opcional nesta etapa"
                />

                <Campo
                  label="Autor / Requerente"
                  name="autorRequerente"
                  defaultValue={
                    avaliacao.dadosJudiciais
                      ?.autorRequerente
                  }
                  required
                />

                <Campo
                  label="Réu / Requerido"
                  name="reuRequerido"
                  defaultValue={
                    avaliacao.dadosJudiciais
                      ?.reuRequerido
                  }
                  required
                />
              </div>
            </section>

            <section className="border-t border-slate-200 pt-8">
              <h2 className="text-lg font-bold text-slate-950">
                Perícia e diligência
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Registre o objeto determinado para a perícia e os elementos da diligência técnica.
              </p>

              <div className="mt-5 space-y-5">
                <AreaTexto
                  label="Objeto da perícia"
                  name="objetoPericia"
                  defaultValue={
                    avaliacao.dadosJudiciais
                      ?.objetoPericia
                  }
                  required
                  placeholder="Descreva de forma objetiva o que deve ser apurado na perícia."
                  rows={5}
                />

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="dataDiligencia"
                      className="block text-sm font-semibold text-slate-700"
                    >
                      Data da diligência
                    </label>

                    <input
                      id="dataDiligencia"
                      name="dataDiligencia"
                      type="date"
                      defaultValue={
                        avaliacao.dadosJudiciais
                          ?.dataDiligencia
                          ? avaliacao.dadosJudiciais.dataDiligencia
                              .toISOString()
                              .slice(0, 10)
                          : ""
                      }
                      className="mt-2 min-h-11 w-full rounded-xl border border-slate-300 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-slate-950 focus:ring-2 focus:ring-slate-950/10"
                    />
                  </div>

                  <Campo
                    label="Local da diligência"
                    name="localDiligencia"
                    defaultValue={
                      avaliacao.dadosJudiciais
                        ?.localDiligencia
                    }
                    placeholder="Ex.: endereço do imóvel ou local determinado pelo juízo"
                  />
                </div>

                <AreaTexto
                  label="Descrição da diligência"
                  name="descricaoDiligencia"
                  defaultValue={
                    avaliacao.dadosJudiciais
                      ?.descricaoDiligencia
                  }
                  placeholder="Registre presença das partes, condições de acesso, ocorrências e procedimentos realizados."
                  rows={5}
                />

                <AreaTexto
                  label="Documentos analisados"
                  name="documentosAnalisados"
                  defaultValue={
                    avaliacao.dadosJudiciais
                      ?.documentosAnalisados
                  }
                  placeholder="Ex.: matrícula, carnê de IPTU, plantas, documentos juntados aos autos, certidões..."
                  rows={5}
                />

                <AreaTexto
                  label="Observações processuais"
                  name="observacoesProcessuais"
                  defaultValue={
                    avaliacao.dadosJudiciais
                      ?.observacoesProcessuais
                  }
                  placeholder="Registre informações processuais relevantes para a elaboração do PTAM judicial."
                  rows={4}
                />
              </div>
            </section>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-end">
              <Link
                href={`/avaliacoes/${avaliacao.id}`}
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
              >
                Cancelar
              </Link>

              <button
                type="submit"
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Salvar dados judiciais
              </button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );
}