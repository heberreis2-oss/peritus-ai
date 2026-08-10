"use client";

import {
  salvarMetodoEvolutivo,
  type MetodoEvolutivoActionState,
} from "@/actions/metodoEvolutivo";

import FormField from "@/components/ui/FormField";
import TextArea from "@/components/ui/TextArea";
import TextInput from "@/components/ui/TextInput";

import {
  useActionState,
  useMemo,
  useState,
} from "react";

export type PesquisaEvolutivoOption = {
  id: string;
  codigo: string;
  titulo: string;
  tipologia: string | null;
  quantidadeElementos: number;
  valorUnitarioReferencia: number | null;
};

export type CalculoEvolutivoInitialData = {
  /*
   * Campos novos.
   *
   * Estão opcionais temporariamente para
   * manter compatibilidade com avaliações
   * Evolutivas gravadas antes da integração
   * com Pesquisa de Mercado.
   */
  pesquisaMercadoId?: string;
  valorUnitarioTerreno?: string;
  areaTerrenoAdotada?: string;

  /*
   * Campo antigo mantido no tipo porque
   * cálculos existentes podem possuir
   * valorTerreno salvo.
   */
  valorTerreno: string;

  areaConstruida: string;
  custoUnitario: string;
  fatorDepreciacao: string;
  fatorComercializacao: string;
  valorAdotado: string;
  observacoes: string;
  justificativaAreaAdotada: string;
};

type FormularioMetodoEvolutivoProps = {
  avaliacaoId: string;

  initialData?: CalculoEvolutivoInitialData;

  pesquisas?: PesquisaEvolutivoOption[];

  areaTerrenoCadastrada?: string;

  areaConstruidaCadastrada?: string;
};

type CamposEvolutivo = {
  areaConstruida: string;
  custoUnitario: string;
  fatorDepreciacao: string;
  fatorComercializacao: string;
  valorAdotado: string;
  observacoes: string;
  justificativaAreaAdotada: string;
};

const estadoInicialAction: MetodoEvolutivoActionState = {
  sucesso: false,
  mensagem: "",
};

const camposIniciais: CamposEvolutivo = {
  areaConstruida: "",
  custoUnitario: "",
  fatorDepreciacao: "1,0000",
  fatorComercializacao: "1,0000",
  valorAdotado: "",
  observacoes: "",
  justificativaAreaAdotada: "",
};

