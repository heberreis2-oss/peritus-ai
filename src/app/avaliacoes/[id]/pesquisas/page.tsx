import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
    import { prisma } from "@/lib/prisma";
    import {
      ArrowLeft,
      Building2,
      CalendarDays,
      ChevronRight,
      MapPin,
      Pencil,
      Plus,
      Search,
    } from "lucide-react";
    import Link from "next/link";
    import { notFound } from "next/navigation";

    import BotaoExcluirPesquisa from "./components/BotaoExcluirPesquisa";


    type PesquisasPageProps = {
      params: Promise<{
        id: string;
      }>;
    };

    const statusConfig: Record<
      string,
      {
        label: string;
        className: string;
      }
    > = {
      RASCUNHO: {
        label: "Rascunho",
        className:
          "border-slate-200 bg-slate-100 text-slate-700",
      },

      EM_ANDAMENTO: {
        label: "Em andamento",
        className:
          "border-blue-200 bg-blue-50 text-blue-700",
      },

      CONCLUIDA: {
        label: "Concluída",
        className:
          "border-emerald-200 bg-emerald-50 text-emerald-700",
      },

      CANCELADA: {
        label: "Cancelada",
        className:
          "border-red-200 bg-red-50 text-red-700",
      },
    };

    const tipologiaLabels: Record<
      string,
      string
    > = {
      APARTAMENTO: "Apartamento",
      CASA: "Casa",
      TERRENO: "Terreno",
      SALA_COMERCIAL:
        "Sala comercial",
      LOJA: "Loja",
      GALPAO: "Galpão",
      PREDIO: "Prédio",
      RURAL: "Rural",
      OUTRO: "Outro",
    };

    function formatarData(
      data: Date | null,
    ) {
      if (!data) {
        return "Data não informada";
      }

      return new Intl.DateTimeFormat(
        "pt-BR",
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          timeZone: "UTC",
        },
      ).format(data);
    }

    export default async function PesquisasPage({
      params,
    }: PesquisasPageProps) {
  await exigirSessaoPagina();

      const { id } = await params;

      const avaliacao =
        await prisma.avaliacao.findUnique({
          where: {
            id,
          },

          select: {
            id: true,
            codigo: true,
            titulo: true,

            pesquisas: {
              where: {
                status: {
                  not: "CANCELADA",
                },
              },

              orderBy: {
                criadoEm: "desc",
              },

              select: {
                id: true,
                codigo: true,
                titulo: true,
                cidade: true,
                estado: true,
                bairroRegiao: true,
                tipologia: true,
                dataPesquisa: true,
                status: true,
                criadoEm: true,

                _count: {
                  select: {
                    amostras: true,
                  },
                },
              },
            },
          },
        });

      if (!avaliacao) {
        notFound();
      }

      const avaliacaoUrl =
        `/avaliacoes/${avaliacao.id}`;

      const pesquisasUrl =
        `${avaliacaoUrl}/pesquisas`;

      return (
        <AppLayout
          title="Pesquisas de Mercado"
          subtitle={`${avaliacao.codigo} — ${avaliacao.titulo}`}
          activeItem="Avaliações"
        >
          <div className="space-y-6">
            <header>
              <Link
                href={avaliacaoUrl}
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-blue-700"
              >
                <ArrowLeft className="h-4 w-4" />
                Voltar para a avaliação
              </Link>

              <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-2xl font-bold tracking-tight text-slate-900">
                    Pesquisas de mercado
                  </h2>

                  <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
                    Organize os elementos
                    comparativos utilizados na
                    fundamentação da avaliação
                    imobiliária.
                  </p>
                </div>

                <Link
                  href={`${pesquisasUrl}/nova`}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800"
                >
                  <Plus className="h-5 w-5" />
                  Nova pesquisa
                </Link>
              </div>
            </header>

            {avaliacao.pesquisas.length ===
            0 ? (
              <section className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-blue-50 text-blue-700">
                  <Search className="h-7 w-7" />
                </div>

                <h3 className="mt-5 text-lg font-semibold text-slate-900">
                  Nenhuma pesquisa cadastrada
                </h3>

                <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                  Crie a primeira pesquisa para
                  cadastrar e analisar os elementos
                  comparativos de mercado.
                </p>

                <Link
                  href={`${pesquisasUrl}/nova`}
                  className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800"
                >
                  <Plus className="h-5 w-5" />
                  Criar primeira pesquisa
                </Link>
              </section>
            ) : (
              <section className="grid gap-4 lg:grid-cols-2">
                {avaliacao.pesquisas.map(
                  (pesquisa) => {
                    const status =
                      statusConfig[
                        pesquisa.status
                      ] ?? {
                        label:
                          pesquisa.status,

                        className:
                          "border-slate-200 bg-slate-100 text-slate-700",
                      };

                    const localizacao = [
                      pesquisa.bairroRegiao,
                      pesquisa.cidade,
                      pesquisa.estado,
                    ]
                      .filter(Boolean)
                      .join(" • ");

                    const pesquisaUrl =
                      `${pesquisasUrl}/${pesquisa.id}`;

                    return (
                      <article
                        key={pesquisa.id}
                        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-400 hover:shadow-md"
                      >
                        <div className="flex flex-col gap-5">
                          <div className="flex items-start justify-between gap-4">
                            <Link
                              href={pesquisaUrl}
                              className="group flex min-w-0 flex-1 gap-4"
                            >
                              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                                <Search className="h-5 w-5" />
                              </div>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                                    {
                                      pesquisa.codigo
                                    }
                                  </span>

                                  <span
                                    className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${status.className}`}
                                  >
                                    {
                                      status.label
                                    }
                                  </span>
                                </div>

                                <h3 className="mt-2 text-lg font-semibold text-slate-900 transition group-hover:text-blue-700">
                                  {
                                    pesquisa.titulo
                                  }
                                </h3>
                              </div>

                              <ChevronRight className="mt-1 h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-700" />
                            </Link>
                          </div>

                          <Link
                            href={pesquisaUrl}
                            className="block"
                          >
                            <div className="space-y-2 text-sm text-slate-500">
                              <div className="flex items-center gap-2">
                                <Building2 className="h-4 w-4 shrink-0" />

                                <span>
                                  {pesquisa.tipologia
                                    ? tipologiaLabels[
                                        pesquisa
                                          .tipologia
                                      ] ??
                                      pesquisa.tipologia
                                    : "Tipologia não informada"}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <MapPin className="h-4 w-4 shrink-0" />

                                <span>
                                  {localizacao ||
                                    "Localização não informada"}
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <CalendarDays className="h-4 w-4 shrink-0" />

                                <span>
                                  {formatarData(
                                    pesquisa.dataPesquisa,
                                  )}
                                </span>
                              </div>
                            </div>

                            <div className="mt-4 inline-flex rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">
                              {
                                pesquisa._count
                                  .amostras
                              }{" "}
                              {pesquisa._count
                                .amostras === 1
                                ? "amostra"
                                : "amostras"}
                            </div>
                          </Link>

                          <div className="flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-start sm:justify-end">
                            <Link
                              href={`${pesquisaUrl}/editar`}
                              className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                            >
                              <Pencil className="h-4 w-4" />
                              Editar
                            </Link>

                            <BotaoExcluirPesquisa
                              avaliacaoId={
                                avaliacao.id
                              }
                              pesquisaId={
                                pesquisa.id
                              }
                              titulo={
                                pesquisa.titulo
                              }
                            />
                          </div>
                        </div>
                      </article>
                    );
                  },
                )}
              </section>
            )}
          </div>
        </AppLayout>
      );
    }