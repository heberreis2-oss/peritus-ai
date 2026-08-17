"use client";

import {
  criarFatorHomogeneizacao,
  excluirFatorHomogeneizacao,
  type FatorHomogeneizacaoActionState,
} from "@/actions/fatorHomogeneizacao";

import {
  obterFatorHomogeneizacaoPorCodigo,
  obterFatoresHomogeneizacaoPorTipo,
} from "@/lib/avaliacoes/homogeneizacao/catalogo";

import {
  useActionState,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";

export type FatorHomogeneizacaoItem = {
  id: string;
  codigo: string;
  nome: string;
  valor: string | number;
  ordem: number;
  observacoes?: string | null;
};

type FatoresHomogeneizacaoProps = {
  avaliacaoId: string;
  pesquisaId: string;
  amostraId: string;
  tipoImovel?: string | null;
  fatores: FatorHomogeneizacaoItem[];
};

const estadoInicial: FatorHomogeneizacaoActionState =
  {
    sucesso: false,
    mensagem: "",
  };

function formatarFator(
  valor: string | number,
): string {
  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return String(valor);
  }

  return new Intl.NumberFormat(
    "pt-BR",
    {
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    },
  ).format(numero);
}

function MensagemErro({
  mensagens,
}: {
  mensagens?: string[];
}) {
  if (!mensagens?.length) {
    return null;
  }

  return (
    <p className="mt-1 text-sm text-red-600">
      {mensagens[0]}
    </p>
  );
}

function BotaoSalvar() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending
        ? "Salvando..."
        : "Adicionar fator"}
    </button>
  );
}

function BotaoExcluir() {
  const { pending } = useFormStatus();

  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-9 items-center justify-center rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {pending
        ? "Excluindo..."
        : "Excluir"}
    </button>
  );
}

