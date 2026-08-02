type AssinaturaLaudoProps = {
    nome?: string | null;
    cnai?: string | null;
  };
  
  export function AssinaturaLaudo({
    nome,
    cnai,
  }: AssinaturaLaudoProps) {
    return (
      <div className="evitar-quebra mx-auto mt-20 max-w-md text-center">
        <div className="border-t border-zinc-900 pt-4">
          <p className="text-base font-bold text-zinc-900">
            {nome || "Nome do Responsável Técnico"}
          </p>
  
          <p className="mt-1 text-sm font-semibold text-zinc-700">
            Perito Avaliador
          </p>
  
          <p className="mt-0.5 text-sm text-zinc-600">
            CNAI {cnai || "não informado"}
          </p>
        </div>
      </div>
    );
  }