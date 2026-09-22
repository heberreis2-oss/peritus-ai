"use client";

import {
  useActionState,
  useMemo,
  useState,
} from "react";

import {
  salvarMetodoInvolutivo,
  type MetodoInvolutivoActionState,
} from "@/actions/metodoInvolutivo";

import {
  calcularMetodoInvolutivo,
} from "@/lib/calculos/metodoInvolutivo";

type PesquisaInvolutivoOption = {
  id: string;
  codigo: string;
  titulo: string;
  tipologia: string | null;
  quantidadeElementos: number;
  valorUnitarioReferencia: number | null;
};

type CalculoInvolutivoInitialData = {
  pesquisaMercadoId: string;
  areaComercializavel: string;
  valorUnitarioReferencia: string;
  receitaGeralVendas: string;
  custosUrbanizacao: string;
  custosConstrucao: string;
  despesasAdicionais: string;
  lucroEmpreendedor: string;
  valorAdotado: string;
  observacoes: string;
};

type FormularioMetodoInvolutivoProps = {
  avaliacaoId: string;

  pesquisas?: PesquisaInvolutivoOption[];

  initialData?: CalculoInvolutivoInitialData;
};

const estadoInicial: MetodoInvolutivoActionState = {
  sucesso: false,
  mensagem: "",
};

function converterNumero(
  valor: string,
): number | null {
  const texto = valor
    .trim()
    .replace(/\s/g, "");

  if (!texto) {
    return null;
  }

  const possuiVirgula =
    texto.includes(",");

  const possuiPonto =
    texto.includes(".");

  let normalizado = texto;

  if (
    possuiVirgula &&
    possuiPonto
  ) {
    const ultimaVirgula =
      texto.lastIndexOf(",");

    const ultimoPonto =
      texto.lastIndexOf(".");

    normalizado =
      ultimaVirgula >
      ultimoPonto
        ? texto
            .replace(/\./g, "")
            .replace(",", ".")
        : texto.replace(/,/g, "");
  } else if (possuiVirgula) {
    normalizado =
      texto.replace(",", ".");
  } else if (possuiPonto) {
    const partes =
      texto.split(".");

    const pareceMilhar =
      partes.length > 1 &&
      partes
        .slice(1)
        .every(
          (parte) =>
            parte.length === 3,
        );

    if (pareceMilhar) {
      normalizado =
        texto.replace(/\./g, "");
    }
  }

  const numero =
    Number(normalizado);

  return Number.isFinite(numero)
    ? numero
    : null;
}

function formatarMoeda(
  valor: number | null,
) {
  if (
    valor === null ||
    !Number.isFinite(valor)
  ) {
    return "—";
  }

  return new Intl.NumberFormat(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
    },
  ).format(valor);
}

function formatarDecimalInput(
  valor: number | null,
  casas = 2,
) {
  if (
    valor === null ||
    !Number.isFinite(valor)
  ) {
    return "";
  }

  return valor.toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits:
        casas,
      maximumFractionDigits:
        casas,
    },
  );
}

