import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";

import { prisma } from "@/lib/prisma";

type PageProps = {
  params: Promise<{
    id: string;
  }>;
};

function formatarData(data: Date | null) {
  if (!data) {
    return "Não informada";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(data);
}

function formatarDataHora(data: Date | null) {
  if (!data) {
    return "Não informada";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(data);
}

function formatarStatus(status: string) {
  const statusFormatados: Record<string, string> = {
    AGENDADA: "Agendada",
    EM_ANDAMENTO: "Em andamento",
    REALIZADA: "Realizada",
    CANCELADA: "Cancelada",
  };

  return statusFormatados[status] ?? status;
}

function classeStatus(status: string) {
  const classes: Record<string, string> = {
    AGENDADA: "bg-blue-50 text-blue-700 ring-blue-600/20",
    EM_ANDAMENTO: "bg-amber-50 text-amber-700 ring-amber-600/20",
    REALIZADA: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
    CANCELADA: "bg-red-50 text-red-700 ring-red-600/20",
  };

  return (
    classes[status] ??
    "bg-slate-50 text-slate-700 ring-slate-600/20"
  );
}

function enderecoImovel(imovel: {
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
}) {
  const primeiraLinha = [
    imovel.logradouro,
    imovel.numero,
    imovel.complemento,
  ]
    .filter(Boolean)
    .join(", ");

  const segundaLinha = [imovel.bairro, imovel.cidade, imovel.estado]
    .filter(Boolean)
    .join(" - ");

  return [primeiraLinha, segundaLinha].filter(Boolean).join(" • ");
}

export default async function VistoriasPage({ params }: PageProps) {
  await exigirSessaoPagina();

  const { id } = await params;

  const avaliacao = await prisma.avaliacao.findUnique({
    where: {
      id,
    },
    include: {
      cliente: true,
      imovel: true,
      vistorias: {
        orderBy: [
          {
            dataAgendada: "desc",
          },
          {
            criadoEm: "desc",
          },
        ],
        include: {
          fotos: {
            select: {
              id: true,
            },
          },
        },
      },
    },
  });

  if (!avaliacao) {
    notFound();
  }

  const totalVistorias = avaliacao.vistorias.length;

  const ultimaVistoria =
    avaliacao.vistorias.find((vistoria) => vistoria.dataRealizada) ??
    avaliacao.vistorias[0] ??
    null;

  const vistoriasRealizadas = avaliacao.vistorias.filter(
    (vistoria) => vistoria.status === "REALIZADA",
  ).length;

  const vistoriasEmAndamento = avaliacao.vistorias.filter(
    (vistoria) => vistoria.status === "EM_ANDAMENTO",
  ).length;

  const totalFotos = avaliacao.vistorias.reduce(
    (total, vistoria) => total + vistoria.fotos.length,
    0,
  );

  return (
    <main className="min-h-screen bg-slate-50">
      <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href={`/avaliacoes/${avaliacao.id}`}
            className="inline-flex items-center text-sm font-medium text-slate-600 transition hover:text-slate-950"
          >
            ← Voltar para a avaliação
          </Link>
        </div>

        <section className="mb-8 flex flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                {avaliacao.codigo}
              </span>

              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                Vistorias
              </span>
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              {avaliacao.titulo}
            </h1>

            <p className="mt-2 text-sm text-slate-600">
              {avaliacao.imovel?.titulo ?? "Imóvel não informado"}
            </p>

            {avaliacao.imovel && (
              <p className="mt-1 text-sm text-slate-500">
                {enderecoImovel(avaliacao.imovel) ||
                  "Endereço não informado"}
              </p>
            )}

            {avaliacao.cliente && (
              <p className="mt-2 text-sm text-slate-500">
                Cliente:{" "}
                <span className="font-medium text-slate-700">
                  {avaliacao.cliente.nome}
                </span>
              </p>
            )}
          </div>

          <Link
            href={`/avaliacoes/${avaliacao.id}/vistorias/nova`}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
          >
            + Nova vistoria
          </Link>
        </section>

        <section className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Total de vistorias
            </p>

            <p className="mt-3 text-3xl font-bold text-slate-950">
              {totalVistorias}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              {vistoriasRealizadas} realizada
              {vistoriasRealizadas === 1 ? "" : "s"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Em andamento
            </p>

            <p className="mt-3 text-3xl font-bold text-slate-950">
              {vistoriasEmAndamento}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Vistorias ainda não concluídas
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Última vistoria
            </p>

            <p className="mt-3 text-lg font-bold text-slate-950">
              {ultimaVistoria
                ? formatarData(
                    ultimaVistoria.dataRealizada ??
                      ultimaVistoria.dataAgendada,
                  )
                : "Nenhuma"}
            </p>

            <p className="mt-2 truncate text-sm text-slate-500">
              {ultimaVistoria?.titulo ?? "Nenhuma vistoria cadastrada"}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">
              Fotos registradas
            </p>

            <p className="mt-3 text-3xl font-bold text-slate-950">
              {totalFotos}
            </p>

            <p className="mt-2 text-sm text-slate-500">
              Somando todas as vistorias
            </p>
          </div>
        </section>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-950">
                Vistorias cadastradas
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                Histórico de vistorias relacionadas a esta avaliação.
              </p>
            </div>

            <span className="text-sm font-medium text-slate-500">
              {totalVistorias} registro
              {totalVistorias === 1 ? "" : "s"}
            </span>
          </div>

          {avaliacao.vistorias.length === 0 ? (
            <div className="flex min-h-72 flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-2xl">
                ⌂
              </div>

              <h3 className="mt-5 text-lg font-bold text-slate-950">
                Nenhuma vistoria cadastrada
              </h3>

              <p className="mt-2 max-w-md text-sm leading-6 text-slate-500">
                Cadastre a primeira vistoria para registrar informações
                técnicas, observações e fotos do imóvel.
              </p>

              <Link
                href={`/avaliacoes/${avaliacao.id}/vistorias/nova`}
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-slate-950 px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Criar primeira vistoria
              </Link>
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto md:block">
                <table className="min-w-full divide-y divide-slate-200">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Vistoria
                      </th>

                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Data
                      </th>

                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Responsável
                      </th>

                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Fotos
                      </th>

                      <th className="px-5 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Situação
                      </th>

                      <th className="px-5 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-500">
                        Ações
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100 bg-white">
                    {avaliacao.vistorias.map((vistoria) => (
                      <tr
                        key={vistoria.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4">
                          <p className="font-semibold text-slate-950">
                            {vistoria.titulo}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {vistoria.codigo}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-700">
                          <p>
                            {vistoria.dataRealizada
                              ? formatarDataHora(vistoria.dataRealizada)
                              : formatarDataHora(vistoria.dataAgendada)}
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {vistoria.dataRealizada
                              ? "Realizada"
                              : "Agendada"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-700">
                          <p>
                            {vistoria.responsavelTecnico ??
                              "Não informado"}
                          </p>

                          {vistoria.registroProfissional && (
                            <p className="mt-1 text-xs text-slate-500">
                              {vistoria.registroProfissional}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-700">
                          {vistoria.fotos.length}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${classeStatus(
                              vistoria.status,
                            )}`}
                          >
                            {formatarStatus(vistoria.status)}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex justify-end gap-2">
                            <Link
                              href={`/avaliacoes/${avaliacao.id}/vistorias/${vistoria.id}`}
                              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
                            >
                              Visualizar
                            </Link>

                            <Link
                              href={`/avaliacoes/${avaliacao.id}/vistorias/${vistoria.id}/dados-gerais`}
                              className="rounded-lg bg-slate-950 px-3 py-2 text-sm font-semibold text-white transition hover:bg-slate-800"
                            >
                              Editar
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="divide-y divide-slate-200 md:hidden">
                {avaliacao.vistorias.map((vistoria) => (
                  <article key={vistoria.id} className="p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-bold text-slate-950">
                          {vistoria.titulo}
                        </h3>

                        <p className="mt-1 text-xs text-slate-500">
                          {vistoria.codigo}
                        </p>
                      </div>

                      <span
                        className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${classeStatus(
                          vistoria.status,
                        )}`}
                      >
                        {formatarStatus(vistoria.status)}
                      </span>
                    </div>

                    <dl className="mt-5 grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <dt className="text-slate-500">Data</dt>
                        <dd className="mt-1 font-medium text-slate-800">
                          {formatarData(
                            vistoria.dataRealizada ??
                              vistoria.dataAgendada,
                          )}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-slate-500">Fotos</dt>
                        <dd className="mt-1 font-medium text-slate-800">
                          {vistoria.fotos.length}
                        </dd>
                      </div>

                      <div className="col-span-2">
                        <dt className="text-slate-500">
                          Responsável técnico
                        </dt>
                        <dd className="mt-1 font-medium text-slate-800">
                          {vistoria.responsavelTecnico ??
                            "Não informado"}
                        </dd>
                      </div>
                    </dl>

                    <div className="mt-5 grid grid-cols-2 gap-3">
                      <Link
                        href={`/avaliacoes/${avaliacao.id}/vistorias/${vistoria.id}`}
                        className="inline-flex min-h-10 items-center justify-center rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-700"
                      >
                        Visualizar
                      </Link>

                      <Link
                        href={`/avaliacoes/${avaliacao.id}/vistorias/${vistoria.id}/dados-gerais`}
                        className="inline-flex min-h-10 items-center justify-center rounded-lg bg-slate-950 px-3 text-sm font-semibold text-white"
                      >
                        Editar
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      </div>
    </main>
  );
}