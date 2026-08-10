"use client";

import {
  salvarMetodoQuantificacaoCusto,
  type MetodoQuantificacaoCustoActionState,
} from "@/actions/metodoQuantificacaoCusto";
import FormField from "@/components/ui/FormField";
import TextArea from "@/components/ui/TextArea";
import TextInput from "@/components/ui/TextInput";
import {
  useActionState,
  useMemo,
  useState,
} from "react";

export type CalculoQuantificacaoCustoInitialData = {
  areaConstruida: string;
  custoUnitario: string;
  fatorDepreciacao: string;
  valorAdotado: string;
  fonteCusto: string;
  observacoes: string;
  justificativaAreaAdotada: string;
};

type FormularioMetodoQuantificacaoCustoProps = {
  avaliacaoId: string;
  initialData?: CalculoQuantificacaoCustoInitialData;

  /**
   * Área construída cadastrada no imóvel.
   * O formulário usa este valor como ponto de partida
   * quando ainda não existe cálculo salvo.
   */
  areaConstruidaCadastrada?: string;
};

type CamposQuantificacaoCusto = {
  areaConstruida: string;
  custoUnitario: string;
  fatorDepreciacao: string;
  valorAdotado: string;
  fonteCusto: string;
  observacoes: string;
  justificativaAreaAdotada: string;
};

const estadoInicialAction: MetodoQuantificacaoCustoActionState =
  {
    sucesso: false,
    mensagem: "",
  };

const camposIniciais: CamposQuantificacaoCusto = {
  areaConstruida: "",
  custoUnitario: "",
  fatorDepreciacao: "1,0000",
  valorAdotado: "",
  fonteCusto: "",
  observacoes: "",
  justificativaAreaAdotada: "",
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
      ultimaVirgula > ultimoPonto
        ? texto
            .replace(/\./g, "")
            .replace(",", ".")
        : texto.replace(/,/g, "");
  } else if (possuiVirgula) {
    normalizado =
      texto.replace(",", ".");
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
  if (valor === null) {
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
  if (valor === null) {
    return "—";
  }

  return valor.toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits: casas,
      maximumFractionDigits: casas,
    },
  );
}

