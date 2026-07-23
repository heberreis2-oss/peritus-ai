import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Camera,
  ClipboardList,
  DoorOpen,
  FileText,
  House,
  MessageSquareText,
  Stethoscope,
} from "lucide-react";

import { VistoriaCard } from "@/components/vistorias/VistoriaCard";
import { prisma } from "@/lib/prisma";

interface VistoriaPageProps {
  params: Promise<{
    id: string;
    vistoriaId: string;
  }>;
}

const statusVistoria = {
  AGENDADA: {
    label: "Agendada",
    className: "bg-amber-100 text-amber-700",
  },
  EM_ANDAMENTO: {
    label: "Em andamento",
    className: "bg-blue-100 text-blue-700",
  },
  REALIZADA: {
    label: "Realizada",
    className: "bg-emerald-100 text-emerald-700",
  },
  CANCELADA: {
    label: "Cancelada",
    className: "bg-red-100 text-red-700",
  },
} as const;

function formatarData(data: Date | null) {
  if (!data) {
    return "Não informada";
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }).format(data);
}

function montarEndereco(imovel: {
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
}) {
  const enderecoPrincipal = [
    imovel.logradouro,
    imovel.numero,
    imovel.complemento,
  ]
    .filter(Boolean)
    .join(", ");

  const localidade = [imovel.bairro, imovel.cidade, imovel.estado]
    .filter(Boolean)
    .join(" - ");

  return [enderecoPrincipal, localidade].filter(Boolean).join(" • ");
}

export default async function VistoriaPage({
  params,
}: VistoriaPageProps) {
  const { id: avaliacaoId, vistoriaId } = await params;

  const vistoria = await prisma.vistoria.findFirst({
    where: {
      id: vistoriaId,
      avaliacaoId,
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
      imovel: {
        select: {
          codigo: true,
          titulo: true,
          tipo: true,
          logradouro: true,
          numero: true,
          complemento: true,
          bairro: true,
          cidade: true,
          estado: true,
        },
      },
      _count: {
        select: {
          fotos: true,
        },
      },
    },
  });

  if (!vistoria) {
    notFound();
  }

  const status = statusVistoria[vistoria.status];
  const endereco = montarEndereco(vistoria.imovel);

  const rotaBase = `/avaliacoes/${avaliacaoId}/vistorias/${vistoria.id}`;

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <Link
        href={`/avaliacoes/${avaliacaoId}`}
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 transition-colors hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Voltar para a avaliação
      </Link>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="border-b border-gray-100 p-5 sm:p-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-bold tracking-tight text-gray-900">
                  {vistoria.titulo}
                </h1>

                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${status.className}`}
                >
                  {status.label}
                </span>
              </div>

              <p className="text-sm text-gray-500">
                Vistoria {vistoria.codigo}
              </p>
            </div>

            <div className="flex items-center gap-2 rounded-xl bg-gray-50 px-4 py-3">
              <Camera className="h-5 w-5 text-gray-500" />

              <div>
                <p className="text-xs text-gray-500">Fotos cadastradas</p>
                <p className="text-lg font-semibold text-gray-900">
                  {vistoria._count.fotos}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
          <div className="flex gap-3">
            <House className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Imóvel
              </p>
              <p className="mt-1 text-sm font-semibold text-gray-900">
                {vistoria.imovel.titulo}
              </p>
              <p className="text-xs text-gray-500">
                {vistoria.imovel.codigo}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <Building2 className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Endereço
              </p>
              <p className="mt-1 text-sm text-gray-700">
                {endereco || "Não informado"}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Data
              </p>
              <p className="mt-1 text-sm text-gray-700">
                {vistoria.dataRealizada
                  ? formatarData(vistoria.dataRealizada)
                  : formatarData(vistoria.dataAgendada)}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            <ClipboardList className="mt-0.5 h-5 w-5 shrink-0 text-gray-400" />

            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500">
                Responsável técnico
              </p>
              <p className="mt-1 text-sm text-gray-700">
                {vistoria.responsavelTecnico || "Não informado"}
              </p>

              {vistoria.registroProfissional && (
                <p className="text-xs text-gray-500">
                  {vistoria.registroProfissional}
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-gray-900">
            Etapas da vistoria
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Preencha cada etapa para formar a base técnica da avaliação.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          <VistoriaCard
            title="Dados Gerais"
            description="Agendamento, responsável, acompanhante e condições de acesso."
            href={`${rotaBase}/dados-gerais`}
            icon={<FileText className="h-6 w-6" />}
          />

          <VistoriaCard
            title="Características"
            description="Aspectos construtivos, conservação e infraestrutura observada."
            href={`${rotaBase}/caracteristicas`}
            icon={<Building2 className="h-6 w-6" />}
          />

          <VistoriaCard
            title="Ambientes"
            description="Cadastre os ambientes, características e acabamentos do imóvel."
            href={`${rotaBase}/ambientes`}
            icon={<DoorOpen className="h-6 w-6" />}
          />

          <VistoriaCard
            title="Fotos"
            description="Organize as evidências fotográficas por ambiente e finalidade."
            href={`${rotaBase}/fotos`}
            icon={<Camera className="h-6 w-6" />}
            badge={
              vistoria._count.fotos > 0 ? (
                <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
                  {vistoria._count.fotos}
                </span>
              ) : undefined
            }
          />

          <VistoriaCard
            title="Patologias"
            description="Registre manifestações, localização, gravidade e fotos relacionadas."
            href={`${rotaBase}/patologias`}
            icon={<Stethoscope className="h-6 w-6" />}
          />

          <VistoriaCard
            title="Observações"
            description="Anotações técnicas e informações complementares da vistoria."
            href={`${rotaBase}/observacoes`}
            icon={<MessageSquareText className="h-6 w-6" />}
          />
        </div>
      </section>
    </main>
  );
}