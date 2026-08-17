type AmostraLaudo = {
  id: string;
  endereco?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  area?: number | null;
  valorOferta?: number | null;
  valorMetroQuadrado?: number | null;
  valorHomogeneizado?: number | null;
  fonte?: string | null;
  situacao?: "ACEITA" | "EXCLUIDA_CHAUVENET";
};

type TabelaAmostrasLaudoProps = {
  amostras: AmostraLaudo[];
};

function numero(valor: number | null | undefined) {
  return valor === null || valor === undefined
    ? "—"
    : valor.toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
}

function moeda(valor: number | null | undefined) {
  return valor === null || valor === undefined
    ? "—"
    : valor.toLocaleString("pt-BR", {
        style: "currency",
        currency: "BRL",
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      });
}

export function TabelaAmostrasLaudo({
  amostras,
}: TabelaAmostrasLaudoProps) {
  if (amostras.length === 0) return null;

  return (
    <div className="mt-7">
      <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">
        Elementos pesquisados
      </p>

      <div className="overflow-hidden border border-zinc-300">
        <table className="w-full border-collapse text-[9px]">
          <thead className="bg-zinc-900 text-white">
            <tr>
              <th className="px-2 py-2 text-left">Nº</th>
              <th className="px-2 py-2 text-left">Localização</th>
              <th className="px-2 py-2 text-right">Área</th>
              <th className="px-2 py-2 text-right">Oferta</th>
              <th className="px-2 py-2 text-right">R$/m²</th>
              <th className="px-2 py-2 text-right">Homogeneizado</th>
            </tr>
          </thead>

          <tbody>
            {amostras.map((amostra, indice) => {
              const excluida =
                amostra.situacao ===
                "EXCLUIDA_CHAUVENET";

              return (
                <tr
                  key={amostra.id}
                  className={`border-b border-zinc-200 last:border-b-0 ${
                    excluida ? "bg-red-50/70" : ""
                  }`}
                >
                  <td className="px-2 py-2 font-bold">
                    {String(indice + 1).padStart(2, "0")}
                  </td>

                  <td className="max-w-[190px] px-2 py-2">
                    <p className="font-medium">
                      {[amostra.endereco, amostra.bairro, amostra.cidade]
                        .filter(Boolean)
                        .join(", ") || "Não informada"}
                    </p>

                    {amostra.fonte ? (
                      <p className="mt-0.5 text-[8px] text-zinc-500">
                        Fonte: {amostra.fonte}
                      </p>
                    ) : null}

                    <p className="mt-1">
                      {excluida ? (
                        <span className="inline-flex rounded border border-red-300 bg-red-100 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wide text-red-800">
                          Excluída — Chauvenet
                        </span>
                      ) : (
                        <span className="inline-flex rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-emerald-800">
                          Aceita
                        </span>
                      )}
                    </p>
                  </td>

                  <td className="whitespace-nowrap px-2 py-2 text-right">
                    {amostra.area
                      ? `${numero(amostra.area)} m²`
                      : "—"}
                  </td>

                  <td className="whitespace-nowrap px-2 py-2 text-right">
                    {moeda(amostra.valorOferta)}
                  </td>

                  <td className="whitespace-nowrap px-2 py-2 text-right">
                    {moeda(amostra.valorMetroQuadrado)}
                  </td>

                  <td className="whitespace-nowrap px-2 py-2 text-right font-semibold">
                    {moeda(amostra.valorHomogeneizado)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}