function converterNumero(
  valor:
    | string
    | null
    | undefined,
): number | null {
  const texto = (
    valor ?? ""
  )
    .trim()
    .replace(/\s/g, "");

  if (!texto) {
    return null;
  }

  const possuiVirgula =
    texto.includes(",");

  const possuiPonto =
    texto.includes(".");

  let normalizado =
    texto;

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

function formatarNumero(
  valor: number | null,
  casas = 2,
) {
  if (
    valor === null ||
    !Number.isFinite(valor)
  ) {
    return "—";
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

function arredondarDuasCasas(
  valor: number,
) {
  return (
    Math.round(
      (valor +
        Number.EPSILON) *
        100,
    ) / 100
  );
}

export default function FormularioMetodoEvolutivo({
  avaliacaoId,
  initialData,
  pesquisas = [],
  areaTerrenoCadastrada = "",
  areaConstruidaCadastrada = "",
}: FormularioMetodoEvolutivoProps) {
  /*
   * =========================================================
   * PESQUISA DE MERCADO
   * =========================================================
   */

  const [
    pesquisaMercadoId,
    setPesquisaMercadoId,
  ] = useState(
    initialData?.pesquisaMercadoId ??
      "",
  );

  /*
   * =========================================================
   * CAMPOS DO MÉTODO
   * =========================================================
   */

  const [
    campos,
    setCampos,
  ] =
    useState<CamposEvolutivo>(
      () => ({
        ...camposIniciais,

        areaConstruida:
          initialData
            ?.areaConstruida ||
          areaConstruidaCadastrada ||
          "",

        custoUnitario:
          initialData
            ?.custoUnitario ??
          "",

        fatorDepreciacao:
          initialData
            ?.fatorDepreciacao ||
          "1,0000",

        fatorComercializacao:
          initialData
            ?.fatorComercializacao ||
          "1,0000",

        valorAdotado:
          initialData
            ?.valorAdotado ??
          "",

        observacoes:
          initialData
            ?.observacoes ??
          "",

        justificativaAreaAdotada:
          initialData
            ?.justificativaAreaAdotada ??
          "",
      }),
    );

  const action =
    salvarMetodoEvolutivo.bind(
      null,
      avaliacaoId,
    );

  const [
    estado,
    formAction,
    pendente,
  ] = useActionState(
    action,
    estadoInicialAction,
  );

  /*
   * =========================================================
   * PESQUISA SELECIONADA
   * =========================================================
   */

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

  const valorUnitarioTerreno =
    pesquisaSelecionada
      ?.valorUnitarioReferencia ??
    null;

  /*
   * =========================================================
   * ÁREA DO TERRENO
   * =========================================================
   */

  const areaTerrenoNumero =
    converterNumero(
      areaTerrenoCadastrada,
    );

  const valorTerreno =
    useMemo(() => {
      if (
        areaTerrenoNumero ===
          null ||
        areaTerrenoNumero <= 0 ||
        valorUnitarioTerreno ===
          null ||
        valorUnitarioTerreno <= 0
      ) {
        return null;
      }

      return arredondarDuasCasas(
        areaTerrenoNumero *
          valorUnitarioTerreno,
      );
    }, [
      areaTerrenoNumero,
      valorUnitarioTerreno,
    ]);

  /*
   * =========================================================
   * ÁREA CONSTRUÍDA
   * =========================================================
   */

  const areaConstruidaCadastradaNumero =
    converterNumero(
      areaConstruidaCadastrada,
    );

  const areaConstruidaAdotadaNumero =
    converterNumero(
      campos.areaConstruida,
    );

  const areaFoiAlterada =
    areaConstruidaCadastradaNumero !==
      null &&
    areaConstruidaAdotadaNumero !==
      null &&
    Math.abs(
      areaConstruidaCadastradaNumero -
        areaConstruidaAdotadaNumero,
    ) > 0.0001;

  /*
   * =========================================================
   * VALIDAÇÃO VISUAL
   * =========================================================
   */

  const pesquisaValida =
    Boolean(
      pesquisaMercadoId &&
        pesquisaSelecionada &&
        pesquisaSelecionada
          .quantidadeElementos >
          0 &&
        valorUnitarioTerreno !==
          null &&
        valorUnitarioTerreno > 0,
    );

  const terrenoValido =
    areaTerrenoNumero !==
      null &&
    areaTerrenoNumero > 0;

  const justificativaValida =
    !areaFoiAlterada ||
    campos
      .justificativaAreaAdotada
      .trim().length > 0;

  const formularioPodeSerSalvo =
    pesquisaValida &&
    terrenoValido &&
    justificativaValida;

  /*
   * =========================================================
   * PRÉVIA DO CÁLCULO
   * =========================================================
   */

  const previa =
    useMemo(() => {
      const areaConstruida =
        converterNumero(
          campos.areaConstruida,
        );

      const custoUnitario =
        converterNumero(
          campos.custoUnitario,
        );

      const fatorDepreciacao =
        converterNumero(
          campos.fatorDepreciacao,
        );

      const fatorComercializacao =
        converterNumero(
          campos.fatorComercializacao,
        );

      if (
        valorTerreno === null ||
        areaConstruida === null ||
        custoUnitario === null ||
        fatorDepreciacao ===
          null ||
        fatorComercializacao ===
          null ||
        valorTerreno < 0 ||
        areaConstruida <= 0 ||
        custoUnitario <= 0 ||
        fatorDepreciacao < 0 ||
        fatorDepreciacao > 1 ||
        fatorComercializacao <=
          0
      ) {
        return {
          valorTerreno,

          areaTerreno:
            areaTerrenoNumero,

          valorUnitarioTerreno,

          areaConstruida,

          custoUnitario,

          fatorDepreciacao,

          fatorComercializacao,

          custoReproducao:
            null,

          valorBenfeitorias:
            null,

          subtotal:
            null,

          valorCalculado:
            null,
        };
      }

      const custoReproducao =
        arredondarDuasCasas(
          areaConstruida *
            custoUnitario,
        );

      const valorBenfeitorias =
        arredondarDuasCasas(
          custoReproducao *
            fatorDepreciacao,
        );

      const subtotal =
        arredondarDuasCasas(
          valorTerreno +
            valorBenfeitorias,
        );

      const valorCalculado =
        arredondarDuasCasas(
          subtotal *
            fatorComercializacao,
        );

      return {
        valorTerreno,

        areaTerreno:
          areaTerrenoNumero,

        valorUnitarioTerreno,

        areaConstruida,

        custoUnitario,

        fatorDepreciacao,

        fatorComercializacao,

        custoReproducao,

        valorBenfeitorias,

        subtotal,

        valorCalculado,
      };
    }, [
      campos,
      valorTerreno,
      areaTerrenoNumero,
      valorUnitarioTerreno,
    ]);

  function atualizarCampo(
    campo:
      keyof CamposEvolutivo,
    valor: string,
  ) {
    setCampos(
      (dadosAtuais) => ({
        ...dadosAtuais,

        [campo]:
          valor,
      }),
    );
  }

  return (
    <form
      action={formAction}
      className="mt-6 space-y-6"
    >
      <section className="rounded-xl border border-emerald-200 bg-white p-6 shadow-sm">
        <div className="mb-6">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
            Método selecionado
          </p>

          <h3 className="mt-1 text-xl font-semibold text-slate-900">
            Método Evolutivo
          </h3>

          <p className="mt-2 max-w-5xl text-sm leading-6 text-slate-600">
            O valor do terreno é
            determinado a partir de uma
            Pesquisa de Mercado concluída.
            A área do terreno e a área
            construída são herdadas do
            cadastro do imóvel.
          </p>
        </div>

        {estado.mensagem ? (
          <div
            role={
              estado.sucesso
                ? "status"
                : "alert"
            }
            className={
              estado.sucesso
                ? "mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
                : "mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            }
          >
            {estado.mensagem}
          </div>
        ) : null}

        {/*
         * =====================================================
         * VALOR DO TERRENO
         * =====================================================
         */}

        <section className="mb-6 rounded-xl border border-violet-200 bg-violet-50/40 p-5">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
            Valor do terreno
          </p>

          <h4 className="mt-2 text-lg font-bold text-slate-950">
            Pesquisa de Mercado
          </h4>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Selecione uma pesquisa
            concluída. O PERITUS utilizará
            a média dos valores
            homogeneizados válidos como
            referência unitária do terreno.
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
                onChange={(
                  event,
                ) =>
                  setPesquisaMercadoId(
                    event.target
                      .value,
                  )
                }
                className="min-h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-base text-slate-950 outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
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
                  concluída com valores
                  homogeneizados está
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

            <div className="rounded-xl border border-violet-200 bg-white p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-700">
                Valor unitário de
                referência
              </p>

              <p className="mt-2 text-2xl font-bold text-slate-950">
                {valorUnitarioTerreno !==
                null
                  ? `${formatarMoeda(
                      valorUnitarioTerreno,
                    )}/m²`
                  : "—"}
              </p>

              <p className="mt-2 text-xs leading-5 text-slate-500">
                Média dos valores
                homogeneizados válidos da
                pesquisa selecionada.
              </p>
            </div>

            <div className="rounded-xl border border-blue-200 bg-blue-50 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
                Dado herdado do imóvel
              </p>

              <p className="mt-2 text-sm text-blue-900">
                Área do terreno cadastrada
              </p>

              <p className="mt-1 text-2xl font-bold text-blue-950">
                {areaTerrenoNumero !==
                null
                  ? `${formatarNumero(
                      areaTerrenoNumero,
                    )} m²`
                  : "Não informada"}
              </p>

              {areaTerrenoNumero ===
              null ? (
                <p className="mt-2 text-xs font-medium text-red-700">
                  Cadastre a área do
                  terreno no imóvel antes
                  de utilizar o Método
                  Evolutivo.
                </p>
              ) : (
                <p className="mt-2 text-xs leading-5 text-blue-800">
                  Este valor é utilizado
                  automaticamente no
                  cálculo do terreno.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">
                Valor calculado do terreno
              </p>

              <p className="mt-2 text-2xl font-bold text-emerald-800">
                {formatarMoeda(
                  valorTerreno,
                )}
              </p>

              {valorTerreno !==
              null ? (
                <p className="mt-2 text-xs leading-5 text-emerald-800">
                  {formatarNumero(
                    areaTerrenoNumero,
                  )}{" "}
                  m² ×{" "}
                  {formatarMoeda(
                    valorUnitarioTerreno,
                  )}
                  /m²
                </p>
              ) : (
                <p className="mt-2 text-xs leading-5 text-emerald-800">
                  Selecione uma pesquisa
                  válida para calcular o
                  valor do terreno.
                </p>
              )}
            </div>
          </div>
        </section>

        {/*
         * =====================================================
         * BENFEITORIAS
         * =====================================================
         */}

        <section>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
            Benfeitorias
          </p>

          <h4 className="mt-2 text-lg font-bold text-slate-950">
            Construção
          </h4>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2 rounded-xl border border-blue-200 bg-blue-50 p-4">
              <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
                Dado herdado do imóvel
              </p>

              <div className="mt-2 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-sm text-blue-900">
                    Área construída
                    cadastrada
                  </p>

                  <p className="mt-1 text-xl font-bold text-blue-950">
                    {areaConstruidaCadastradaNumero !==
                    null
                      ? `${formatarNumero(
                          areaConstruidaCadastradaNumero,
                        )} m²`
                      : "Não informada no cadastro do imóvel"}
                  </p>
                </div>

                {areaConstruidaCadastradaNumero !==
                null ? (
                  <p className="text-xs text-blue-800">
                    Este valor é usado
                    automaticamente como
                    base do cálculo.
                  </p>
                ) : null}
              </div>
            </div>

            <FormField
              label="Área adotada no cálculo (m²)"
              htmlFor="areaConstruida"
              required
            >
              <TextInput
                id="areaConstruida"
                name="areaConstruida"
                value={
                  campos.areaConstruida
                }
                onChange={(
                  valor,
                ) =>
                  atualizarCampo(
                    "areaConstruida",
                    valor,
                  )
                }
                placeholder="Ex.: 180,00"
                required
              />

              <p className="mt-2 text-xs leading-5 text-slate-500">
                O PERITUS preenche este
                campo com a área construída
                cadastrada no imóvel.
                Altere somente quando
                houver justificativa
                técnica.
              </p>
            </FormField>

            <FormField
              label="Custo unitário da construção (R$/m²)"
              htmlFor="custoUnitario"
              required
            >
              <TextInput
                id="custoUnitario"
                name="custoUnitario"
                value={
                  campos.custoUnitario
                }
                onChange={(
                  valor,
                ) =>
                  atualizarCampo(
                    "custoUnitario",
                    valor,
                  )
                }
                placeholder="Ex.: 2.850,00"
                required
              />
            </FormField>

            {areaFoiAlterada ? (
              <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <p className="text-sm font-semibold text-amber-950">
                  A área adotada é
                  diferente da área
                  cadastrada no imóvel.
                </p>

                <p className="mt-1 text-xs leading-5 text-amber-800">
                  Cadastro:{" "}
                  {formatarNumero(
                    areaConstruidaCadastradaNumero,
                  )}{" "}
                  m² · Área adotada:{" "}
                  {formatarNumero(
                    areaConstruidaAdotadaNumero,
                  )}{" "}
                  m². Informe a
                  justificativa técnica
                  para manter a
                  divergência.
                </p>

                <div className="mt-4">
                  <FormField
                    label="Justificativa da área adotada"
                    htmlFor="justificativaAreaAdotada"
                    required
                  >
                    <TextArea
                      id="justificativaAreaAdotada"
                      name="justificativaAreaAdotada"
                      value={
                        campos.justificativaAreaAdotada
                      }
                      onChange={(
                        valor,
                      ) =>
                        atualizarCampo(
                          "justificativaAreaAdotada",
                          valor,
                        )
                      }
                      rows={3}
                      placeholder="Ex.: foi considerada somente a área efetivamente vistoriada e mensurada para as benfeitorias avaliadas."
                    />
                  </FormField>
                </div>
              </div>
            ) : null}

            <FormField
              label="Fator de depreciação"
              htmlFor="fatorDepreciacao"
              required
            >
              <TextInput
                id="fatorDepreciacao"
                name="fatorDepreciacao"
                value={
                  campos.fatorDepreciacao
                }
                onChange={(
                  valor,
                ) =>
                  atualizarCampo(
                    "fatorDepreciacao",
                    valor,
                  )
                }
                placeholder="Ex.: 0,8500"
                required
              />
            </FormField>

            <FormField
              label="Fator de comercialização"
              htmlFor="fatorComercializacao"
              required
            >
              <TextInput
                id="fatorComercializacao"
                name="fatorComercializacao"
                value={
                  campos.fatorComercializacao
                }
                onChange={(
                  valor,
                ) =>
                  atualizarCampo(
                    "fatorComercializacao",
                    valor,
                  )
                }
                placeholder="Ex.: 1,0000"
                required
              />
            </FormField>

            <FormField
              label="Valor adotado (opcional)"
              htmlFor="valorAdotado"
            >
              <TextInput
                id="valorAdotado"
                name="valorAdotado"
                value={
                  campos.valorAdotado
                }
                onChange={(
                  valor,
                ) =>
                  atualizarCampo(
                    "valorAdotado",
                    valor,
                  )
                }
                placeholder="Deixe vazio para usar o calculado"
              />
            </FormField>

            <div className="sm:col-span-2">
              <FormField
                label="Observações técnicas"
                htmlFor="observacoesEvolutivo"
              >
                <TextArea
                  id="observacoesEvolutivo"
                  name="observacoes"
                  value={
                    campos.observacoes
                  }
                  onChange={(
                    valor,
                  ) =>
                    atualizarCampo(
                      "observacoes",
                      valor,
                    )
                  }
                  rows={4}
                  placeholder="Registre a fonte do custo unitário, o critério de depreciação, o fator de comercialização e outras justificativas técnicas."
                />
              </FormField>
            </div>
          </div>

          <details className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <summary className="cursor-pointer text-sm font-semibold text-slate-700">
              Ver orientações dos fatores
            </summary>

            <div className="mt-3 grid gap-4 text-sm leading-6 text-slate-600 sm:grid-cols-2">
              <div>
                <p className="font-semibold text-slate-800">
                  Fator de depreciação
                </p>

                <p>
                  1,00 = sem depreciação
                </p>

                <p>
                  0,90 = depreciação de
                  10%
                </p>

                <p>
                  0,80 = depreciação de
                  20%
                </p>
              </div>

              <div>
                <p className="font-semibold text-slate-800">
                  Fator de
                  comercialização
                </p>

                <p>
                  1,00 = sem ajuste de
                  mercado
                </p>

                <p>
                  0,95 = redução de 5%
                </p>

                <p>
                  1,05 = acréscimo de 5%
                </p>
              </div>
            </div>
          </details>
        </section>
      </section>

      {/*
       * =======================================================
       * RESULTADO
       * =======================================================
       */}

      <section className="rounded-xl border border-slate-200 bg-slate-50 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
              Valor calculado do imóvel
            </p>

            <p className="mt-1 text-3xl font-bold text-emerald-800">
              {formatarMoeda(
                previa.valorCalculado,
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm sm:min-w-[430px]">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Terreno
              </p>

              <p className="mt-1 font-semibold text-slate-900">
                {formatarMoeda(
                  previa.valorTerreno,
                )}
              </p>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Benfeitorias
              </p>

              <p className="mt-1 font-semibold text-slate-900">
                {formatarMoeda(
                  previa.valorBenfeitorias,
                )}
              </p>
            </div>
          </div>
        </div>

        <details className="mt-5 border-t border-slate-200 pt-4">
          <summary className="cursor-pointer text-sm font-semibold text-blue-700">
            Ver memória de cálculo
          </summary>

          {previa.valorCalculado ===
          null ? (
            <p className="mt-3 text-sm text-slate-600">
              Selecione a Pesquisa de
              Mercado e preencha
              corretamente os campos
              obrigatórios para visualizar
              a memória de cálculo.
            </p>
          ) : (
            <div className="mt-4 space-y-5 rounded-lg bg-white p-4 text-sm leading-6 text-slate-700">
              <div>
                <p className="font-semibold text-slate-900">
                  1. Valor do terreno
                </p>

                <p className="mt-1">
                  Área do terreno × valor
                  unitário de referência
                </p>

                <p className="mt-1 font-mono text-xs">
                  {formatarNumero(
                    previa.areaTerreno,
                  )}{" "}
                  m² ×{" "}
                  {formatarMoeda(
                    previa.valorUnitarioTerreno,
                  )}
                  /m² ={" "}
                  {formatarMoeda(
                    previa.valorTerreno,
                  )}
                </p>
              </div>

              <div>
                <p className="font-semibold text-slate-900">
                  2. Custo de reprodução
                </p>

                <p className="mt-1">
                  Área construída × custo
                  unitário
                </p>

                <p className="mt-1 font-mono text-xs">
                  {formatarNumero(
                    previa.areaConstruida,
                  )}{" "}
                  m² ×{" "}
                  {formatarMoeda(
                    previa.custoUnitario,
                  )}
                  /m² ={" "}
                  {formatarMoeda(
                    previa.custoReproducao,
                  )}
                </p>
              </div>

              <div>
                <p className="font-semibold text-slate-900">
                  3. Valor das
                  benfeitorias
                </p>

                <p className="mt-1">
                  Custo de reprodução ×
                  fator de depreciação
                </p>

                <p className="mt-1 font-mono text-xs">
                  {formatarMoeda(
                    previa.custoReproducao,
                  )}{" "}
                  ×{" "}
                  {formatarNumero(
                    previa.fatorDepreciacao,
                    4,
                  )}{" "}
                  ={" "}
                  {formatarMoeda(
                    previa.valorBenfeitorias,
                  )}
                </p>
              </div>

              <div>
                <p className="font-semibold text-slate-900">
                  4. Soma terreno +
                  benfeitorias
                </p>

                <p className="mt-1 font-mono text-xs">
                  {formatarMoeda(
                    previa.valorTerreno,
                  )}{" "}
                  +{" "}
                  {formatarMoeda(
                    previa.valorBenfeitorias,
                  )}{" "}
                  ={" "}
                  {formatarMoeda(
                    previa.subtotal,
                  )}
                </p>
              </div>

              <div>
                <p className="font-semibold text-slate-900">
                  5. Valor do imóvel pelo
                  Método Evolutivo
                </p>

                <p className="mt-1">
                  (Terreno +
                  benfeitorias) × fator de
                  comercialização
                </p>

                <p className="mt-1 font-mono text-xs">
                  {formatarMoeda(
                    previa.subtotal,
                  )}{" "}
                  ×{" "}
                  {formatarNumero(
                    previa.fatorComercializacao,
                    4,
                  )}{" "}
                  ={" "}
                  {formatarMoeda(
                    previa.valorCalculado,
                  )}
                </p>
              </div>
            </div>
          )}
        </details>
      </section>

      {/*
       * =======================================================
       * BOTÃO
       * =======================================================
       */}

      <div className="flex flex-col items-end gap-2">
        {!pesquisaValida ? (
          <p className="text-sm font-medium text-amber-700">
            Selecione uma Pesquisa de
            Mercado concluída com elementos
            homogeneizados válidos.
          </p>
        ) : null}

        {!terrenoValido ? (
          <p className="text-sm font-medium text-red-700">
            O imóvel precisa possuir área
            de terreno cadastrada para
            utilizar o Método Evolutivo.
          </p>
        ) : null}

        {!justificativaValida ? (
          <p className="text-sm font-medium text-amber-700">
            Informe a justificativa
            técnica para a área construída
            adotada antes de salvar.
          </p>
        ) : null}

        <button
          type="submit"
          disabled={
            pendente ||
            !formularioPodeSerSalvo
          }
          className="inline-flex items-center justify-center rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pendente
            ? "Calculando..."
            : "Calcular e salvar Método Evolutivo"}
        </button>
      </div>
    </form>
  );
}