type FatorAmostraLaudo = {
  codigo: string;
  nome: string;
  valor: number | null;
  observacoes?: string | null;
};

type AmostraLaudo = {
  id: string;
  endereco?: string | null;
  bairro?: string | null;
  cidade?: string | null;
  area?: number | null;
  areaTerreno?: number | null;
  areaConstruida?: number | null;
  valorOferta?: number | null;
  valorMetroQuadrado?: number | null;
  fatorOferta?: number | null;
  valorHomogeneizado?: number | null;
  fonte?: string | null;
  codigoFonte?: string | null;
  situacaoFonte?: string | null;
  dataVerificacaoFonte?: Date | string | null;
  dataColeta?: Date | string | null;
  papelComparativo?: string | null;
  decisaoUso?: string | null;
  motivoExclusao?: string | null;
  analiseComparativa?: string | null;
  evidenciasFonte?: Array<{
    id: string;
    titulo: string;
    descricao?: string | null;
    nomeArquivo: string;
    arquivo: string;
    tipoMime: string;
    hashSha256: string;
  }>;
  fatores?: FatorAmostraLaudo[];
  situacao?: "ACEITA" | "EXCLUIDA_CHAUVENET" | "EXCLUIDA_INTERVALO" | "APOIO_QUALITATIVO" | "DESCARTADA_FONTE";
};

type TabelaAmostrasLaudoProps = {
  amostras: AmostraLaudo[];
};