export default function FatoresHomogeneizacao({
  avaliacaoId,
  pesquisaId,
  amostraId,
  tipoImovel,
  fatores,
}: FatoresHomogeneizacaoProps) {
  const router = useRouter();

  const formularioRef =
    useRef<HTMLFormElement>(null);

  const [codigoSelecionado, setCodigoSelecionado] =
    useState("");

  const [estado, formAction] =
    useActionState(
      criarFatorHomogeneizacao,
      estadoInicial,
    );

  const fatoresDisponiveis =
    useMemo(() => {
      const codigosJaUtilizados =
        new Set(
          fatores.map(
            (fator) =>
              fator.codigo,
          ),
        );

      return obterFatoresHomogeneizacaoPorTipo(
        tipoImovel,
      ).filter(
        (fator) =>
          !codigosJaUtilizados.has(
            fator.codigo,
          ),
      );
    }, [
      tipoImovel,
      fatores,
    ]);

  const fatorSelecionado =
    obterFatorHomogeneizacaoPorCodigo(
      codigoSelecionado,
    );

  useEffect(() => {
    if (!estado.sucesso) {
      return;
    }

    formularioRef.current?.reset();

    setCodigoSelecionado("");

    router.refresh();
  }, [
    estado.sucesso,
    router,
  ]);

  const produtoFatores =
    fatores.reduce(
      (produto, fator) => {
        const valor =
          Number(fator.valor);

        if (!Number.isFinite(valor)) {
          return produto;
        }

        return produto * valor;
      },
      1,
    );

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Fatores de homogeneização
        </h2>

        <p className="mt-1 text-sm text-slate-500">
          Selecione os fatores técnicos
          necessários para tornar a amostra
          comparável ao imóvel avaliando.
        </p>
      </div>

      {estado.mensagem ? (
        <div
          className={`mt-5 rounded-lg border px-4 py-3 text-sm ${
            estado.sucesso
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {estado.mensagem}
        </div>
      ) : null}

      <form
        ref={formularioRef}
        action={formAction}
        className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5"
      >
        <input
          type="hidden"
          name="avaliacaoId"
          value={avaliacaoId}
        />

        <input
          type="hidden"
          name="pesquisaId"
          value={pesquisaId}
        />

        <input
          type="hidden"
          name="amostraId"
          value={amostraId}
        />

        <input
          type="hidden"
          name="nome"
          value={
            fatorSelecionado?.nome ??
            ""
          }
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="codigo"
              className="block text-sm font-medium text-slate-700"
            >
              Fator
            </label>

            <select
              id="codigo"
              name="codigo"
              value={codigoSelecionado}
              onChange={(evento) =>
                setCodigoSelecionado(
                  evento.target.value,
                )
              }
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            >
              <option value="">
                Selecione
              </option>

              {fatoresDisponiveis.map(
                (fator) => (
                  <option
                    key={fator.codigo}
                    value={fator.codigo}
                  >
                    {fator.nome}
                  </option>
                ),
              )}
            </select>

            <MensagemErro
              mensagens={
                estado.erros?.codigo
              }
            />
          </div>

          <div>
            <label
              htmlFor="valor"
              className="block text-sm font-medium text-slate-700"
            >
              Coeficiente
            </label>

            <input
              id="valor"
              name="valor"
              type="text"
              inputMode="decimal"
              defaultValue="1,0000"
              placeholder="1,0000"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros?.valor
              }
            />
          </div>

          <div>
            <label
              htmlFor="ordem"
              className="block text-sm font-medium text-slate-700"
            >
              Ordem
            </label>

            <input
              id="ordem"
              name="ordem"
              type="number"
              min={0}
              step={1}
              defaultValue={
                fatores.length + 1
              }
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros?.ordem
              }
            />
          </div>
        </div>

        <div className="mt-5">
          <label
            htmlFor="observacoes"
            className="block text-sm font-medium text-slate-700"
          >
            Justificativa técnica
          </label>

          <textarea
            id="observacoes"
            name="observacoes"
            rows={3}
            required
            placeholder="Explique objetivamente por que este fator e este coeficiente foram adotados para tornar a amostra comparável ao imóvel avaliando."
            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          />

          <p className="mt-1 text-xs leading-5 text-slate-500">
            A justificativa fará parte da rastreabilidade técnica da memória de cálculo.
          </p>

          <MensagemErro
            mensagens={
              estado.erros?.observacoes
            }
          />
        </div>

        <div className="mt-5 flex justify-end">
          <BotaoSalvar />
        </div>
      </form>

      <div className="mt-6">
        {fatores.length === 0 ? (
          <div className="rounded-lg border border-dashed border-slate-300 px-5 py-8 text-center">
            <p className="text-sm font-medium text-slate-700">
              Nenhum fator adicional
              cadastrado
            </p>

            <p className="mt-1 text-sm text-slate-500">
              Sem fatores adicionais, o
              cálculo utiliza apenas o fator
              de oferta da amostra.
            </p>
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border border-slate-200">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Ordem
                    </th>

                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Fator
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Coeficiente
                    </th>

                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Justificativa técnica
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Ações
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 bg-white">
                  {fatores.map(
                    (fator) => (
                      <tr
                        key={fator.id}
                      >
                        <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                          {fator.ordem}
                        </td>

                        <td className="px-4 py-3">
                          <p className="text-sm font-semibold text-slate-900">
                            {fator.nome}
                          </p>
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-sm font-semibold text-slate-900">
                          {formatarFator(
                            fator.valor,
                          )}
                        </td>

                        <td className="min-w-[280px] px-4 py-3 text-sm leading-6 text-slate-600">
                          {fator.observacoes?.trim() ||
                            "Sem justificativa registrada"}
                        </td>

                        <td className="whitespace-nowrap px-4 py-3 text-right">
                          <form
                            action={
                              excluirFatorHomogeneizacao
                            }
                          >
                            <input
                              type="hidden"
                              name="fatorId"
                              value={
                                fator.id
                              }
                            />

                            <input
                              type="hidden"
                              name="amostraId"
                              value={
                                amostraId
                              }
                            />

                            <input
                              type="hidden"
                              name="pesquisaId"
                              value={
                                pesquisaId
                              }
                            />

                            <input
                              type="hidden"
                              name="avaliacaoId"
                              value={
                                avaliacaoId
                              }
                            />

                            <BotaoExcluir />
                          </form>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-2 border-t border-slate-200 bg-slate-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-sm text-slate-600">
                Produto dos fatores
                adicionais
              </span>

              <strong className="font-mono text-base text-slate-900">
                {formatarFator(
                  produtoFatores,
                )}
              </strong>
            </div>
          </div>
        )}
      </div>

      <div className="mt-5 rounded-lg border border-blue-100 bg-blue-50 px-4 py-3">
        <p className="text-xs leading-5 text-blue-800">
          O PERITUS recalcula o valor
          homogeneizado utilizando o valor
          por metro quadrado, o fator de
          oferta e os fatores adicionais
          cadastrados. Cada fator adicional
          deve possuir justificativa técnica
          registrada pelo avaliador.
        </p>
      </div>
    </section>
  );
}