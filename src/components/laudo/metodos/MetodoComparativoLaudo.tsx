import { LinhaLaudo } from "@/components/laudo/LinhaLaudo";
import { SecaoLaudo } from "@/components/laudo/SecaoLaudo";
import { TabelaAmostrasLaudo } from "@/components/laudo/TabelaAmostrasLaudo";

type ValorDecimal = {
  toString(): string;
};

type FatorHomogeneizacaoComparativo = {
  id?: string;
  codigo: string;
  nome: string;
  valor: number | ValorDecimal;
  ordem?: number;
  observacoes?: string | null;
};

type PesquisaComparativa = {
  codigo: string;
  titulo: string;
  dataPesquisa: Date | string | null;
  bairroRegiao: string | null;
  cidade: string | null;
  estado: string | null;

  amostras: Array<{
    id: string;
    endereco: string | null;
    bairro: string | null;
    cidade: string | null;

    area: number | ValorDecimal | null;
    areaTerreno?: number | ValorDecimal | null;
    areaConstruida?: number | ValorDecimal | null;
    valorOferta: number | ValorDecimal | null;
    valorMetroQuadrado: number | ValorDecimal | null;
    fatorOferta: number | ValorDecimal | null;
    valorHomogeneizado: number | ValorDecimal | null;

    fonte: string | null;
    codigoFonte?: string | null;
    situacaoFonte?: string | null;
    dataVerificacaoFonte?: Date | string | null;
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
    observacoes?: string | null;
    dataColeta?: Date | string | null;

    fatoresHomogeneizacao?: FatorHomogeneizacaoComparativo[];
  }>;
};

type EstatisticasComparativas = {
  quantidade: number;
  menorValor: number | null;
  maiorValor: number | null;
  amplitude: number | null;
  media: number | null;
  mediana: number | null;
  varianciaAmostral: number | null;
  desvioPadraoAmostral: number | null;
  coeficienteVariacao: number | null;
};

type ResultadoComparativo = {
  quantidadeAmostras: number;
  quantidadeAceitas: number;
  quantidadeExcluidas: number;
  quantidadeIgnoradas: number;
  coeficienteVariacao: number | null;
  houveSaneamento: boolean;
  valorCalculado: number | null;
  valorArredondado?: number | null;
  limiteInferior?: number | null;
  limiteSuperior?: number | null;

  analise: {
    estatisticasIniciais: EstatisticasComparativas;
    estatisticasSaneadas: EstatisticasComparativas;

    saneamento: {
      percentualTolerancia: number;
      mediaInicial: number | null;
      limiteInferior: number | null;
      limiteSuperior: number | null;
      mediaFinal: number | null;
      valorUnitarioAdotado: number | null;
    };

    amostrasExcluidas: Array<{
      id: string;
      valor?: number;
      motivo?: string;
      iteracao?: number;
    }>;

    amostrasIgnoradas?: Array<{
      id: string;
      motivo: string;
    }>;

    iteracoes?: Array<unknown>;
  };

  determinacao: {
    valorCalculado?: number | null;
    valorArredondado?: number | null;
    valorAdotado?: number | null;
    limiteInferior?: number | null;
    limiteSuperior?: number | null;
    percentualInferior?: number | null;
    percentualSuperior?: number | null;

    memoriaCalculo: {
      formula: string;
      expressao: string | null;
    };
  };
};

type AvaliandoComparativo = {
  tipoImovel: string | null;
  area: number | null;
  quartos: number | null;
  suites: number | null;
  banheiros: number | null;
  vagas: number | null;
};

type MetodoComparativoLaudoProps = {
  pesquisa: PesquisaComparativa | null;
  resultado: ResultadoComparativo | null;

  area: {
    valor: number;
    descricao: string;
  };

  valorUnitario: number | null;
  valorFinal: number | null;

  avaliando?: AvaliandoComparativo | null;

  numeroPesquisa?: string;
  numeroTratamento?: string;
  numeroDeterminacao?: string;
};

function converterNumero(
  valor:
    | number
    | ValorDecimal
    | null
    | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return null;
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(
          valor.toString(),
        );

  return Number.isFinite(numero)
    ? numero
    : null;
}

