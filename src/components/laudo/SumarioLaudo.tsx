const itens = [
    ["1", "Identificação da avaliação"],
    ["2", "Identificação do solicitante"],
    ["3", "Identificação do imóvel avaliando"],
    ["4", "Objetivo e finalidade"],
    ["5", "Metodologia"],
    ["6", "Pesquisa de mercado"],
    ["7", "Tratamento estatístico"],
    ["8", "Determinação do valor"],
    ["9", "Conclusão"],
    ["10", "Registro fotográfico"],
    ["11", "Responsabilidade técnica"],
  ];
  
  export function SumarioLaudo() {
    return (
      <section className="quebra-antes evitar-quebra">
        <div className="border-b-2 border-zinc-900 pb-3">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
            Organização do documento
          </p>
          <h2 className="mt-1 text-2xl font-bold text-zinc-900">
            Sumário
          </h2>
        </div>
  
        <ol className="mt-8 space-y-3">
          {itens.map(([numero, titulo]) => (
            <li
              key={numero}
              className="flex items-end gap-3 text-sm"
            >
              <span className="font-bold text-zinc-900">
                {numero}
              </span>
              <span className="font-medium text-zinc-700">
                {titulo}
              </span>
              <span className="mb-1 flex-1 border-b border-dotted border-zinc-400" />
            </li>
          ))}
        </ol>
      </section>
    );
  }