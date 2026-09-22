import AppLayout from "@/components/AppLayout";
import DashboardCard from "@/components/DashboardCard";
import { ExcluirAvaliacaoButton } from "@/components/avaliacoes/ExcluirAvaliacaoButton";
import { prisma } from "@/lib/prisma";
import { processarRetencao } from "@/lib/retencao/servico";
import Link from "next/link";

function ClipboardIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
      <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
    </svg>
  );
}

function CalendarIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}

function FileIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="16" y1="13" x2="8" y2="13" />
      <line x1="16" y1="17" x2="8" y2="17" />
    </svg>
  );
}

function formatarEnum(valor: string) {
  return valor
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letra) => letra.toUpperCase());
}

function obterEstiloStatus(status: string) {
  switch (status) {
    case "CONCLUIDA":
      return "bg-emerald-100 text-emerald-700";

    case "EM_ANDAMENTO":
      return "bg-blue-100 text-blue-700";

    case "EM_REVISAO":
      return "bg-violet-100 text-violet-700";

    case "CANCELADA":
      return "bg-rose-100 text-rose-700";

    default:
      return "bg-amber-100 text-amber-700";
  }
}

export default async function Home() {
  await processarRetencao();

  const agora = new Date();
  const limiteVistorias = new Date(agora);

  limiteVistorias.setDate(
    limiteVistorias.getDate() + 7,
  );

  const [
    avaliacoesEmAndamento,
    clientesCadastrados,
    vistoriasAgendadas,
    laudosConcluidos,
    avaliacoesRecentes,
  ] = await Promise.all([
    prisma.avaliacao.count({
      where: {
        excluidoEm: null,
        status: {
          in: [
            "RASCUNHO",
            "EM_ANDAMENTO",
            "EM_REVISAO",
          ],
        },
      },
    }),

    prisma.cliente.count({
      where: {
        status: "ATIVO",
      },
    }),

    prisma.vistoria.count({
      where: {
        status: "AGENDADA",
        dataAgendada: {
          gte: agora,
          lte: limiteVistorias,
        },
      },
    }),

    prisma.laudo.count({
      where: {
        status: "CONCLUIDO",
      },
    }),

    prisma.avaliacao.findMany({
      take: 10,
      where: {
        excluidoEm: null,
      },
      orderBy: {
        criadoEm: "desc",
      },
      select: {
        id: true,
        titulo: true,
        finalidade: true,
        status: true,

        cliente: {
          select: {
            nome: true,
          },
        },

        imovel: {
          select: {
            titulo: true,
            logradouro: true,
            numero: true,
            cidade: true,
            estado: true,
          },
        },
      },
    }),
  ]);

  return (
    <AppLayout
      title="Dashboard"
      subtitle="Visão geral dos seus trabalhos"
      activeItem="Dashboard"
    >
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">
          Acompanhe suas avaliações e atividades recentes.
        </p>

        <Link
          href="/avaliacoes/novo"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          <span className="text-lg leading-none">+</span>
          Nova Avaliação
        </Link>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Avaliações em andamento"
          value={avaliacoesEmAndamento}
          description="Rascunho, andamento ou revisão"
          icon={<ClipboardIcon />}
          accent="blue"
        />

        <DashboardCard
          title="Clientes cadastrados"
          value={clientesCadastrados}
          description="Total de clientes"
          icon={<UsersIcon />}
          accent="green"
        />

        <DashboardCard
          title="Vistorias agendadas"
          value={vistoriasAgendadas}
          description="Próximos 7 dias"
          icon={<CalendarIcon />}
          accent="amber"
        />

        <DashboardCard
          title="Laudos concluídos"
          value={laudosConcluidos}
          description="Total acumulado"
          icon={<FileIcon />}
          accent="purple"
        />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h3 className="text-lg font-semibold text-slate-900">
            Avaliações recentes
          </h3>

          <Link
            href="/avaliacoes"
            className="text-sm font-semibold text-blue-700 transition hover:text-blue-800"
          >
            Ver todas
          </Link>
        </div>

        {avaliacoesRecentes.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-slate-500">
              Nenhuma avaliação cadastrada.
            </p>

            <Link
              href="/avaliacoes/novo"
              className="mt-4 inline-flex rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              Cadastrar primeira avaliação
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-3 font-semibold">
                    Avaliação
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Imóvel
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Cliente
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Finalidade
                  </th>

                  <th className="px-5 py-3 font-semibold">
                    Status
                  </th>

                  <th className="px-5 py-3 text-right font-semibold">
                    Ações
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {avaliacoesRecentes.map(
                  (avaliacao) => {
                    const endereco = [
                      avaliacao.imovel
                        ?.logradouro,
                      avaliacao.imovel
                        ?.numero,
                      avaliacao.imovel
                        ?.cidade,
                      avaliacao.imovel
                        ?.estado,
                    ]
                      .filter(Boolean)
                      .join(", ");

                    return (
                      <tr
                        key={avaliacao.id}
                        className="transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4 font-medium text-slate-900">
                          {avaliacao.titulo}
                        </td>

                        <td className="px-5 py-4">
                          <p className="font-medium text-slate-700">
                            {avaliacao.imovel
                              ?.titulo ??
                              "Não vinculado"}
                          </p>

                          {endereco ? (
                            <p className="mt-0.5 text-xs text-slate-500">
                              {endereco}
                            </p>
                          ) : null}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {avaliacao.cliente
                            ?.nome ??
                            "Não vinculado"}
                        </td>

                        <td className="px-5 py-4 text-slate-600">
                          {formatarEnum(
                            avaliacao.finalidade,
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${obterEstiloStatus(
                              avaliacao.status,
                            )}`}
                          >
                            {formatarEnum(
                              avaliacao.status,
                            )}
                          </span>
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/avaliacoes/${avaliacao.id}`}
                              className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100"
                            >
                              Ver
                            </Link>

                            <Link
                              href={`/avaliacoes/${avaliacao.id}/editar`}
                              className="rounded-md border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                            >
                              Editar
                            </Link>

                            <ExcluirAvaliacaoButton
                              avaliacaoId={avaliacao.id}
                              avaliacaoTitulo={avaliacao.titulo}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  },
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </AppLayout>
  );
}
