import Sidebar, { MenuMovel } from "@/components/Sidebar";
import Topbar from "@/components/Topbar";
import type { ReactNode } from "react";

type AppLayoutProps = {
  title: string;
  subtitle: string;
  activeItem?: string;
  children: ReactNode;
};

export default function AppLayout({
  title,
  subtitle,
  activeItem,
  children,
}: AppLayoutProps) {
  return (
    <div className="min-h-screen bg-slate-100">
      <Sidebar activeItem={activeItem} />

      <div className="flex min-h-screen flex-col md:ml-64">
        <div className="relative z-50 flex items-center justify-between bg-[#0f1f3d] px-4 py-3 md:hidden">
          <h1 className="text-lg font-bold text-white">PERITUS AI</h1>
          <MenuMovel key={title} activeItem={activeItem} />
        </div>

        <Topbar title={title} subtitle={subtitle} />

        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