export default function FormularioMetodoInvolutivo({
  avaliacaoId,
  pesquisas = [],
  initialData,
}: FormularioMetodoInvolutivoProps) {
  const [
    pesquisaMercadoId,
    setPesquisaMercadoId,
  ] = useState(
    initialData?.pesquisaMercadoId ??
      "",
  );

  const [
    areaComercializavel,
    setAreaComercializavel,
  ] = useState(
    initialData?.areaComercializavel ??
      "",
  );

  const [
    valorUnitarioReferencia,
    setValorUnitarioReferencia,
  ] = useState(
    initialData
      ?.valorUnitarioReferencia ??
      "",
  );

  const [
    custosUrbanizacao,
    setCustosUrbanizacao,
  ] = useState(
    initialData?.custosUrbanizacao ??
      "",
  );

  const [
    custosConstrucao,
    setCustosConstrucao,
  ] = useState(
    initialData?.custosConstrucao ??
      "",
  );

  const [
    despesasAdicionais,
    setDespesasAdicionais,
  ] = useState(
    initialData?.despesasAdicionais ??
      "",
  );

  const [
    lucroEmpreendedor,
    setLucroEmpreendedor,
  ] = useState(
    initialData?.lucroEmpreendedor ||
      "0,2000",
  );

  const [
    valorAdotado,
    setValorAdotado,
  ] = useState(
    initialData?.valorAdotado ??
      "",
  );

  const [
    observacoes,
    setObservacoes,
  ] = useState(
    initialData?.observacoes ??
      "",
  );

  const [
    mostrarMemoria,
    setMostrarMemoria,
  ] = useState(false);

  const pesquisaSelecionada =
    useMemo(
      () =>
        pesquisas.find(
          (pesquisa) =>
            pesquisa.id ===
            pesquisaMercadoId,
        ) ?? null,
      [
        pesquisaMercadoId,
        pesquisas,
      ],
    );

  const action =
    salvarMetodoInvolutivo.bind(
      null,
      avaliacaoId,
    );

  const [
    estado,
    formAction,
    pendente,
  ] = useActionState(
    action,
    estadoInicial,
  );

  function alterarPesquisa(
    novoId: string,
  ) {
    setPesquisaMercadoId(
      novoId,
    );

    const pesquisa =
      pesquisas.find(
        (item) =>
          item.id ===
          novoId,
      );

    if (
      pesquisa?.valorUnitarioReferencia !==
        null &&
      pesquisa?.valorUnitarioReferencia !==
        undefined
    ) {
      setValorUnitarioReferencia(
        formatarDecimalInput(
          pesquisa.valorUnitarioReferencia,
        ),
      );
    }
  }

  const receitaGeralVendas =
    useMemo(() => {
      const area =
        converterNumero(
          areaComercializavel,
        );

      const unitario =
        converterNumero(
          valorUnitarioReferencia,
        );

      if (
        area === null ||
        unitario === null ||
        area <= 0 ||
        unitario <= 0
      ) {
        return null;
      }

      return (
        Math.round(
          (area *
            unitario +
            Number.EPSILON) *
            100,
        ) / 100
      );
    }, [
      areaComercializavel,
      valorUnitarioReferencia,
    ]);

  const resultado =
    useMemo(() => {
      const urbanizacao =
        converterNumero(
          custosUrbanizacao,
        );

      const construcao =
        converterNumero(
          custosConstrucao,
        );

      const despesas =
        converterNumero(
          despesasAdicionais,
        );

      const lucro =
        converterNumero(
          lucroEmpreendedor,
        );

      const adotado =
        converterNumero(
          valorAdotado,
        );

      if (
        receitaGeralVendas ===
          null ||
        urbanizacao === null ||
        construcao === null ||
        despesas === null ||
        lucro === null
      ) {
        return null;
      }

      return calcularMetodoInvolutivo({
        receitaGeralVendas,

        custosUrbanizacao:
          urbanizacao,

        custosConstrucao:
          construcao,

        despesasAdicionais:
          despesas,

        lucroEmpreendedor:
          lucro,

        valorAdotado:
          adotado,
      });
    }, [
      receitaGeralVendas,
      custosUrbanizacao,
      custosConstrucao,
      despesasAdicionais,
      lucroEmpreendedor,
      valorAdotado,
    ]);

  return (
    <section className="mt-6 overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
      <div className="border-b border-emerald-100 bg-emerald-50 px-6 py-5">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-700">
          Método selecionado
        </p>

        <h3 className="mt-2 text-2xl font-bold text-slate-950">
          Método Involutivo
        </h3>

        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-700">
          O valor residual do terreno
          será calculado a partir da
          receita de comercialização do
          empreendimento hipotético,
          deduzindo custos, despesas e
          lucro do empreendedor.
        </p>
      </div>

      <form
        action={formAction}
        className="space-y-6 p-6"
      >
        <section className="rounded-xl border border-violet-200 bg-violet-50/50 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
            Base de comercialização
          </p>

          <h4 className="mt-2 text-lg font-bold text-slate-950">
            Formação da Receita Geral
            de Vendas
          </h4>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Selecione a pesquisa de
            mercado utilizada para
            fundamentar o produto
            imobiliário e informe a
            área total
            comercializável do
            empreendimento hipotético.
          </p>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="pesquisaMercadoId"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Pesquisa de mercado*
              </label>

              <select
                id="pesquisaMercadoId"
                name="pesquisaMercadoId"
                required
                value={
                  pesquisaMercadoId
                }
                onChange={(event) =>
                  alterarPesquisa(
                    event.target.value,
                  )
                }
                className="h-13 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">
                  Selecione a pesquisa
                </option>

                {pesquisas.map(
                  (pesquisa) => (
                    <option
                      key={
                        pesquisa.id
                      }
                      value={
                        pesquisa.id
                      }
                    >
                      {
                        pesquisa.codigo
                      }{" "}
                      —{" "}
                      {
                        pesquisa.titulo
                      }
                    </option>
                  ),
                )}
              </select>

              {pesquisas.length ===
              0 ? (
                <p className="mt-2 text-xs font-medium text-amber-700">
                  Nenhuma pesquisa
                  concluída está
                  disponível para esta
                  avaliação.
                </p>
              ) : null}

              {pesquisaSelecionada ? (
                <div className="mt-3 rounded-lg border border-violet-200 bg-white px-4 py-3 text-sm">
                  <p className="font-semibold text-slate-900">
                    {
                      pesquisaSelecionada.titulo
                    }
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Produto:{" "}
                    {pesquisaSelecionada.tipologia ??
                      "não informado"}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Elementos válidos:{" "}
                    {
                      pesquisaSelecionada.quantidadeElementos
                    }
                  </p>
                </div>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="valorUnitarioReferencia"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Valor unitário de
                referência (R$/m²)*
              </label>

              <input
                id="valorUnitarioReferencia"
                name="valorUnitarioReferencia"
                type="text"
                inputMode="decimal"
                required
                value={
                  valorUnitarioReferencia
                }
                onChange={(event) =>
                  setValorUnitarioReferencia(
                    event.target.value,
                  )
                }
                placeholder="Ex.: 4.000,00"
                className="h-13 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Ao selecionar uma
                pesquisa, o sistema
                sugere automaticamente
                o valor unitário médio
                dos elementos válidos.
                O perito pode ajustar
                este valor com
                justificativa técnica.
              </p>
            </div>

            <div>
              <label
                htmlFor="areaComercializavel"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Área comercializável
                total (m²)*
              </label>

              <input
                id="areaComercializavel"
                name="areaComercializavel"
                type="text"
                inputMode="decimal"
                required
                value={
                  areaComercializavel
                }
                onChange={(event) =>
                  setAreaComercializavel(
                    event.target.value,
                  )
                }
                placeholder="Ex.: 850,00"
                className="h-13 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Informe a soma das
                áreas efetivamente
                comercializáveis do
                empreendimento
                hipotético.
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                Receita Geral de
                Vendas — VGV
              </p>

              <p className="mt-2 text-2xl font-bold text-emerald-800">
                {formatarMoeda(
                  receitaGeralVendas,
                )}
              </p>

              <p className="mt-2 text-xs leading-5 text-emerald-800">
                Área comercializável ×
                valor unitário de
                referência.
              </p>

              {receitaGeralVendas !==
              null ? (
                <input
                  type="hidden"
                  name="receitaGeralVendas"
                  value={
                    receitaGeralVendas
                  }
                />
              ) : null}
            </div>
          </div>
        </section>

        <section>
          <h4 className="text-lg font-bold text-slate-950">
            Custos e premissas do
            empreendimento
          </h4>

          <div className="mt-5 grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="custosUrbanizacao"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Custos de urbanização
                (R$)*
              </label>

              <input
                id="custosUrbanizacao"
                name="custosUrbanizacao"
                type="text"
                inputMode="decimal"
                required
                value={
                  custosUrbanizacao
                }
                onChange={(event) =>
                  setCustosUrbanizacao(
                    event.target.value,
                  )
                }
                placeholder="Ex.: 150.000,00"
                className="h-13 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="custosConstrucao"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Custos de construção
                (R$)*
              </label>

              <input
                id="custosConstrucao"
                name="custosConstrucao"
                type="text"
                inputMode="decimal"
                required
                value={
                  custosConstrucao
                }
                onChange={(event) =>
                  setCustosConstrucao(
                    event.target.value,
                  )
                }
                placeholder="Ex.: 600.000,00"
                className="h-13 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="despesasAdicionais"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Despesas adicionais
                (R$)*
              </label>

              <input
                id="despesasAdicionais"
                name="despesasAdicionais"
                type="text"
                inputMode="decimal"
                required
                value={
                  despesasAdicionais
                }
                onChange={(event) =>
                  setDespesasAdicionais(
                    event.target.value,
                  )
                }
                placeholder="Ex.: 100.000,00"
                className="h-13 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="lucroEmpreendedor"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Taxa de lucro do
                empreendedor*
              </label>

              <input
                id="lucroEmpreendedor"
                name="lucroEmpreendedor"
                type="text"
                inputMode="decimal"
                required
                value={
                  lucroEmpreendedor
                }
                onChange={(event) =>
                  setLucroEmpreendedor(
                    event.target.value,
                  )
                }
                placeholder="Ex.: 0,2000"
                className="h-13 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Exemplo: 0,2000
                corresponde a 20%.
              </p>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="valorAdotado"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Valor adotado
                (opcional)
              </label>

              <input
                id="valorAdotado"
                name="valorAdotado"
                type="text"
                inputMode="decimal"
                value={
                  valorAdotado
                }
                onChange={(event) =>
                  setValorAdotado(
                    event.target.value,
                  )
                }
                placeholder="Deixe vazio para usar o valor residual calculado"
                className="h-13 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <div>
          <label
            htmlFor="observacoes"
            className="mb-2 block text-sm font-medium text-slate-800"
          >
            Observações técnicas
          </label>

          <textarea
            id="observacoes"
            name="observacoes"
            rows={5}
            value={
              observacoes
            }
            onChange={(event) =>
              setObservacoes(
                event.target.value,
              )
            }
            placeholder="Registre as premissas do empreendimento, origem da área comercializável, critério de adoção do valor unitário, fontes de custos e demais justificativas."
            className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {resultado && (
          <div
            className={`rounded-xl border p-5 ${
              resultado.calculado
                ? "border-emerald-200 bg-emerald-50/40"
                : "border-red-200 bg-red-50"
            }`}
          >
            {resultado.calculado ? (
              <>
                <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr_1fr]">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
                      Valor residual
                      calculado
                    </p>

                    <p className="mt-2 text-3xl font-bold text-emerald-700">
                      {formatarMoeda(
                        resultado.valorCalculado,
                      )}
                    </p>

                    {valorAdotado.trim() && (
                      <div className="mt-4">
                        <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                          Valor adotado
                        </p>

                        <p className="mt-1 text-lg font-bold text-slate-950">
                          {formatarMoeda(
                            resultado.valorAdotado,
                          )}
                        </p>
                      </div>
                    )}
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Custos totais
                    </p>

                    <p className="mt-2 font-bold text-slate-950">
                      {formatarMoeda(
                        resultado.custosTotais,
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Lucro do
                      empreendedor
                    </p>

                    <p className="mt-2 font-bold text-slate-950">
                      {formatarMoeda(
                        resultado.valorLucroEmpreendedor,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-200 pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      setMostrarMemoria(
                        (valor) =>
                          !valor,
                      )
                    }
                    className="text-sm font-semibold text-blue-700 hover:text-blue-900"
                  >
                    {mostrarMemoria
                      ? "▼ Ocultar memória de cálculo"
                      : "▶ Ver memória de cálculo"}
                  </button>

                  {mostrarMemoria && (
                    <div className="mt-4 space-y-5 rounded-lg bg-white p-4 text-sm text-slate-700">
                      <div>
                        <p className="font-semibold text-slate-950">
                          Formação do VGV
                        </p>

                        <p className="mt-1">
                          VGV = Área
                          comercializável ×
                          Valor unitário de
                          referência
                        </p>

                        <p className="mt-1 font-mono text-xs">
                          {
                            areaComercializavel
                          }{" "}
                          m² × R${" "}
                          {
                            valorUnitarioReferencia
                          }
                          /m² ={" "}
                          {formatarMoeda(
                            receitaGeralVendas,
                          )}
                        </p>
                      </div>

                      <div>
                        <p className="font-semibold text-slate-950">
                          Custos totais
                        </p>

                        <p className="mt-1">
                          {
                            resultado
                              .memoriaCalculo
                              .formulaCustosTotais
                          }
                        </p>

                        <p className="mt-1 font-mono text-xs">
                          {
                            resultado
                              .memoriaCalculo
                              .expressaoCustosTotais
                          }
                        </p>
                      </div>

                      <div>
                        <p className="font-semibold text-slate-950">
                          Lucro do
                          empreendedor
                        </p>

                        <p className="mt-1">
                          {
                            resultado
                              .memoriaCalculo
                              .formulaLucro
                          }
                        </p>

                        <p className="mt-1 font-mono text-xs">
                          {
                            resultado
                              .memoriaCalculo
                              .expressaoLucro
                          }
                        </p>
                      </div>

                      <div>
                        <p className="font-semibold text-slate-950">
                          Valor residual do
                          terreno
                        </p>

                        <p className="mt-1">
                          {
                            resultado
                              .memoriaCalculo
                              .formulaValorTerreno
                          }
                        </p>

                        <p className="mt-1 font-mono text-xs">
                          {
                            resultado
                              .memoriaCalculo
                              .expressaoValorTerreno
                          }
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div>
                <p className="font-semibold text-red-800">
                  Não foi possível
                  calcular
                </p>

                <p className="mt-1 text-sm text-red-700">
                  {
                    resultado.motivoNaoCalculado
                  }
                </p>
              </div>
            )}
          </div>
        )}

        {estado.mensagem && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm font-medium ${
              estado.sucesso
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {estado.mensagem}
          </div>
        )}

        <div className="flex justify-end border-t border-slate-200 pt-5">
          <button
            type="submit"
            disabled={
              pendente ||
              pesquisas.length === 0
            }
            className="inline-flex min-h-12 items-center justify-center rounded-lg bg-emerald-700 px-6 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {pendente
              ? "Calculando e salvando..."
              : "Calcular e salvar Método Involutivo"}
          </button>
        </div>
      </form>
    </section>
  );
}