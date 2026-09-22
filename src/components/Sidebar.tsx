import Link from "next/link";

type MenuItem = {
  label: string;
  href: string;
};

const menuPrincipal: MenuItem[] = [
  {
    label: "Dashboard",
    href: "/",
  },
  {
    label: "Avaliações",
    href: "/avaliacoes",
  },
  {
    label: "Clientes",
    href: "/clientes",
  },
  {
    label: "Imóveis",
    href: "/imoveis",
  },
  {
    label: "Profissionais",
    href: "/profissionais",
  },
  {
    label: "Financeiro",
    href: "/financeiro",
  },
];

const acessosTecnicos: MenuItem[] = [
  {
    label: "Vistorias",
    href: "/vistorias",
  },
  {
    label: "Pesquisa de Mercado",
    href: "/pesquisa-mercado",
  },
  {
    label: "Laudos",
    href: "/laudos",
  },
];

type SidebarProps = {
  activeItem?: string;
};

function MenuLink({
  item,
  activeItem,
}: {
  item: MenuItem;
  activeItem?: string;
}) {
  const isActive =
    item.label === activeItem;

  return (
    <li>
      <Link
        href={item.href}
        className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
          isActive
            ? "bg-blue-600 text-white shadow-sm"
            : "text-blue-100/80 hover:bg-white/10 hover:text-white"
        }`}
      >
        {item.label}
      </Link>
    </li>
  );
}

export default function Sidebar({
  activeItem = "Dashboard",
}: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-[#0f1f3d] md:flex">
      <div className="border-b border-white/10 px-6 py-5">
        <h1 className="text-xl font-bold tracking-wide text-white">
          PERITUS AI
        </h1>

        <p className="mt-1 text-xs text-blue-200/70">
          Avaliação e Perícia Imobiliária
        </p>
      </div>

      <div className="px-3 pt-4">
        <Link
          href="/avaliacoes/novo"
          className={`flex w-full items-center justify-center rounded-lg px-4 py-3 text-sm font-bold transition ${
            activeItem === "Nova Avaliação"
              ? "bg-white text-blue-800"
              : "bg-blue-600 text-white hover:bg-blue-500"
          }`}
        >
          + Nova Avaliação
        </Link>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-200/50">
            Principal
          </p>

          <ul className="space-y-1">
            {menuPrincipal.map((item) => (
              <MenuLink
                key={item.label}
                item={item}
                activeItem={activeItem}
              />
            ))}
          </ul>
        </div>

        <div className="mt-7">
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-200/50">
            Acessos técnicos
          </p>

          <ul className="space-y-1">
            {acessosTecnicos.map((item) => (
              <MenuLink
                key={item.label}
                item={item}
                activeItem={activeItem}
              />
            ))}
          </ul>

          <p className="mt-3 px-3 text-xs leading-5 text-blue-200/40">
            Estes recursos continuarão disponíveis enquanto o fluxo guiado das avaliações é implementado.
          </p>
        </div>

        <div className="mt-7 border-t border-white/10 pt-4">
          <ul className="space-y-1">
            <MenuLink
              item={{
                label: "Configurações",
                href: "/configuracoes",
              }}
              activeItem={activeItem}
            />
          </ul>
        </div>
      </nav>

      <div className="border-t border-white/10 px-6 py-4">
        <p className="text-xs text-blue-200/50">
          © 2026 PERITUS AI
        </p>
      </div>
    </aside>
  );
}