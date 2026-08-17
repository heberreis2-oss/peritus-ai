import { sair } from "@/app/login/actions";
import { obterUsuarioSessao } from "@/lib/auth";

type TopbarProps = {
  title: string;
  subtitle: string;
};

function BellIcon() {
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
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4"
      aria-hidden="true"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <path d="m16 17 5-5-5-5" />
      <path d="M21 12H9" />
    </svg>
  );
}

export default async function Topbar({
  title,
  subtitle,
}: TopbarProps) {
  const usuario =
    await obterUsuarioSessao();

  const nome =
    usuario?.nome ?? "Usuário";

  const inicial =
    nome
      .trim()
      .charAt(0)
      .toUpperCase() || "U";

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            {title}
          </h2>

          <p className="mt-0.5 text-sm text-slate-500">
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-4">
          <button
            type="button"
            className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Notificações"
          >
            <BellIcon />

            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-red-500" />
          </button>

          <div className="flex items-center gap-3 border-l border-slate-200 pl-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0f1f3d] text-sm font-semibold text-white">
              {inicial}
            </div>

            <div className="hidden sm:block">
              <p className="text-sm font-semibold text-slate-900">
                {nome}
              </p>

              <p className="text-xs text-slate-500">
                Perito Avaliador
              </p>
            </div>

            <form action={sair}>
              <button
                type="submit"
                className="ml-1 flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                aria-label="Sair do sistema"
                title="Sair"
              >
                <LogoutIcon />

                <span className="hidden lg:inline">
                  Sair
                </span>
              </button>
            </form>
          </div>
        </div>
      </div>
    </header>
  );
}