export default function FormularioMetodoQuantificacaoCusto({
  avaliacaoId,
  initialData,
  areaConstruidaCadastrada = "",
}: FormularioMetodoQuantificacaoCustoProps) {
  const [campos, setCampos] =
    useState<CamposQuantificacaoCusto>(() => ({
      ...camposIniciais,
      ...(initialData ?? {}),

      areaConstruida:
        initialData?.areaConstruida ||
        areaConstruidaCadastrada ||
        "",

      justificativaAreaAdotada:
        initialData?.justificativaAreaAdotada ??
        "",
    }));

  const action =
    salvarMetodoQuantificacaoCusto.bind(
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

  const areaCadastradaNumero =
    converterNumero(
      areaConstruidaCadastrada,
    );

  const areaAdotadaNumero =
    converterNumero(
      campos.areaConstruida,
    );

  const areaFoiAlterada =
    areaCadastradaNumero !== null &&
    areaAdotadaNumero !== null &&
    Math.abs(
      areaCadastradaNumero -
        areaAdotadaNumero,
    ) > 0.0001;

  const justificativaAreaObrigatoria =
    areaFoiAlterada;

  const formularioPodeSerSalvo =
    !justificativaAreaObrigatoria ||
    campos.justificativaAreaAdotada
      .trim().length > 0;

  const previa = useMemo(() => {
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

    if (
      areaConstruida === null ||
      custoUnitario === null ||
      fatorDepreciacao === null ||
      areaConstruida <= 0 ||
      custoUnitario <= 0 ||
      fatorDepreciacao < 0 ||
      fatorDepreciacao > 1
    ) {
      return {
        areaConstruida,
        custoUnitario,
        fatorDepreciacao,
        custoReproducao: null,
        valorCalculado: null,
      };
    }

    const custoReproducao =
      areaConstruida *
      custoUnitario;

    const valorCalculado =
      custoReproducao *
      fatorDepreciacao;

    return {
      areaConstruida,
      custoUnitario,
      fatorDepreciacao,
      custoReproducao,
      valorCalculado,
    };
  }, [campos]);

  function atualizarCampo(
    campo: keyof CamposQuantificacaoCusto,
    valor: string,
  ) {
    setCampos(
      (dadosAtuais) => ({
        ...dadosAtuais,
        [campo]: valor,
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
            Método da Quantificação do Custo
          </h3>

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Determine o valor das
            benfeitorias a partir da área
            construída, do custo unitário
            de reprodução e do fator de
            depreciação.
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

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2 rounded-xl border border-blue-200 bg-blue-50 p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-blue-700">
              Dado herdado do imóvel
            </p>

            <div className="mt-2 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-sm text-blue-900">
                  Área construída cadastrada
                </p>

                <p className="mt-1 text-xl font-bold text-blue-950">
                  {areaCadastradaNumero !== null
                    ? `${formatarNumero(
                        areaCadastradaNumero,
                      )} m²`
                    : "Não informada no cadastro do imóvel"}
                </p>
              </div>

              {areaCadastradaNumero !== null ? (
                <p className="text-xs text-blue-800">
                  Este valor é usado automaticamente como base do cálculo.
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
              onChange={(valor) =>
                atualizarCampo(
                  "areaConstruida",
                  valor,
                )
              }
              placeholder="Ex.: 180,00"
              required
            />

            <p className="mt-2 text-xs leading-5 text-slate-500">
              O PERITUS preenche este campo com a área construída cadastrada no imóvel.
              Altere somente quando houver justificativa técnica.
            </p>
          </FormField>

          {areaFoiAlterada ? (
            <div className="sm:col-span-2 rounded-xl border border-amber-200 bg-amber-50 p-4">
              <p className="text-sm font-semibold text-amber-950">
                A área adotada é diferente da área cadastrada no imóvel.
              </p>

              <p className="mt-1 text-xs leading-5 text-amber-800">
                Cadastros: {formatarNumero(
                  areaCadastradaNumero,
                )} m² · Área adotada: {formatarNumero(
                  areaAdotadaNumero,
                )} m². Informe a justificativa técnica para manter a divergência.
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
                    onChange={(valor) =>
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
            label="Custo unitário de reprodução (R$/m²)"
            htmlFor="custoUnitario"
            required
          >
            <TextInput
              id="custoUnitario"
              name="custoUnitario"
              value={
                campos.custoUnitario
              }
              onChange={(valor) =>
                atualizarCampo(
                  "custoUnitario",
                  valor,
                )
              }
              placeholder="Ex.: 2.850,00"
              required
            />
          </FormField>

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
              onChange={(valor) =>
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
            label="Valor adotado (opcional)"
            htmlFor="valorAdotado"
          >
            <TextInput
              id="valorAdotado"
              name="valorAdotado"
              value={
                campos.valorAdotado
              }
              onChange={(valor) =>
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
              label="Fonte do custo unitário"
              htmlFor="fonteCusto"
            >
              <TextInput
                id="fonteCusto"
                name="fonteCusto"
                value={
                  campos.fonteCusto
                }
                onChange={(valor) =>
                  atualizarCampo(
                    "fonteCusto",
                    valor,
                  )
                }
                placeholder="Ex.: CUB, SINAPI, orçamento técnico ou outra fonte"
              />
            </FormField>
          </div>

          <div className="sm:col-span-2">
            <FormField
              label="Observações técnicas"
              htmlFor="observacoesQuantificacaoCusto"
            >
              <TextArea
                id="observacoesQuantificacaoCusto"
                name="observacoes"
                value={
                  campos.observacoes
                }
                onChange={(valor) =>
                  atualizarCampo(
                    "observacoes",
                    valor,
                  )
                }
                rows={4}
                placeholder="Registre a origem do custo unitário, o critério de depreciação e demais justificativas técnicas."
              />
            </FormField>
          </div>
        </div>

        <details className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
          <summary className="cursor-pointer text-sm font-semibold text-slate-700">
            Ver orientações
          </summary>

          <div className="mt-3 space-y-4 text-sm leading-6 text-slate-600">
            <div>
              <p className="font-semibold text-slate-800">
                Custo unitário
              </p>

              <p>
                Informe o custo de
                reprodução por metro
                quadrado adotado na
                avaliação e registre sua
                fonte. A área utilizada no
                cálculo é herdada do cadastro
                do imóvel e só deve ser
                alterada com justificativa
                técnica.
              </p>
            </div>

            <div>
              <p className="font-semibold text-slate-800">
                Fator de depreciação
              </p>

              <p>
                1,00 = sem depreciação
              </p>

              <p>
                0,90 = depreciação de 10%
              </p>

              <p>
                0,80 = depreciação de 20%
              </p>
            </div>
          </div>
        </details>
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
              Valor calculado das
              benfeitorias
            </p>

            <p className="mt-1 text-3xl font-bold text-emerald-800">
              {formatarMoeda(
                previa.valorCalculado,
              )}
            </p>
          </div>

          <div className="sm:min-w-[300px]">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Custo de reprodução
            </p>

            <p className="mt-1 font-semibold text-slate-900">
              {formatarMoeda(
                previa.custoReproducao,
              )}
            </p>
          </div>
        </div>

        <details className="mt-5 border-t border-slate-200 pt-4">
          <summary className="cursor-pointer text-sm font-semibold text-blue-700">
            Ver memória de cálculo
          </summary>

          {previa.valorCalculado ===
          null ? (
            <p className="mt-3 text-sm text-slate-600">
              Preencha corretamente os
              campos obrigatórios para
              visualizar a memória de
              cálculo.
            </p>
          ) : (
            <div className="mt-4 space-y-4 text-sm leading-6 text-slate-700">
              <div>
                <p className="font-semibold text-slate-900">
                  1. Custo de reprodução
                </p>

                <p>
                  {formatarNumero(
                    previa.areaConstruida,
                  )}{" "}
                  m² ×{" "}
                  {formatarMoeda(
                    previa.custoUnitario,
                  )}{" "}
                  ={" "}
                  {formatarMoeda(
                    previa.custoReproducao,
                  )}
                </p>
              </div>

              <div>
                <p className="font-semibold text-slate-900">
                  2. Valor depreciado das
                  benfeitorias
                </p>

                <p>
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
                    previa.valorCalculado,
                  )}
                </p>
              </div>
            </div>
          )}
        </details>
      </section>

      <div className="flex flex-col items-end gap-2">
        {!formularioPodeSerSalvo ? (
          <p className="text-sm font-medium text-amber-700">
            Informe a justificativa técnica para a área adotada antes de salvar.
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
            : "Calcular e salvar Quantificação do Custo"}
        </button>
      </div>
    </form>
  );
}