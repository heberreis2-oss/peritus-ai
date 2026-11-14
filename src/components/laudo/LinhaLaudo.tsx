import type { ReactNode } from "react";

type LinhaLaudoProps = {
  titulo: string;
  valor: ReactNode;
};

export function LinhaLaudo({
  titulo,
  valor,
}: LinhaLaudoProps) {
  return (
    <div className="grid grid-cols-1 border-b border-zinc-200 py-1.5 last:border-b-0 sm:grid-cols-[220px_minmax(0,1fr)] sm:gap-x-4">
      <dt className="font-semibold text-zinc-700">
        {titulo}
      </dt>

      <dd className="leading-6 text-zinc-900">
        {valor}
      </dd>
    </div>
  );
}