function numero(
  valor: number | null | undefined,
  casasDecimais = 2,
) {
  return valor === null || valor === undefined
    ? "—"
    : valor.toLocaleString("pt-BR", {
        minimumFractionDigits: casasDecimais,
        maximumFractionDigits: casasDecimais,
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

function fator(valor: number | null | undefined) {
  return valor === null || valor === undefined
    ? "1,0000"
    : numero(valor, 4);
}

function data(valor: Date | string | null | undefined) {
  if (!valor) return "—";

  const dataConvertida =
    valor instanceof Date ? valor : new Date(valor);

  return Number.isNaN(dataConvertida.getTime())
    ? "—"
    : dataConvertida.toLocaleDateString("pt-BR");
}

function normalizarLocalizacao(valor: string) {
  return valor
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function montarLocalizacao(amostra: AmostraLaudo) {
  const partes: string[] = [];

  for (const parte of [amostra.endereco, amostra.bairro, amostra.cidade]) {
    const texto = parte?.trim();
    if (!texto) continue;

    const localizacaoAtual = normalizarLocalizacao(partes.join(", "));
    if (!localizacaoAtual.includes(normalizarLocalizacao(texto))) partes.push(texto);
  }

  return partes.join(", ") || "Não informada";
}

export function TabelaAmostrasLaudo({
  amostras,
}: TabelaAmostrasLaudoProps) {
  if (amostras.length === 0) return null;

  return (
    <div className="mt-7 space-y-5">
      <div>
        <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">
          Elementos pesquisados e homogeneização
        </p>

        <div className="overflow-hidden border border-zinc-300">
          <table className="w-full border-collapse text-[8px]">
            <thead className="bg-zinc-900 text-white">
              <tr>
                <th className="px-2 py-2 text-left">Amostra</th>
                <th className="px-2 py-2 text-left">Localização / fonte</th>
                <th className="px-2 py-2 text-right">Área</th>
                <th className="px-2 py-2 text-right">Oferta</th>
                <th className="px-2 py-2 text-right">R$/m² bruto</th>
                <th className="px-2 py-2 text-right">F. oferta</th>
                <th className="px-2 py-2 text-right">Demais fatores</th>
                <th className="px-2 py-2 text-right">R$/m² homog.</th>
              </tr>
            </thead>

            <tbody>
              {amostras.map((amostra, indice) => {
                const excluida =
                  amostra.situacao === "EXCLUIDA_CHAUVENET" ||
                  amostra.situacao === "EXCLUIDA_INTERVALO" ||
                  amostra.situacao === "DESCARTADA_FONTE";

                const fatoresAdicionais = amostra.fatores ?? [];

                const produtoFatores = fatoresAdicionais.reduce(
                  (produto, item) =>
                    produto * (item.valor ?? 1),
                  1,
                );

                return (
                  <tr
                    key={amostra.id}
                    className={`border-b border-zinc-200 last:border-b-0 ${
                      excluida ? "bg-red-50/70" : ""
                    }`}
                  >
                    <td className="px-2 py-2 align-top font-bold">
                      AM-{String(indice + 1).padStart(2, "0")}
                    </td>

                    <td className="max-w-[170px] px-2 py-2 align-top">
                      <p className="font-medium">
                        {montarLocalizacao(amostra)}
                      </p>

                      {amostra.fonte ? (
                        <p className="mt-0.5 text-[7px] text-zinc-500">
                          Fonte: {amostra.fonte}
                        </p>
                      ) : null}

                      {(amostra.codigoFonte || amostra.situacaoFonte) ? (
                        <p className="mt-0.5 text-[7px] text-zinc-500">
                          {amostra.codigoFonte ? `Ref.: ${amostra.codigoFonte} · ` : ""}
                          {amostra.situacaoFonte === "TRANSACAO_CONFIRMADA"
                            ? "Transação confirmada"
                            : amostra.situacaoFonte === "OFERTA_ATIVA"
                              ? "Oferta ativa"
                              : amostra.situacaoFonte === "INDISPONIVEL"
                                ? "Anúncio vendido ou indisponível"
                                : amostra.situacaoFonte === "SEM_PRECO_CONFIRMADO"
                                  ? "Preço não confirmado"
                                  : "Disponibilidade não confirmada"}
                        </p>
                      ) : null}

                      <p className="mt-0.5 text-[7px] text-zinc-500">
                        Coleta: {data(amostra.dataColeta)} · Verificação: {data(amostra.dataVerificacaoFonte)}
                      </p>

                      {amostra.papelComparativo ? <p className="mt-1 text-[7px] font-semibold text-zinc-700">Papel: {amostra.papelComparativo}</p> : null}
                      {amostra.evidenciasFonte?.length ? <p className="mt-1 text-[7px] text-blue-700">{amostra.evidenciasFonte.length} evidência(s) preservada(s)</p> : null}

                      <p className="mt-1">
                        {amostra.situacao === "APOIO_QUALITATIVO" ? (
                          <span className="inline-flex rounded border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[7px] font-black uppercase tracking-wide text-amber-800">Apoio qualitativo</span>
                        ) : excluida ? (
                          <span className="inline-flex rounded border border-red-300 bg-red-100 px-1.5 py-0.5 text-[7px] font-black uppercase tracking-wide text-red-800">
                            {amostra.situacao === "DESCARTADA_FONTE"
                              ? "Fonte examinada e descartada"
                              : amostra.situacao === "EXCLUIDA_INTERVALO"
                              ? "Excluída — fora do intervalo ±20%"
                              : "Excluída — Chauvenet"}
                          </span>
                        ) : (
                          <span className="inline-flex rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[7px] font-bold uppercase tracking-wide text-emerald-800">
                            Aceita
                          </span>
                        )}
                      </p>
                    </td>

                    <td className="whitespace-nowrap px-2 py-2 text-right align-top">
                      {amostra.area
                        ? `${numero(amostra.area)} m²`
                        : "—"}
                    </td>

                    <td className="whitespace-nowrap px-2 py-2 text-right align-top">
                      {moeda(amostra.valorOferta)}
                    </td>

                    <td className="whitespace-nowrap px-2 py-2 text-right align-top">
                      {moeda(amostra.valorMetroQuadrado)}
                    </td>

                    <td className="whitespace-nowrap px-2 py-2 text-right align-top">
                      {fator(amostra.fatorOferta)}
                    </td>

                    <td className="px-2 py-2 text-right align-top">
                      <p className="font-semibold">
                        {fator(produtoFatores)}
                      </p>

                      {fatoresAdicionais.length > 0 ? (
                        <p className="mt-0.5 text-[7px] leading-3 text-zinc-500">
                          {fatoresAdicionais
                            .map(
                              (item) =>
                                `${item.codigo}: ${fator(item.valor)}`,
                            )
                            .join(" · ")}
                        </p>
                      ) : (
                        <p className="mt-0.5 text-[7px] text-zinc-400">
                          Sem ajustes adicionais
                        </p>
                      )}
                    </td>

                    <td className="whitespace-nowrap px-2 py-2 text-right align-top font-bold">
                      {moeda(amostra.valorHomogeneizado)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {amostras.some((amostra) => amostra.analiseComparativa || amostra.motivoExclusao || amostra.evidenciasFonte?.length) ? (
        <div className="space-y-3">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">Leitura qualitativa e controle das fontes</p>
          {amostras.map((amostra, indice) =>
            amostra.analiseComparativa || amostra.motivoExclusao || amostra.evidenciasFonte?.length ? (
              <div key={amostra.id} className="border border-zinc-300 bg-white p-3 text-xs leading-5 text-zinc-700 print:break-inside-avoid">
                <p className="font-bold text-zinc-950">AM-{String(indice + 1).padStart(2, "0")} {amostra.papelComparativo ? `— ${amostra.papelComparativo}` : ""}</p>
                {amostra.analiseComparativa ? <p className="mt-1">{amostra.analiseComparativa}</p> : null}
                {amostra.motivoExclusao ? <p className="mt-1"><strong>Limitação/motivo de descarte:</strong> {amostra.motivoExclusao}</p> : null}
                {amostra.evidenciasFonte?.length ? (
                  <div className="mt-2 border-t border-zinc-200 pt-2">
                    <p className="font-bold text-zinc-900">Evidências vinculadas</p>
                    {amostra.evidenciasFonte.map((evidencia) => (
                      <p key={evidencia.id} className="mt-1">
                        <a href={evidencia.arquivo} className="font-semibold text-blue-700 underline">{evidencia.titulo}</a>
                        {evidencia.descricao ? ` — ${evidencia.descricao}` : ""}
                        {` · SHA-256 ${evidencia.hashSha256.slice(0, 12)}…`}
                      </p>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : null,
          )}
        </div>
      ) : null}

      <div className="border border-zinc-300 bg-zinc-50 p-4">
        <p className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-700">
          Critério de homogeneização
        </p>

        <p className="mt-2 text-justify text-xs leading-5 text-zinc-700">
          Para cada elemento pesquisado, o valor unitário bruto é obtido pela divisão do valor de oferta pela área da amostra. Em seguida, aplica-se o fator de oferta e, quando cadastrados, os demais fatores de homogeneização. O valor unitário homogeneizado é o resultado utilizado no tratamento estatístico.
        </p>

        <p className="mt-2 text-xs font-semibold text-zinc-900">
          R$/m² homogeneizado = R$/m² bruto × fator de oferta × produto dos demais fatores.
        </p>
      </div>
    </div>
  );
}
