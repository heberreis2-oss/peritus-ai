import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Camera,
  DoorOpen,
  FileWarning,
  NotebookPen,
} from "lucide-react";

import { VistoriaCard } from "@/components/vistorias/VistoriaCard";
import { prisma } from "@/lib/prisma";

type StatusConfig = {
  label: string;
  className: string;
};

const statusConfig: Record<string, StatusConfig> = {
  AGENDADA: {
    label: "Agendada",
    className: "border-blue-200 bg-blue-50 text-blue-700",
  },
  EM_ANDAMENTO: {
    label: "Em andamento",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  CONCLUIDA: {
    label: "Concluída",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  CANCELADA: {
    label: "Cancelada",
    className: "border-red-200 bg-red-50 text-red-700",
  },
};

function obterStatus(status: string): StatusConfig {
  return (
    statusConfig[status] ?? {
      label: status
        .toLowerCase()
        .replaceAll("_", " ")
        .replace(/^\w/, (letra) => letra.toUpperCase()),
      className: "border-slate-200 bg-slate-50 text-slate-700",
    }
  );
}

function formatarData(data: Date | null) {
  if (!data) {
    return "-";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(data);
}

function Informacao({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-sm font-medium text-slate-500">{label}</dt>
      <dd className="mt-1 whitespace-pre-wrap break-words text-base text-slate-950">
        {value || "-"}
      </dd>
    </div>
  );
}

function BlocoTexto({
  titulo,
  conteudo,
}: {
  titulo: string;
  conteudo: string | null;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
      <h3 className="text-sm font-semibold text-slate-700">{titulo}</h3>
      <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-900">
        {conteudo?.trim() || "-"}
      </p>
    </div>
  );
}

function ModuloIndisponivel({
  titulo,
  descricao,
  icone,
}: {
  titulo: string;
  descricao: string;
  icone: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 opacity-75">
      <div className="flex items-start justify-between gap-4">
        <div className="flex gap-4">
          <div className="text-slate-500">{icone}</div>

          <div>
            <h3 className="text-lg font-semibold text-slate-900">{titulo}</h3>
            <p className="mt-1 text-sm text-slate-500">{descricao}</p>
          </div>
        </div>

        <span className="shrink-0 rounded-full bg-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600">
          Em breve
        </span>
      </div>
    </div>
  );
}

export default async function VistoriaDetalhesPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await exigirSessaoPagina();

  const { id } = await params;

  const vistoria = await prisma.vistoria.findUnique({
    where: { id },
    include: {
      imovel: {
        select: {
          id: true,
          codigo: true,
          titulo: true,
        },
      },
      avaliacao: {
        select: {
          id: true,
          codigo: true,
          titulo: true,
        },
      },
      _count: {
        select: {
          ambientes: true,
          fotos: true,
        },
      },
    },
  });

  if (!vistoria) {
    notFound();
  }

  const status = obterStatus(vistoria.status);

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl space-y-6">
        <section className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="break-words text-3xl font-bold tracking-tight text-slate-950">
                {vistoria.titulo}
              </h1>

              <span
                className={`inline-flex items-center rounded-full border px-3 py-1 text-sm font-semibold ${status.className}`}
              >
                {status.label}
              </span>
            </div>

            <p className="mt-2 text-base text-slate-600">
              Código:{" "}
              <span className="font-semibold text-slate-800">
                {vistoria.codigo}
              </span>
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row">
            <Link
              href="/vistorias"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50"
            >
              Voltar
            </Link>

            <Link
              href={`/vistorias/${vistoria.id}/fotos`}
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-emerald-600 bg-white px-6 text-sm font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-50"
            >
              📷 Registro Fotográfico
            </Link>

            <Link
              href={`/vistorias/${vistoria.id}/editar`}
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              Editar vistoria
            </Link>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold text-slate-950">
            Identificação
          </h2>

          <dl className="mt-7 grid gap-x-8 gap-y-7 md:grid-cols-2 xl:grid-cols-3">
            <Informacao label="Código" value={vistoria.codigo} />
            <Informacao label="Título" value={vistoria.titulo} />
            <Informacao label="Status" value={status.label} />
            <Informacao
              label="Data agendada"
              value={formatarData(vistoria.dataAgendada)}
            />
            <Informacao
              label="Data realizada"
              value={formatarData(vistoria.dataRealizada)}
            />
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold text-slate-950">
            Relacionamentos
          </h2>

          <div className="mt-7 grid gap-5 lg:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-500">Imóvel</p>
                  <p className="mt-2 break-words text-lg font-semibold text-slate-950">
                    {vistoria.imovel.titulo}
                  </p>
                  <p className="mt-1 text-sm text-slate-600">
                    {vistoria.imovel.codigo}
                  </p>
                </div>

                <Link
                  href={`/imoveis/${vistoria.imovel.id}`}
                  className="shrink-0 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
                >
                  Ver imóvel
                </Link>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-5">
              {vistoria.avaliacao ? (
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-500">
                      Avaliação
                    </p>
                    <p className="mt-2 break-words text-lg font-semibold text-slate-950">
                      {vistoria.avaliacao.titulo}
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                      {vistoria.avaliacao.codigo}
                    </p>
                  </div>

                  <Link
                    href={`/avaliacoes/${vistoria.avaliacao.id}`}
                    className="shrink-0 text-sm font-semibold text-blue-600 transition hover:text-blue-700"
                  >
                    Ver avaliação
                  </Link>
                </div>
              ) : (
                <div>
                  <p className="text-sm font-medium text-slate-500">
                    Avaliação
                  </p>
                  <p className="mt-2 text-base text-slate-700">
                    Nenhuma avaliação vinculada.
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold text-slate-950">
            Responsáveis e acompanhamento
          </h2>

          <dl className="mt-7 grid gap-x-8 gap-y-7 md:grid-cols-2 xl:grid-cols-4">
            <Informacao
              label="Responsável técnico"
              value={vistoria.responsavelTecnico ?? "-"}
            />
            <Informacao
              label="Registro profissional"
              value={vistoria.registroProfissional ?? "-"}
            />
            <Informacao
              label="Acompanhante"
              value={vistoria.acompanhante ?? "-"}
            />
            <Informacao
              label="Telefone do acompanhante"
              value={vistoria.telefoneAcompanhante ?? "-"}
            />
          </dl>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold text-slate-950">
            Informações técnicas
          </h2>

          <div className="mt-7 grid gap-5 lg:grid-cols-2">
            <BlocoTexto
              titulo="Condições de acesso"
              conteudo={vistoria.condicoesAcesso}
            />
            <BlocoTexto
              titulo="Estado de conservação"
              conteudo={vistoria.estadoConservacao}
            />
            <BlocoTexto
              titulo="Infraestrutura"
              conteudo={vistoria.infraestrutura}
            />
            <BlocoTexto
              titulo="Características observadas"
              conteudo={vistoria.caracteristicasObservadas}
            />
            <BlocoTexto
              titulo="Anotações técnicas"
              conteudo={vistoria.anotacoesTecnicas}
            />
            <BlocoTexto
              titulo="Observações gerais"
              conteudo={vistoria.observacoes}
            />
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
          <div>
            <h2 className="text-xl font-semibold text-slate-950">
              Módulos da vistoria
            </h2>

            <p className="mt-2 text-sm text-slate-600">
              Organize as informações técnicas e as evidências coletadas
              durante a vistoria.
            </p>
          </div>

          <div className="mt-7 grid gap-5 md:grid-cols-2">
            {vistoria.avaliacao ? (
              <VistoriaCard
                title="Ambientes"
                description="Cadastre e organize os ambientes inspecionados no imóvel."
                href={`/avaliacoes/${vistoria.avaliacao.id}/vistorias/${vistoria.id}/ambientes`}
                icon={<DoorOpen className="h-6 w-6" />}
                badge={
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                    {vistoria._count.ambientes}{" "}
                    {vistoria._count.ambientes === 1
                      ? "ambiente"
                      : "ambientes"}
                  </span>
                }
              />
            ) : (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-6 opacity-75">
                <div className="flex gap-4">
                  <DoorOpen className="h-6 w-6 text-slate-500" />

                  <div>
                    <h3 className="text-lg font-semibold text-slate-900">
                      Ambientes
                    </h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Vincule esta vistoria a uma avaliação para cadastrar
                      ambientes.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <VistoriaCard
              title="Registro fotográfico"
              description="Gerencie as fotografias e evidências visuais da vistoria."
              href={`/vistorias/${vistoria.id}/fotos`}
              icon={<Camera className="h-6 w-6" />}
              badge={
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  {vistoria._count.fotos}{" "}
                  {vistoria._count.fotos === 1 ? "foto" : "fotos"}
                </span>
              }
            />

            <ModuloIndisponivel
              titulo="Patologias"
              descricao="Registre danos, anomalias e manifestações patológicas."
              icone={<FileWarning className="h-6 w-6" />}
            />

            <ModuloIndisponivel
              titulo="Observações"
              descricao="Organize anotações e informações complementares da inspeção."
              icone={<NotebookPen className="h-6 w-6" />}
            />
          </div>
        </section>
      </div>
    </main>
  );
}