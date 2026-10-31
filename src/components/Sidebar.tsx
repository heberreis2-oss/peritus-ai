import Link from "next/link";
import {
  Building2,
  ClipboardCheck,
  ClipboardList,
  FileSearch,
  FileText,
  LayoutDashboard,
  Menu,
  Plus,
  Settings,
  UserRoundCheck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";

type MenuItem = {
  label: string;
  href: string;
  icon: LucideIcon;
  activeId?: string;
};

type SidebarProps = { activeItem?: string };

const grupos: { titulo: string; itens: MenuItem[] }[] = [
  {
    titulo: "Visão geral",
    itens: [{ label: "Painel", href: "/", icon: LayoutDashboard, activeId: "Dashboard" }],
  },
  {
    titulo: "Trabalho pericial",
    itens: [
      { label: "Avaliações", href: "/avaliacoes", icon: ClipboardList },
      { label: "Vistorias", href: "/vistorias", icon: ClipboardCheck },
      { label: "Pesquisa de mercado", href: "/pesquisa-mercado", icon: FileSearch, activeId: "Pesquisa de Mercado" },
      { label: "Laudos", href: "/laudos", icon: FileText },
    ],
  },
  {
    titulo: "Cadastros",
    itens: [
      { label: "Clientes", href: "/clientes", icon: Users },
      { label: "Imóveis", href: "/imoveis", icon: Building2 },
      { label: "Profissionais", href: "/profissionais", icon: UserRoundCheck },
    ],
  },
  {
    titulo: "Gestão",
    itens: [
      { label: "Financeiro", href: "/financeiro", icon: Wallet },
      { label: "Configurações", href: "/configuracoes", icon: Settings },
    ],
  },
];

function NovaAvaliacao({ activeItem }: SidebarProps) {
  return (
    <Link
      href="/avaliacoes/novo"
      aria-current={activeItem === "Nova Avaliação" ? "page" : undefined}
      className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <Plus aria-hidden="true" className="h-4 w-4" />
      Nova avaliação
    </Link>
  );
}

function GruposMenu({ activeItem }: SidebarProps) {
  return (
    <div className="space-y-3">
      {grupos.map((grupo) => (
        <section key={grupo.titulo} aria-label={grupo.titulo}>
          <h2 className="mb-1 px-2.5 text-[10px] font-semibold uppercase leading-4 tracking-[0.12em] text-blue-200/65">
            {grupo.titulo}
          </h2>
          <ul className="space-y-0.5">
            {grupo.itens.map((item) => {
              const ativo = (item.activeId ?? item.label) === activeItem;
              const Icone = item.icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={ativo ? "page" : undefined}
                    className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-200 ${
                      ativo ? "bg-blue-600 text-white" : "text-blue-100/85 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icone aria-hidden="true" className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function MenuMovel({ activeItem = "Dashboard" }: SidebarProps) {
  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-white/20 px-3 py-2 text-sm font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-200 [&::-webkit-details-marker]:hidden">
        <Menu aria-hidden="true" className="h-4 w-4" />
        Menu
      </summary>
      <nav
        aria-label="Navegação principal no celular"
        className="absolute right-0 top-full z-50 mt-3 max-h-[calc(100dvh-6rem)] w-72 max-w-[calc(100vw-1.5rem)] overflow-y-auto rounded-xl border border-white/10 bg-[#0f1f3d] p-3 shadow-xl"
      >
        <div className="mb-4"><NovaAvaliacao activeItem={activeItem} /></div>
        <GruposMenu activeItem={activeItem} />
      </nav>
    </details>
  );
}

export default function Sidebar({ activeItem = "Dashboard" }: SidebarProps) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-[#0f1f3d] md:flex">
      <div className="shrink-0 border-b border-white/10 px-5 py-4">
        <p className="text-xl font-bold tracking-wide text-white">PERITUS AI</p>
        <p className="mt-1 text-xs text-blue-200/75">Avaliação e Perícia Imobiliária</p>
      </div>
      <div className="shrink-0 px-3 pt-3"><NovaAvaliacao activeItem={activeItem} /></div>
      <nav
        aria-label="Navegação principal"
        className="min-h-0 flex-1 overflow-y-auto px-3 py-3"
        style={{ scrollbarWidth: "thin", scrollbarColor: "#425577 transparent" }}
      >
        <GruposMenu activeItem={activeItem} />
      </nav>
      <div className="shrink-0 border-t border-white/10 px-5 py-2">
        <p className="text-[11px] text-blue-200/60">© 2026 PERITUS AI</p>
      </div>
    </aside>
  );
}