function formatarNumero(
  valor: number | null | undefined,
  casasDecimais = 2,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  return valor.toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits:
        casasDecimais,

      maximumFractionDigits:
        casasDecimais,
    },
  );
}

function formatarMoeda(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não calculado";
  }

  return valor.toLocaleString(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );
}

function formatarPercentual(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não calculado";
  }

  return `${formatarNumero(
    valor,
  )}%`;
}

function formatarFator(
  valor: number | null | undefined,
) {
  return valor === null ||
    valor === undefined
    ? "1,0000"
    : formatarNumero(
        valor,
        4,
      );
}

function formatarData(
  valor:
    | Date
    | string
    | null
    | undefined,
) {
  if (!valor) {
    return "Não informada";
  }

  const data =
    valor instanceof Date
      ? valor
      : new Date(valor);

  if (
    Number.isNaN(
      data.getTime(),
    )
  ) {
    return "Não informada";
  }

  return data.toLocaleDateString(
    "pt-BR",
  );
}

function formatarArea(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined ||
    valor <= 0
  ) {
    return "Não informada";
  }

  return `${formatarNumero(
    valor,
  )} m²`;
}

function formatarValorUnitario(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não calculado";
  }

  return `${formatarMoeda(
    valor,
  )}/m²`;
}

export function MetodoComparativoLaudo({
  pesquisa,
  resultado,
  area,
  valorUnitario,
  valorFinal,
  numeroPesquisa = "6",
  numeroTratamento = "7",
  numeroDeterminacao = "8",
}: MetodoComparativoLaudoProps) {
  const idsAmostrasExcluidas =
    new Set(
      resultado?.analise.amostrasExcluidas.map(
        (amostra) =>
          amostra.id,
      ) ?? [],
    );

  const estatisticas =
    resultado?.analise
      .estatisticasSaneadas ??
    null;

  const valorCalculado =
    resultado?.determinacao
      .valorCalculado ??
    resultado?.valorCalculado ??
    null;

  const limiteInferior =
    resultado?.determinacao
      .limiteInferior ??
    null;

  const limiteSuperior =
    resultado?.determinacao
      .limiteSuperior ??
    null;

  return (
    <>
      <SecaoLaudo
        numero={numeroPesquisa}
        titulo="Pesquisa de mercado e homogeneização"
      >
        {pesquisa ? (
          <div>
            <dl>
              <LinhaLaudo
                titulo="Código da pesquisa"
                valor={
                  pesquisa.codigo
                }
              />

              <LinhaLaudo
                titulo="Título"
                valor={
                  pesquisa.titulo
                }
              />

              <LinhaLaudo
                titulo="Data da pesquisa"
                valor={formatarData(
                  pesquisa.dataPesquisa,
                )}
              />

              <LinhaLaudo
                titulo="Região pesquisada"
                valor={
                  [
                    pesquisa.bairroRegiao,
                    pesquisa.cidade,
                    pesquisa.estado,
                  ]
                    .filter(Boolean)
                    .join(", ") ||
                  "Não informada"
                }
              />

              <LinhaLaudo
                titulo="Amostras cadastradas"
                valor={
                  pesquisa.amostras
                    .length
                }
              />

              <LinhaLaudo
                titulo="Amostras aceitas"
                valor={
                  resultado
                    ?.quantidadeAceitas ??
                  0
                }
              />

              <LinhaLaudo
                titulo="Amostras excluídas"
                valor={
                  resultado
                    ?.quantidadeExcluidas ??
                  0
                }
              />

              <LinhaLaudo
                titulo="Amostras ignoradas"
                valor={
                  resultado
                    ?.quantidadeIgnoradas ??
                  0
                }
              />
            </dl>

            <TabelaAmostrasLaudo
              amostras={pesquisa.amostras.map(
                (amostra) => ({
                  id:
                    amostra.id,

                  endereco:
                    amostra.endereco,

                  bairro:
                    amostra.bairro,

                  cidade:
                    amostra.cidade,

                  area:
                    converterNumero(
                      amostra.area,
                    ),

                  areaTerreno: converterNumero(amostra.areaTerreno),
                  areaConstruida: converterNumero(amostra.areaConstruida),

                  valorOferta:
                    converterNumero(
                      amostra.valorOferta,
                    ),

                  valorMetroQuadrado:
                    converterNumero(
                      amostra.valorMetroQuadrado,
                    ),

                  fatorOferta:
                    converterNumero(
                      amostra.fatorOferta,
                    ),

                  valorHomogeneizado:
                    converterNumero(
                      amostra.valorHomogeneizado,
                    ),

                  fonte:
                    amostra.fonte,

                  codigoFonte:
                    amostra.codigoFonte,

                  situacaoFonte:
                    amostra.situacaoFonte,

                  dataVerificacaoFonte:
                    amostra.dataVerificacaoFonte,

                  dataColeta:
                    amostra.dataColeta,

                  papelComparativo: amostra.papelComparativo,
                  decisaoUso: amostra.decisaoUso,
                  motivoExclusao: amostra.motivoExclusao,
                  analiseComparativa: amostra.analiseComparativa,
                  evidenciasFonte: amostra.evidenciasFonte,

                  fatores:
                    amostra
                      .fatoresHomogeneizacao
                      ?.map(
                        (
                          fator,
                        ) => ({
                          codigo:
                            fator.codigo,

                          nome:
                            fator.nome,

                          valor:
                            converterNumero(
                              fator.valor,
                            ),

                          observacoes:
                            fator.observacoes,
                        }),
                      ) ?? [],

                  situacao:
                    amostra.decisaoUso === "DESCARTADA"
                      ? "DESCARTADA_FONTE"
                      : amostra.decisaoUso === "APOIO"
                        ? "APOIO_QUALITATIVO"
                        : idsAmostrasExcluidas.has(
                      amostra.id,
                    )
                      ? "EXCLUIDA_INTERVALO"
                      : "ACEITA",
                }),
              )}
            />

            <div className="mt-7 space-y-4">
              <div className="border-b border-zinc-300 pb-2">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-zinc-500">
                  Memória individual das amostras
                </p>
              </div>

              {pesquisa.amostras.map(
                (
                  amostra,
                  indice,
                ) => {
                  const areaAmostra =
                    converterNumero(
                      amostra.area,
                    );

                  const oferta =
                    converterNumero(
                      amostra.valorOferta,
                    );

                  const unitario =
                    converterNumero(
                      amostra.valorMetroQuadrado,
                    );

                  const fatorOferta =
                    converterNumero(
                      amostra.fatorOferta,
                    ) ?? 1;

                  const homogeneizado =
                    converterNumero(
                      amostra.valorHomogeneizado,
                    );

                  const justificativaTecnica =
                    amostra.observacoes?.trim() ??
                    "";

                  const fatoresAdicionais =
                    amostra
                      .fatoresHomogeneizacao ??
                    [];

                  const fatoresNumericos =
                    fatoresAdicionais.map(
                      (
                        fator,
                      ) => ({
                        ...fator,

                        valorNumerico:
                          converterNumero(
                            fator.valor,
                          ) ?? 1,
                      }),
                    );

                  const produtoFatores =
                    fatoresNumericos.reduce(
                      (
                        produto,
                        fator,
                      ) =>
                        produto *
                        fator.valorNumerico,
                      1,
                    );

                  const codigo =
                    `AM-${String(
                      indice + 1,
                    ).padStart(
                      2,
                      "0",
                    )}`;

                  return (
                    <div
                      key={
                        amostra.id
                      }
                      className="border border-zinc-300 bg-white p-4 print:break-inside-avoid"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-bold text-zinc-950">
                          {
                            codigo
                          }
                        </p>

                        <span
                          className={`rounded-full border px-2 py-1 text-[10px] font-bold uppercase ${
                            idsAmostrasExcluidas.has(
                              amostra.id,
                            )
                              ? "border-red-200 bg-red-50 text-red-700"
                              : "border-emerald-200 bg-emerald-50 text-emerald-700"
                          }`}
                        >
                          {idsAmostrasExcluidas.has(
                            amostra.id,
                          )
                            ? "Excluída no saneamento"
                            : "Utilizada no cálculo"}
                        </span>
                      </div>

                      <div className="mt-3 space-y-2 text-xs leading-5 text-zinc-700">
                        {oferta !==
                          null &&
                        areaAmostra !==
                          null &&
                        unitario !==
                          null ? (
                          <p>
                            <strong>
                              Valor unitário bruto:
                            </strong>{" "}
                            {formatarMoeda(
                              oferta,
                            )}{" "}
                            ÷{" "}
                            {formatarArea(
                              areaAmostra,
                            )}{" "}
                            ={" "}
                            <strong>
                              {formatarValorUnitario(
                                unitario,
                              )}
                            </strong>
                          </p>
                        ) : null}

                        {unitario !==
                        null ? (
                          <p>
                            <strong>
                              Homogeneização:
                            </strong>{" "}
                            {formatarValorUnitario(
                              unitario,
                            )}{" "}
                            ×{" "}
                            {formatarFator(
                              fatorOferta,
                            )}

                            {fatoresNumericos.map(
                              (
                                fator,
                              ) => (
                                <span
                                  key={
                                    fator.codigo
                                  }
                                >
                                  {" × "}
                                  {formatarFator(
                                    fator.valorNumerico,
                                  )}
                                </span>
                              ),
                            )}{" "}
                            ={" "}
                            <strong>
                              {formatarValorUnitario(
                                homogeneizado,
                              )}
                            </strong>
                          </p>
                        ) : null}

                        <div className="border-l-2 border-zinc-300 pl-3">
                          <p>
                            <strong>
                              Fator de oferta:
                            </strong>{" "}
                            {formatarFator(
                              fatorOferta,
                            )}
                            .
                          </p>
                        </div>

                        {justificativaTecnica ? (
                          <div className="border border-amber-200 bg-amber-50 p-3 print:break-inside-avoid">
                            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-amber-800">
                              Justificativa técnica da comparabilidade
                            </p>

                            <p className="mt-1 whitespace-pre-wrap text-justify text-xs leading-5 text-amber-950">
                              {
                                justificativaTecnica
                              }
                            </p>
                          </div>
                        ) : null}

                        {fatoresNumericos.length >
                        0 ? (
                          <div className="mt-2 border-l-2 border-zinc-300 pl-3">
                            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-600">
                              Fatores adicionais
                            </p>

                            {fatoresNumericos.map(
                              (
                                fator,
                              ) => (
                                <p
                                  key={
                                    fator.codigo
                                  }
                                >
                                  <strong>
                                    {
                                      fator.nome
                                    }{" "}
                                    (
                                    {
                                      fator.codigo
                                    }
                                    ):
                                  </strong>{" "}
                                  {formatarFator(
                                    fator.valorNumerico,
                                  )}

                                  {fator.observacoes?.trim()
                                    ? ` — ${fator.observacoes.trim()}`
                                    : ""}
                                </p>
                              ),
                            )}

                            <p className="mt-1 text-zinc-600">
                              Produto dos fatores adicionais:{" "}
                              <strong>
                                {formatarFator(
                                  produtoFatores,
                                )}
                              </strong>
                            </p>
                          </div>
                        ) : (
                          <div className="border-l-2 border-zinc-200 pl-3">
                            <p className="text-zinc-500">
                              <strong>
                                Fatores adicionais:
                              </strong>{" "}
                              não foram cadastrados fatores adicionais para esta amostra.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                },
              )}
            </div>
          </div>
        ) : (
          <p>
            Não foi definida uma pesquisa principal para esta avaliação.
          </p>
        )}
      </SecaoLaudo>

      <SecaoLaudo
        numero={numeroTratamento}
        titulo="Tratamento estatístico e saneamento"
      >
        {resultado &&
        estatisticas ? (
          <div className="space-y-6">
            <dl>
              <LinhaLaudo
                titulo="Quantidade inicial"
                valor={
                  resultado
                    .quantidadeAmostras
                }
              />

              <LinhaLaudo
                titulo="Quantidade final"
                valor={
                  resultado
                    .quantidadeAceitas
                }
              />

              <LinhaLaudo
                titulo="Menor valor homogeneizado"
                valor={formatarValorUnitario(
                  estatisticas.menorValor,
                )}
              />

              <LinhaLaudo
                titulo="Maior valor homogeneizado"
                valor={formatarValorUnitario(
                  estatisticas.maiorValor,
                )}
              />

              <LinhaLaudo
                titulo="Média aritmética inicial"
                valor={formatarValorUnitario(
                  resultado.analise.saneamento
                    .mediaInicial,
                )}
              />

              <LinhaLaudo
                titulo="Limite inferior (-20%)"
                valor={formatarValorUnitario(
                  resultado.analise.saneamento
                    .limiteInferior,
                )}
              />

              <LinhaLaudo
                titulo="Limite superior (+20%)"
                valor={formatarValorUnitario(
                  resultado.analise.saneamento
                    .limiteSuperior,
                )}
              />

              <LinhaLaudo
                titulo="Média final"
                valor={formatarValorUnitario(
                  resultado.analise.saneamento
                    .mediaFinal,
                )}
              />

              <LinhaLaudo
                titulo="Mediana final (informativa)"
                valor={formatarValorUnitario(
                  estatisticas.mediana,
                )}
              />

              <LinhaLaudo
                titulo="Desvio-padrão amostral (informativo)"
                valor={formatarValorUnitario(
                  estatisticas.desvioPadraoAmostral,
                )}
              />

              <LinhaLaudo
                titulo="Coeficiente de variação (informativo)"
                valor={formatarPercentual(
                  estatisticas.coeficienteVariacao,
                )}
              />

              <LinhaLaudo
                titulo="Tratamento por intervalo de ±20%"
                valor={
                  resultado.houveSaneamento
                    ? `${resultado.quantidadeExcluidas} amostra(s) excluída(s) por estarem fora do intervalo de tolerância.`
                    : "Todas as amostras válidas permaneceram dentro do intervalo de tolerância."
                }
              />

              <LinhaLaudo
                titulo="Valor unitário adotado"
                valor={formatarValorUnitario(
                  valorUnitario,
                )}
              />
            </dl>

            {resultado.analise
              .amostrasExcluidas
              .length > 0 ? (
              <div className="border border-red-200 bg-red-50 p-4">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-red-800">
                  Amostras excluídas pelo intervalo de ±20%
                </p>

                <div className="mt-3 space-y-2 text-xs text-red-950">
                  {resultado.analise.amostrasExcluidas.map(
                    (
                      amostraExcluida,
                    ) => {
                      const indice =
                        pesquisa?.amostras.findIndex(
                          (
                            amostra,
                          ) =>
                            amostra.id ===
                            amostraExcluida.id,
                        ) ?? -1;

                      return (
                        <p
                          key={
                            amostraExcluida.id
                          }
                        >
                          <strong>
                            {indice >=
                            0
                              ? `AM-${String(
                                  indice +
                                    1,
                                ).padStart(
                                  2,
                                  "0",
                                )}`
                              : amostraExcluida.id}
                          </strong>

                          {amostraExcluida.valor !==
                          undefined
                            ? ` — ${formatarValorUnitario(
                                amostraExcluida.valor,
                              )}`
                            : ""}

                          {amostraExcluida.motivo
                            ? ` — ${amostraExcluida.motivo}`
                            : " — valor unitário fora do intervalo de tolerância de ±20% em relação à média aritmética inicial."}
                        </p>
                      );
                    },
                  )}
                </div>
              </div>
            ) : null}

            <div className="border border-blue-200 bg-blue-50 p-4 text-xs leading-5 text-blue-950">
              <p className="font-bold">
                Leitura do tratamento matemático
              </p>

              <p className="mt-2 text-justify">
                O tratamento matemático é realizado sobre os valores unitários homogeneizados das amostras válidas. Calcula-se a média aritmética inicial e, a partir dela, os limites inferior e superior de tolerância de ±20%. As amostras fora desse intervalo são excluídas em uma única etapa e a média é então recalculada com os elementos remanescentes. Essa média final corresponde ao valor unitário adotado. Mediana, desvio-padrão e coeficiente de variação são apresentados apenas como indicadores complementares e não comandam o resultado padrão.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-justify">
              Não houve tratamento matemático automático nesta emissão, pois não existe pesquisa principal com dados suficientes vinculada à avaliação.
            </p>

            {valorUnitario !==
            null ? (
              <dl>
                <LinhaLaudo
                  titulo="Valor unitário informado na avaliação"
                  valor={formatarValorUnitario(
                    valorUnitario,
                  )}
                />
              </dl>
            ) : null}
          </div>
        )}
      </SecaoLaudo>

      <SecaoLaudo
        numero={numeroDeterminacao}
        titulo="Memória de cálculo e determinação do valor"
      >
        <div className="overflow-hidden border border-zinc-400">
          <table className="w-full border-collapse text-sm">
            <tbody>
              <tr className="border-b border-zinc-300">
                <th className="w-1/2 bg-zinc-100 px-4 py-3 text-left">
                  Área avalianda
                </th>

                <td className="px-4 py-3 text-right font-semibold">
                  {formatarArea(
                    area.valor,
                  )}
                </td>
              </tr>

              {valorUnitario !==
              null ? (
                <tr className="border-b border-zinc-300">
                  <th className="bg-zinc-100 px-4 py-3 text-left">
                    {resultado
                      ? "Valor unitário adotado"
                      : "Valor unitário informado"}
                  </th>

                  <td className="px-4 py-3 text-right font-semibold">
                    {formatarValorUnitario(
                      valorUnitario,
                    )}
                  </td>
                </tr>
              ) : null}

              {valorCalculado !==
              null ? (
                <tr className="border-b border-zinc-300">
                  <th className="bg-zinc-100 px-4 py-3 text-left">
                    Valor matematicamente calculado
                  </th>

                  <td className="px-4 py-3 text-right font-semibold">
                    {formatarMoeda(
                      valorCalculado,
                    )}
                  </td>
                </tr>
              ) : null}

              <tr>
                <th className="bg-zinc-900 px-4 py-4 text-left text-white">
                  {resultado
                    ? "Valor de mercado adotado"
                    : "Valor informado na avaliação"}
                </th>

                <td className="bg-zinc-900 px-4 py-4 text-right text-lg font-bold text-white">
                  {formatarMoeda(
                    valorFinal,
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {resultado?.determinacao
          .memoriaCalculo
          .expressao ? (
          <div className="mt-5 border border-zinc-300 bg-zinc-50 p-4">
            <p className="font-semibold">
              Memória matemática do valor
            </p>

            <p className="mt-2 text-sm">
              {
                resultado
                  .determinacao
                  .memoriaCalculo
                  .formula
              }
            </p>

            <p className="mt-1 text-sm font-bold text-zinc-950">
              {
                resultado
                  .determinacao
                  .memoriaCalculo
                  .expressao
              }
            </p>
          </div>
        ) : null}

        {limiteInferior !==
          null &&
        limiteSuperior !==
          null ? (
          <div className="mt-5 border border-zinc-300 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-zinc-600">
              Faixa indicativa complementar
            </p>

            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              <div className="border border-zinc-200 bg-zinc-50 p-3">
                <p className="text-[10px] font-bold uppercase text-zinc-500">
                  Limite inferior
                </p>

                <p className="mt-1 font-bold text-zinc-900">
                  {formatarMoeda(
                    limiteInferior,
                  )}
                </p>
              </div>

              <div className="border border-zinc-900 bg-zinc-900 p-3 text-white">
                <p className="text-[10px] font-bold uppercase text-zinc-300">
                  Valor adotado
                </p>

                <p className="mt-1 font-bold">
                  {formatarMoeda(
                    valorFinal,
                  )}
                </p>
              </div>

              <div className="border border-zinc-200 bg-zinc-50 p-3">
                <p className="text-[10px] font-bold uppercase text-zinc-500">
                  Limite superior
                </p>

                <p className="mt-1 font-bold text-zinc-900">
                  {formatarMoeda(
                    limiteSuperior,
                  )}
                </p>
              </div>
            </div>

            <p className="mt-3 text-[10px] leading-4 text-zinc-500">
              A faixa é complementar e somente é apresentada quando seus percentuais forem definidos de forma consciente para a avaliação. Ela não altera o valor de mercado adotado na conclusão.
            </p>
          </div>
        ) : null}
      </SecaoLaudo>
    </>
  );
}
