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

type FormularioMetodoEvolutivoProps = {
  avaliacaoId: string;
};

type CamposEvolutivo = {
  valorTerreno: string;
  areaConstruida: string;
  custoUnitario: string;
  fatorDepreciacao: string;
  fatorComercializacao: string;
  valorAdotado: string;
  observacoes: string;
};

const estadoInicialAction: MetodoEvolutivoActionState = {
  sucesso: false,
  mensagem: "",
};

const camposIniciais: CamposEvolutivo = {
  valorTerreno: "",
  areaConstruida: "",
  custoUnitario: "",
  fatorDepreciacao: "1,0000",
  fatorComercializacao: "1,0000",
  valorAdotado: "",
  observacoes: "",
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
  }

  const numero = Number(normalizado);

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

  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatarNumero(
  valor: number | null,
  casas = 2,
) {
  if (valor === null) {
    return "—";
  }

  return valor.toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

export default function FormularioMetodoEvolutivo({
  avaliacaoId,
}: FormularioMetodoEvolutivoProps) {
  const [campos, setCampos] =
    useState<CamposEvolutivo>(
      camposIniciais,
    );

  const action =
    salvarMetodoEvolutivo.bind(
      null,
      avaliacaoId,
    );

  const [estado, formAction, pendente] =
    useActionState(
      action,
      estadoInicialAction,
    );

  const previa = useMemo(() => {
    const valorTerreno =
      converterNumero(
        campos.valorTerreno,
      );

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
      fatorDepreciacao === null ||
      fatorComercializacao === null ||
      valorTerreno < 0 ||
      areaConstruida <= 0 ||
      custoUnitario <= 0 ||
      fatorDepreciacao < 0 ||
      fatorDepreciacao > 1 ||
      fatorComercializacao <= 0
    ) {
      return {
        valorTerreno,
        areaConstruida,
        custoUnitario,
        fatorDepreciacao,
        fatorComercializacao,
        custoReproducao: null,
        valorBenfeitorias: null,
        valorCalculado: null,
      };
    }

    const custoReproducao =
      areaConstruida *
      custoUnitario;

    const valorBenfeitorias =
      custoReproducao *
      fatorDepreciacao;

    const valorCalculado =
      (
        valorTerreno +
        valorBenfeitorias
      ) *
      fatorComercializacao;

    return {
      valorTerreno,
      areaConstruida,
      custoUnitario,
      fatorDepreciacao,
      fatorComercializacao,
      custoReproducao,
      valorBenfeitorias,
      valorCalculado,
    };
  }, [campos]);

  function atualizarCampo(
    campo: keyof CamposEvolutivo,
    valor: string,
  ) {
    setCampos((dadosAtuais) => ({
      ...dadosAtuais,
      [campo]: valor,
    }));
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

          <p className="mt-2 text-sm leading-6 text-slate-600">
            Informe o valor total de mercado do
            terreno e os dados da construção.
            Você pode usar vírgula ou ponto como
            separador decimal.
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
          <FormField
            label="Valor total do terreno (R$)"
            htmlFor="valorTerreno"
            required
          >
            <TextInput
              id="valorTerreno"
              name="valorTerreno"
              value={campos.valorTerreno}
              onChange={(valor) =>
                atualizarCampo(
                  "valorTerreno",
                  valor,
                )
              }
              placeholder="Ex.: 250.000,00"
              required
            />
          </FormField>

          <FormField
            label="Área construída (m²)"
            htmlFor="areaConstruida"
            required
          >
            <TextInput
              id="areaConstruida"
              name="areaConstruida"
              value={campos.areaConstruida}
              onChange={(valor) =>
                atualizarCampo(
                  "areaConstruida",
                  valor,
                )
              }
              placeholder="Ex.: 180,00"
              required
            />
          </FormField>

          <FormField
            label="Custo unitário da construção (R$/m²)"
            htmlFor="custoUnitario"
            required
          >
            <TextInput
              id="custoUnitario"
              name="custoUnitario"
              value={campos.custoUnitario}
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
              onChange={(valor) =>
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
              value={campos.valorAdotado}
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
              label="Observações técnicas"
              htmlFor="observacoesEvolutivo"
            >
              <TextArea
                id="observacoesEvolutivo"
                name="observacoes"
                value={campos.observacoes}
                onChange={(valor) =>
                  atualizarCampo(
                    "observacoes",
                    valor,
                  )
                }
                rows={4}
                placeholder="Registre a fonte do custo unitário, o critério de depreciação e outras justificativas."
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
              <p>1,00 = sem depreciação</p>
              <p>0,90 = depreciação de 10%</p>
              <p>0,80 = depreciação de 20%</p>
            </div>

            <div>
              <p className="font-semibold text-slate-800">
                Fator de comercialização
              </p>
              <p>1,00 = sem ajuste de mercado</p>
              <p>0,95 = redução de 5%</p>
              <p>1,05 = acréscimo de 5%</p>
            </div>
          </div>
        </details>
      </section>

      <section className="rounded-xl border border-slate-200 bg-slate-50 p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
              Valor calculado
            </p>

            <p className="mt-1 text-3xl font-bold text-emerald-800">
              {formatarMoeda(
                previa.valorCalculado,
              )}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm sm:min-w-[360px]">
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Custo de reprodução
              </p>
              <p className="mt-1 font-semibold text-slate-900">
                {formatarMoeda(
                  previa.custoReproducao,
                )}
              </p>
            </div>

            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                Benfeitorias depreciadas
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

          {previa.valorCalculado === null ? (
            <p className="mt-3 text-sm text-slate-600">
              Preencha corretamente os campos
              obrigatórios para visualizar a
              memória de cálculo.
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
                  2. Valor das benfeitorias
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
                    previa.valorBenfeitorias,
                  )}
                </p>
              </div>

              <div>
                <p className="font-semibold text-slate-900">
                  3. Valor do imóvel
                </p>
                <p>
                  ({" "}
                  {formatarMoeda(
                    previa.valorTerreno,
                  )}{" "}
                  +{" "}
                  {formatarMoeda(
                    previa.valorBenfeitorias,
                  )}{" "}
                  ) ×{" "}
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

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={pendente}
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