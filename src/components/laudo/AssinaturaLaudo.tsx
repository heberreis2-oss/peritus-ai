type AssinaturaLaudoProps = {
  nome?: string | null;
  credenciais?: string | null;
};

export function AssinaturaLaudo({
  nome,
  credenciais,
}: AssinaturaLaudoProps) {
  return (
    <div className="evitar-quebra mx-auto mt-16 max-w-md text-center">
      <div className="border-t border-zinc-900 pt-4">
        <p className="text-base font-bold text-zinc-900">
          {nome || "Nome do Responsável Técnico"}
        </p>

        <p className="mt-1 text-sm font-semibold text-zinc-700">
          Perito Avaliador
        </p>

        <p className="mt-1 text-sm text-zinc-600">
          {credenciais ||
            "Credenciais profissionais não informadas"}
        </p>
      </div>
    </div>
  );
}