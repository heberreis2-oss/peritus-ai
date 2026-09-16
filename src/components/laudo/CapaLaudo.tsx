type CapaLaudoProps = {
    titulo: string;
    codigo: string;
    imovel: string;
    endereco: string;
    dataReferencia: string;
    dataEmissao?: string;
  };
  
  export function CapaLaudo({
    titulo,
    codigo,
    imovel,
    endereco,
    dataReferencia,
    dataEmissao,
  }: CapaLaudoProps) {
    return (
      <header className="flex min-h-[220mm] flex-col justify-between border border-zinc-300 px-8 py-10 text-center print:min-h-[240mm] print:break-after-page">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.35em] text-zinc-500">
            Peritus
          </p>
  
          <p className="mt-2 text-xs uppercase tracking-widest text-zinc-500">
            Sistema de Avaliação Imobiliária
          </p>
        </div>
  
        <div>
          <h1 className="text-3xl font-bold uppercase leading-tight text-zinc-950">
            Laudo de Avaliação Imobiliária
          </h1>
  
          <p className="mt-5 text-base font-semibold text-zinc-700">
            {titulo}
          </p>
  
          <p className="mt-2 text-sm text-zinc-500">
            Código da avaliação: {codigo}
          </p>
        </div>
  
        <div className="space-y-2 text-sm text-zinc-700">
          <p>
            <strong>Imóvel:</strong> {imovel}
          </p>
  
          <p>
            <strong>Endereço:</strong> {endereco}
          </p>
  
          <p>
            <strong>Data de referência:</strong> {dataReferencia}
          </p>

          {dataEmissao ? (
            <p>
              <strong>Data de emissão:</strong> {dataEmissao}
            </p>
          ) : null}
        </div>
      </header>
    );
  }
