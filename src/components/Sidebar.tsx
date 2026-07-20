import Link from "next/link";

const menuItems = [
  { label: "Dashboard", href: "/" },
  { label: "Nova Avaliação", href: "/avaliacoes/novo" },
  { label: "Clientes", href: "/clientes" },
  { label: "Imóveis", href: "/imoveis" },
  { label: "Avaliações", href: "/avaliacoes" },
  { label: "Pesquisa de Mercado", href: "/pesquisa-mercado" },
  { label: "Vistorias", href: "/vistorias" },
  { label: "Laudos", href: "/laudos" },
  { label: "Financeiro", href: "/financeiro" },
  { label: "Configurações", href: "/configuracoes" },
];

type SidebarProps = {
  activeItem?: string;
};

export default function Sidebar({
  activeItem = "Dashboard",
}: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-[#0f1f3d] text-white md:flex">
      <div className="border-b border-white/10 px-6 py-6">
        <Link href="/">
          <h1 className="text-xl font-bold tracking-wide">
            PERITUS AI
          </h1>
        </Link>

        <p className="mt-1 text-xs text-blue-200/70">
          Avaliação e Perícia Imobiliária
        </p>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <ul className="space-y-1">
          {menuItems.map((item) => {
            const isActive = item.label === activeItem;

            return (
              <li key={item.label}>
                <Link
                  href={item.href}
                  className={`block rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-blue-100/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-white/10 px-6 py-4">
        <p className="text-xs text-blue-200/50">
          © 2026 PERITUS AI
        </p>
      </div>
    </aside>
  );
}