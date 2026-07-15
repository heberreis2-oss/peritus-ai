import AppLayout from "@/components/AppLayout";
import DashboardCard from "@/components/DashboardCard";
import Link from "next/link";

type EvaluationStatus = "Em andamento" | "Aguardando vistoria" | "Concluído";

type RecentEvaluation = {
  id: string;
  property: string;
  client: string;
  purpose: string;
  status: EvaluationStatus;
};

const recentEvaluations: RecentEvaluation[] = [
  {
    id: "1",
    property: "Apartamento — Av. Paulista, 1200",
    client: "Maria Silva",
    purpose: "Compra e venda",
    status: "Em andamento",
  },
  {
    id: "2",
    property: "Casa — Rua das Flores, 45",
    client: "João Pereira",
    purpose: "Financiamento",
    status: "Aguardando vistoria",
  },
  {
    id: "3",
    property: "Sala comercial — Centro Empresarial",
    client: "Tech Solutions Ltda",
    purpose: "Locação",
    status: "Concluído",
  },
  {
    id: "4",
    property: "Terreno — Loteamento Jardim Verde",
    client: "Ana Costa",
    purpose: "Inventário",
    status: "Em andamento",
  },
  {
    id: "5",
    property: "Galpão — Distrito Industrial",
    client: "Logística Norte S/A",
    purpose: "Garantia",
    status: "Concluído",
  },
];

const statusStyles: Record<EvaluationStatus, string> = {
  "Em andamento": "bg-blue-100 text-blue-700",
  "Aguardando vistoria": "bg-amber-100 text-amber-700",
  Concluído: "bg-emerald-100 text-emerald-700",
};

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

export default function Home() {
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
          href="/avaliacoes/new"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
        >
          <span className="text-lg leading-none">+</span>
          Nova Avaliação
        </Link>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Avaliações em andamento"
          value={12}
          description="+2 esta semana"
          icon={<ClipboardIcon />}
          accent="blue"
        />
        <DashboardCard
          title="Clientes cadastrados"
          value={48}
          description="8 novos este mês"
          icon={<UsersIcon />}
          accent="green"
        />
        <DashboardCard
          title="Vistorias agendadas"
          value={5}
          description="Próximas 7 dias"
          icon={<CalendarIcon />}
          accent="amber"
        />
        <DashboardCard
          title="Laudos concluídos"
          value={156}
          description="Total acumulado"
          icon={<FileIcon />}
          accent="purple"
        />
      </div>

      <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-5 py-4">
          <h3 className="text-lg font-semibold text-slate-900">
            Avaliações recentes
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <th className="px-5 py-3 font-semibold">Imóvel</th>
                <th className="px-5 py-3 font-semibold">Cliente</th>
                <th className="px-5 py-3 font-semibold">Finalidade</th>
                <th className="px-5 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentEvaluations.map((evaluation) => (
                <tr
                  key={evaluation.id}
                  className="transition hover:bg-slate-50"
                >
                  <td className="px-5 py-4 font-medium text-slate-900">
                    {evaluation.property}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {evaluation.client}
                  </td>
                  <td className="px-5 py-4 text-slate-600">
                    {evaluation.purpose}
                  </td>
                  <td className="px-5 py-4">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${statusStyles[evaluation.status]}`}
                    >
                      {evaluation.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </AppLayout>
  );
}
