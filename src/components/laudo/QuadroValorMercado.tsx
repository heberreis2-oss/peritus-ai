type QuadroValorMercadoProps = {
    valorFormatado: string;
    origem:
      | "calculado"
      | "informado";
  };
  
  export function QuadroValorMercado({
    valorFormatado,
    origem,
  }: QuadroValorMercadoProps) {
    return (
      <div className="evitar-quebra mt-8 overflow-hidden border-2 border-zinc-900">
        <div className="bg-zinc-900 px-6 py-3 text-center text-white">
          <p className="text-xs font-bold uppercase tracking-[0.22em]">
            Valor de mercado do imóvel
          </p>
        </div>
  
        <div className="px-6 py-7 text-center">
          <p className="text-4xl font-black tracking-tight text-zinc-900">
            {valorFormatado}
          </p>
  
          <p className="mt-3 text-xs font-medium uppercase tracking-wide text-zinc-500">
            {origem === "calculado"
              ? "Valor obtido a partir do tratamento técnico da avaliação"
              : "Valor registrado e adotado pelo avaliador"}
          </p>
        </div>
      </div>
    );
  }