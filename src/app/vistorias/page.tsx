import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import BotaoExcluirVistoria from "./components/BotaoExcluirVistoria";

type VistoriasPageProps = {
  searchParams: Promise<{
    busca?: string;
  }>;
};

const statusLabels: Record<string, string> = {
  AGENDADA: "Agendada",
  EM_ANDAMENTO: "Em andamento",
  REALIZADA: "Realizada",
  CANCELADA: "Cancelada",
};

const statusStyles: Record<string, string> = {
  AGENDADA: "bg-blue-100 text-blue-700",
  EM_ANDAMENTO: "bg-amber-100 text-amber-700",
  REALIZADA: "bg-emerald-100 text-emerald-700",
  CANCELADA: "bg-red-100 text-red-700",
};

function formatarDataHora(data: Date | null) {
  if (!data) return "Não informada";

  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "UTC",
  }).format(data);
}

function montarDescricaoImovel(imovel: {
  titulo: string;
  logradouro: string | null;
  numero: string | null;
  bairro: string | null;
  cidade: string | null;
}) {
  const partesEndereco = [
    imovel.logradouro,
    imovel.numero,
    imovel.bairro,
    imovel.cidade,
  ].filter(Boolean);

  if (partesEndereco.length === 0) return imovel.titulo;

  return `${imovel.titulo} — ${partesEndereco.join(", ")}`;
}

export default async function VistoriasPage({
  searchParams,
}: VistoriasPageProps) {
  await exigirSessaoPagina();

  const parametros = await searchParams;
  const busca = parametros.busca?.trim() ?? "";

  const vistorias = await prisma.vistoria.findMany({
    where: busca
      ? {
          OR: [
            { codigo: { contains: busca, mode: "insensitive" } },
            { titulo: { contains: busca, mode: "insensitive" } },
            { responsavelTecnico: { contains: busca, mode: "insensitive" } },
            { acompanhante: { contains: busca, mode: "insensitive" } },
            { imovel: { is: { titulo: { contains: busca, mode: "insensitive" } } } },
            { imovel: { is: { logradouro: { contains: busca, mode: "insensitive" } } } },
            { imovel: { is: { bairro: { contains: busca, mode: "insensitive" } } } },
            { imovel: { is: { cidade: { contains: busca, mode: "insensitive" } } } },
            { avaliacao: { is: { codigo: { contains: busca, mode: "insensitive" } } } },
            { avaliacao: { is: { titulo: { contains: busca, mode: "insensitive" } } } },
          ],
        }
      : undefined,
    select: {
      id: true,
      codigo: true,
      titulo: true,
      dataAgendada: true,
      dataRealizada: true,
      status: true,
      imovel: {
        select: {
          titulo: true,
          logradouro: true,
          numero: true,
          bairro: true,
          cidade: true,
        },
      },
    },
    orderBy: { criadoEm: "desc" },
  });

  return (
    <AppLayout
      title="Vistorias"
      subtitle="Gerencie as vistorias técnicas dos imóveis"
      activeItem="Vistorias"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <Link href="/vistorias/novo" className="inline-flex items-center justify-center rounded-lg bg-blue-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-blue-700">
          + Nova Vistoria
        </Link>

        <form action="/vistorias" method="get" className="flex w-full gap-2 sm:max-w-md">
          <input type="search" name="busca" defaultValue={busca} placeholder="Pesquisar vistorias..." className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"/>
          <button type="submit" className="rounded-lg bg-slate-800 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-900">
            Buscar
          </button>
        </form>
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1050px] text-left">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-4">Código</th>
                <th className="px-5 py-4">Título</th>
                <th className="px-5 py-4">Imóvel</th>
                <th className="px-5 py-4">Data agendada</th>
                <th className="px-5 py-4">Data realizada</th>
                <th className="px-5 py-4">Status</th>
                <th className="px-5 py-4 text-right">Ações</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100">
              {vistorias.map((vistoria) => (
                <tr key={vistoria.id} className="transition hover:bg-slate-50">
                  <td className="px-5 py-4 font-medium text-slate-900">{vistoria.codigo}</td>
                  <td className="px-5 py-4 text-slate-700">{vistoria.titulo}</td>
                  <td className="px-5 py-4 text-slate-700">{montarDescricaoImovel(vistoria.imovel)}</td>
                  <td className="px-5 py-4 text-slate-600">{formatarDataHora(vistoria.dataAgendada)}</td>
                  <td className="px-5 py-4 text-slate-600">{formatarDataHora(vistoria.dataRealizada)}</td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[vistoria.status] ?? "bg-slate-100 text-slate-700"}`}>
                      {statusLabels[vistoria.status] ?? vistoria.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex justify-end gap-3">
                      <Link href={`/vistorias/${vistoria.id}`} className="text-sm font-semibold text-blue-600 hover:text-blue-800">Ver</Link>
                      <Link href={`/vistorias/${vistoria.id}/editar`} className="text-sm font-semibold text-slate-600 hover:text-slate-900">Editar</Link>
                      <BotaoExcluirVistoria vistoriaId={vistoria.id} />
                    </div>
                  </td>
                </tr>
              ))}
              {vistorias.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-sm text-slate-500">
                    {busca ? "Nenhuma vistoria encontrada para a pesquisa informada." : "Nenhuma vistoria cadastrada."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </AppLayout>
  );
}