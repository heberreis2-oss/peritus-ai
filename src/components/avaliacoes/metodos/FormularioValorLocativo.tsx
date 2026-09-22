"use client";

import {
  useActionState,
  useMemo,
  useState,
} from "react";

import {
  salvarValorLocativo,
  type ValorLocativoActionState,
} from "@/app/avaliacoes/[id]/valor-locativo/actions";

import {
  calcularValorLocativo,
} from "@/lib/calculos/valorLocativo";

type PesquisaLocacaoOption = {
  id: string;
  codigo: string;
  titulo: string;
  tipologia: string | null;
  quantidadeElementos: number;
  valorUnitarioReferencia: number | null;
};

type CalculoValorLocativoInitialData = {
  pesquisaMercadoId: string;
  areaAdotada: string;
  valorUnitarioReferencia: string;
  valorLocativoCalculado: string;
  valorAdotado: string;
  justificativaAreaAdotada: string;
  observacoes: string;
};

type FormularioValorLocativoProps = {
  avaliacaoId: string;

  pesquisas?: PesquisaLocacaoOption[];

  initialData?: CalculoValorLocativoInitialData;

  areaPrivativaCadastrada?: string;
};

const estadoInicial: ValorLocativoActionState = {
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

export default function FormularioValorLocativo({
  avaliacaoId,
  pesquisas = [],
  initialData,
  areaPrivativaCadastrada = "",
}: FormularioValorLocativoProps) {
  const [
    pesquisaMercadoId,
    setPesquisaMercadoId,
  ] = useState(
    initialData?.pesquisaMercadoId ??
      "",
  );

  const [
    areaAdotada,
    setAreaAdotada,
  ] = useState(
    initialData?.areaAdotada ||
      areaPrivativaCadastrada ||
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
    valorAdotado,
    setValorAdotado,
  ] = useState(
    initialData?.valorAdotado ??
      "",
  );

  const [
    justificativaAreaAdotada,
    setJustificativaAreaAdotada,
  ] = useState(
    initialData
      ?.justificativaAreaAdotada ||
      (
        areaPrivativaCadastrada
          ? `Adotada a área privativa de ${areaPrivativaCadastrada} m² cadastrada para o imóvel avaliando, por representar a área considerada na comparação com os elementos da pesquisa de mercado.`
          : ""
      ),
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
    salvarValorLocativo.bind(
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

  function montarObservacaoAutomatica(
    pesquisa: PesquisaLocacaoOption | null,
    valorUnitario: number | null,
  ) {
    if (
      !pesquisa ||
      valorUnitario === null
    ) {
      return "";
    }

    const descricaoElementos =
      pesquisa.quantidadeElementos === 1
        ? "1 elemento válido"
        : `${pesquisa.quantidadeElementos} elementos válidos`;

    return `Valor locativo determinado pelo Método Comparativo Direto de Dados de Mercado, com base na pesquisa ${pesquisa.codigo} — ${pesquisa.titulo}, composta por ${descricaoElementos}, adotando-se o valor unitário de referência de R$ ${formatarDecimalInput(
      valorUnitario,
    )}/m²/mês.`;
  }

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
      pesquisa
        ?.valorUnitarioReferencia !==
        null &&
      pesquisa
        ?.valorUnitarioReferencia !==
        undefined
    ) {
      setValorUnitarioReferencia(
        formatarDecimalInput(
          pesquisa
            .valorUnitarioReferencia,
        ),
      );

      if (!observacoes.trim()) {
        setObservacoes(
          montarObservacaoAutomatica(
            pesquisa,
            pesquisa.valorUnitarioReferencia,
          ),
        );
      }
    }
  }

  const resultado =
    useMemo(() => {
      const area =
        converterNumero(
          areaAdotada,
        );

      const unitario =
        converterNumero(
          valorUnitarioReferencia,
        );

      const adotado =
        converterNumero(
          valorAdotado,
        );

      if (
        area === null ||
        unitario === null
      ) {
        return null;
      }

      return calcularValorLocativo({
        areaAdotada:
          area,

        valorUnitarioReferencia:
          unitario,

        valorAdotado:
          adotado,
      });
    }, [
      areaAdotada,
      valorUnitarioReferencia,
      valorAdotado,
    ]);

  return (
    <section className="mt-6 overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
      <div className="border-b border-emerald-100 bg-emerald-50 px-6 py-5">
        <p className="text-xs font-bold uppercase tracking-[0.22em] text-emerald-700">
          Avaliação de locação
        </p>

        <h3 className="mt-2 text-2xl font-bold text-slate-950">
          Valor Locativo
        </h3>

        <p className="mt-2 max-w-4xl text-sm leading-6 text-slate-700">
          O valor locativo mensal será
          determinado a partir da
          pesquisa de imóveis
          comparáveis para locação,
          utilizando o valor unitário
          de referência e a área
          adotada do imóvel avaliando.
        </p>
      </div>

      <form
        action={formAction}
        className="space-y-6 p-6"
      >
        <section className="rounded-xl border border-violet-200 bg-violet-50/50 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
            Pesquisa de mercado
          </p>

          <h4 className="mt-2 text-lg font-bold text-slate-950">
            Formação do valor locativo
          </h4>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Selecione a pesquisa de
            mercado de locação utilizada
            e informe a área adotada do
            imóvel avaliando.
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
                  Nenhuma pesquisa de
                  locação concluída está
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
                    Tipologia:{" "}
                    {pesquisaSelecionada.tipologia ??
                      "não informada"}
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
                Valor unitário locativo
                de referência
                (R$/m²/mês)*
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
                placeholder="Ex.: 35,00"
                className="h-13 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Ao selecionar uma
                pesquisa, o PERITUS
                sugere o valor unitário
                obtido a partir dos
                elementos válidos da
                pesquisa de locação.
              </p>
            </div>

            <div>
              <label
                htmlFor="areaAdotada"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Área adotada (m²)*
              </label>

              <input
                id="areaAdotada"
                name="areaAdotada"
                type="text"
                inputMode="decimal"
                required
                value={
                  areaAdotada
                }
                onChange={(event) =>
                  setAreaAdotada(
                    event.target.value,
                  )
                }
                placeholder="Ex.: 395,00"
                className="h-13 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Utilize a área adequada
                à tipologia do imóvel,
                normalmente a área
                efetivamente considerada
                na comparação de mercado.
              </p>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                Valor locativo mensal
              </p>

              <p className="mt-2 text-2xl font-bold text-emerald-800">
                {formatarMoeda(
                  resultado?.calculado
                    ? resultado
                        .valorLocativoCalculado
                    : null,
                )}
              </p>

              <p className="mt-2 text-xs leading-5 text-emerald-800">
                Área adotada × valor
                unitário locativo de
                referência.
              </p>
            </div>
          </div>
        </section>

        <section>
          <h4 className="text-lg font-bold text-slate-950">
            Critérios de adoção
          </h4>

          <div className="mt-5 grid gap-5">
            <div>
              <label
                htmlFor="justificativaAreaAdotada"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Justificativa da área
                adotada
              </label>

              <textarea
                id="justificativaAreaAdotada"
                name="justificativaAreaAdotada"
                rows={3}
                value={
                  justificativaAreaAdotada
                }
                onChange={(event) =>
                  setJustificativaAreaAdotada(
                    event.target.value,
                  )
                }
                placeholder="Informe o critério utilizado para definição da área adotada, quando necessário."
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="valorAdotado"
                className="mb-2 block text-sm font-medium text-slate-800"
              >
                Valor locativo adotado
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
                placeholder="Deixe vazio para utilizar o valor locativo calculado"
                className="h-13 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Caso seja adotado valor
                diferente do calculado,
                registre a justificativa
                nas observações técnicas.
              </p>
            </div>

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
                placeholder="Registre critérios da pesquisa, tratamento das amostras, justificativas e demais observações técnicas."
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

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
                <div className="grid gap-5 md:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-[0.18em] text-slate-500">
                      Valor locativo
                      calculado
                    </p>

                    <p className="mt-2 text-3xl font-bold text-emerald-700">
                      {formatarMoeda(
                        resultado
                          .valorLocativoCalculado,
                      )}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      valor mensal
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                      Valor adotado
                    </p>

                    <p className="mt-2 text-xl font-bold text-slate-950">
                      {formatarMoeda(
                        resultado
                          .valorAdotado,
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
                    <div className="mt-4 rounded-lg bg-white p-4 text-sm text-slate-700">
                      <p className="font-semibold text-slate-950">
                        Determinação do
                        valor locativo
                      </p>

                      <p className="mt-2">
                        {
                          resultado
                            .memoriaCalculo
                            .formula
                        }
                      </p>

                      <p className="mt-2 font-mono text-xs">
                        {
                          resultado
                            .memoriaCalculo
                            .expressao
                        }
                      </p>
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
                    resultado
                      .motivoNaoCalculado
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
              : "Calcular e salvar Valor Locativo"}
          </button>
        </div>
      </form>
    </section>
  );
}