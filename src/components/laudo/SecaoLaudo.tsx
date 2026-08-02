import type { ReactNode } from "react";

type SecaoLaudoProps = {
  numero: string;
  titulo: string;
  children: ReactNode;
};

export function SecaoLaudo({
  numero,
  titulo,
  children,
}: SecaoLaudoProps) {
  return (
    <section
      className={
        titulo === "Registro fotográfico"
          ? "break-inside-auto"
          : "break-inside-avoid"
      }
    >
      <h2
        className="border-b border-zinc-400 pb-1.5 text-[15px] font-bold uppercase tracking-wide text-zinc-950"
        style={{
          breakAfter: "avoid",
          pageBreakAfter: "avoid",
        }}
      >
        {numero}. {titulo}
      </h2>

      <div className="mt-3 text-sm leading-6 text-zinc-800">
        {children}
      </div>
    </section>
  );
}