type QuadroResumoLaudoProps = {
  codigo: string;
  codigoTitulo?: string;
  cliente: string;
  imovel: string;
  finalidade: string;
  metodo: string;

  area: string;
  areaTitulo?: string;

  areaSecundaria?: string;
  areaSecundariaTitulo?: string;

  valor: string;
  dataReferencia: string;
  dataEmissao?: string;
};

export function QuadroResumoLaudo(
  props: QuadroResumoLaudoProps,
) {
  const itens: Array<[string, string]> = [
    [props.codigoTitulo ?? "Código da avaliação", props.codigo],
    ["Solicitante", props.cliente],
    ["Imóvel", props.imovel],
    ["Finalidade", props.finalidade],
    ["Método", props.metodo],
    [props.areaTitulo ?? "Área avalianda", props.area],
    ...(props.areaSecundariaTitulo && props.areaSecundaria
      ? [
          [
            props.areaSecundariaTitulo,
            props.areaSecundaria,
          ] as [string, string],
        ]
      : []),
    ["Data de referência", props.dataReferencia],
    ...(props.dataEmissao
      ? [["Data de emissão", props.dataEmissao] as [string, string]]
      : []),
  ];

  return (
    <section className="quebra-antes evitar-quebra">
      <div className="border-b-2 border-zinc-900 pb-3">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-zinc-500">
          Síntese da avaliação
        </p>

        <h2 className="mt-1 text-2xl font-bold text-zinc-900">
          Quadro-resumo
        </h2>
      </div>

      <dl className="mt-7 grid grid-cols-2 overflow-hidden border border-zinc-300">
        {itens.map(([titulo, valor]) => (
          <div
            key={titulo}
            className="border-b border-r border-zinc-300 px-4 py-4 even:border-r-0"
          >
            <dt className="text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-500">
              {titulo}
            </dt>

            <dd className="mt-1 text-sm font-semibold leading-5 text-zinc-900">
              {valor}
            </dd>
          </div>
        ))}

        <div className="col-span-2 bg-zinc-900 px-5 py-5 text-white">
          <dt className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-300">
            Valor de mercado
          </dt>

          <dd className="mt-2 text-3xl font-black tracking-tight">
            {props.valor}
          </dd>
        </div>
      </dl>
    </section>
  );
}
