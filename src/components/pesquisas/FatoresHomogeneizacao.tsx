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

function interpretarFator(
  valor: string | number,
) {
  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return null;
  }

  const diferencaPercentual =
    (numero - 1) * 100;

  if (
    Math.abs(
      diferencaPercentual,
    ) < 0.0001
  ) {
    return {
      tipo: "neutro" as const,
      texto:
        "Coeficiente neutro: não altera o valor unitário da amostra.",
    };
  }

  if (numero > 1) {
    return {
      tipo: "acrescimo" as const,
      texto: `Ajuste de +${Math.abs(
        diferencaPercentual,
      ).toLocaleString("pt-BR", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}% sobre o valor unitário.`,
    };
  }

  return {
    tipo: "reducao" as const,
    texto: `Ajuste de -${Math.abs(
      diferencaPercentual,
    ).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}% sobre o valor unitário.`,
  };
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
  const { pending } =
    useFormStatus();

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
  const { pending } =
    useFormStatus();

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
  const router =
    useRouter();

  const formularioRef =
    useRef<HTMLFormElement>(
      null,
    );

  const [
    codigoSelecionado,
    setCodigoSelecionado,
  ] = useState("");

  const [
    valorCoeficiente,
    setValorCoeficiente,
  ] = useState(
    "1,0000",
  );

  const [
    estado,
    formAction,
  ] = useActionState(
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

    setCodigoSelecionado(
      "",
    );

    setValorCoeficiente(
      "1,0000",
    );

    router.refresh();
  }, [
    estado.sucesso,
    router,
  ]);

  const produtoFatores =
    fatores.reduce(
      (
        produto,
        fator,
      ) => {
        const valor =
          Number(fator.valor);

        if (
          !Number.isFinite(
            valor,
          )
        ) {
          return produto;
        }

        return produto * valor;
      },
      1,
    );

  const coeficienteNumerico =
    Number(
      valorCoeficiente
        .replace(/\./g, "")
        .replace(",", "."),
    );

  const interpretacaoAtual =
    Number.isFinite(
      coeficienteNumerico,
    )
      ? interpretarFator(
          coeficienteNumerico,
        )
      : null;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div>
        <h2 className="text-lg font-semibold text-slate-900">
          Fatores de
          homogeneização
        </h2>

        <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
          Utilize fatores somente
          quando houver diferença
          relevante entre a amostra e
          o imóvel avaliando e existir
          fundamento técnico para
          quantificar esse ajuste.
        </p>
      </div>

      <div className="mt-5 rounded-lg border border-blue-200 bg-blue-50 p-4">
        <p className="text-sm font-semibold text-blue-950">
          Regra importante
        </p>

        <p className="mt-2 text-sm leading-6 text-blue-900">
          O PERITUS não escolhe
          automaticamente o
          coeficiente. O sistema
          apenas aplica
          matematicamente o fator
          informado pelo avaliador e
          registra sua justificativa
          na memória técnica.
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
            fatorSelecionado
              ?.nome ?? ""
          }
        />

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label
              htmlFor="codigo"
              className="block text-sm font-medium text-slate-700"
            >
              Característica a
              ajustar
            </label>

            <select
              id="codigo"
              name="codigo"
              value={
                codigoSelecionado
              }
              onChange={(
                evento,
              ) =>
                setCodigoSelecionado(
                  evento.target
                    .value,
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
                    key={
                      fator.codigo
                    }
                    value={
                      fator.codigo
                    }
                  >
                    {fator.nome}
                  </option>
                ),
              )}
            </select>

            <MensagemErro
              mensagens={
                estado.erros
                  ?.codigo
              }
            />

            <p className="mt-2 text-xs leading-5 text-slate-500">
              Selecione apenas a
              característica cuja
              diferença está sendo
              efetivamente tratada.
            </p>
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
              value={
                valorCoeficiente
              }
              onChange={(
                evento,
              ) =>
                setValorCoeficiente(
                  evento.target
                    .value,
                )
              }
              placeholder="1,0000"
              className="mt-2 h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />

            <MensagemErro
              mensagens={
                estado.erros
                  ?.valor
              }
            />

            {interpretacaoAtual ? (
              <div
                className={`mt-2 rounded-md border px-3 py-2 text-xs leading-5 ${
                  interpretacaoAtual.tipo ===
                  "neutro"
                    ? "border-slate-200 bg-white text-slate-600"
                    : interpretacaoAtual.tipo ===
                        "acrescimo"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                      : "border-amber-200 bg-amber-50 text-amber-900"
                }`}
              >
                {
                  interpretacaoAtual.texto
                }
              </div>
            ) : null}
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
                estado.erros
                  ?.ordem
              }
            />

            <p className="mt-2 text-xs leading-5 text-slate-500">
              Define apenas a ordem
              de apresentação dos
              fatores na memória de
              cálculo.
            </p>
          </div>
        </div>

        {fatorSelecionado ? (
          <div className="mt-5 rounded-lg border border-slate-200 bg-white p-4">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Fator selecionado
            </p>

            <p className="mt-1 font-semibold text-slate-900">
              {
                fatorSelecionado.nome
              }
            </p>

            <p className="mt-2 text-xs leading-5 text-slate-500">
              O coeficiente deve
              representar o ajuste
              necessário para colocar
              esta amostra em condição
              de comparação com o
              imóvel avaliando.
            </p>
          </div>
        ) : null}

        <div className="mt-5">
          <label
            htmlFor="observacoes"
            className="block text-sm font-semibold text-slate-800"
          >
            Justificativa técnica do
            fator
          </label>

          <textarea
            id="observacoes"
            name="observacoes"
            rows={5}
            required
            placeholder="Ex.: A amostra possui duas vagas de garagem, enquanto o imóvel avaliando possui uma. Foi adotado o coeficiente informado com base no critério técnico utilizado pelo avaliador para equalizar essa diferença."
            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm leading-6 text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          />

          <p className="mt-2 text-xs leading-5 text-slate-500">
            Registre o que está
            sendo corrigido, qual é a
            diferença observada e por
            que o coeficiente
            informado foi adotado.
          </p>

          <MensagemErro
            mensagens={
              estado.erros
                ?.observacoes
            }
          />
        </div>

        <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-semibold text-amber-950">
            Coeficiente 1,0000
          </p>

          <p className="mt-2 text-xs leading-5 text-amber-900">
            Um coeficiente igual a
            1,0000 não altera o valor
            da amostra. Se a
            característica realmente
            não exigir ajuste, em
            geral é mais adequado
            justificar essa decisão
            nas observações da amostra
            em vez de cadastrar um
            fator neutro apenas para
            cumprir o fluxo.
          </p>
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

            <p className="mt-1 text-sm leading-6 text-slate-500">
              Sem fatores adicionais,
              o cálculo utiliza o fator
              de oferta da amostra.
              Caso existam diferenças
              em relação ao avaliando,
              elas devem ser
              justificadas tecnicamente
              nas observações da
              amostra.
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
                      Efeito
                    </th>

                    <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Justificativa
                      técnica
                    </th>

                    <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-slate-600">
                      Ações
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-200 bg-white">
                  {fatores.map(
                    (fator) => {
                      const interpretacao =
                        interpretarFator(
                          fator.valor,
                        );

                      return (
                        <tr
                          key={
                            fator.id
                          }
                        >
                          <td className="whitespace-nowrap px-4 py-3 text-sm text-slate-600">
                            {
                              fator.ordem
                            }
                          </td>

                          <td className="px-4 py-3">
                            <p className="text-sm font-semibold text-slate-900">
                              {
                                fator.nome
                              }
                            </p>

                            <p className="mt-1 font-mono text-[10px] text-slate-400">
                              {
                                fator.codigo
                              }
                            </p>
                          </td>

                          <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-sm font-semibold text-slate-900">
                            {formatarFator(
                              fator.valor,
                            )}
                          </td>

                          <td className="min-w-[180px] px-4 py-3 text-xs leading-5 text-slate-600">
                            {interpretacao
                              ?.texto ??
                              "Não foi possível interpretar o coeficiente."}
                          </td>

                          <td className="min-w-[300px] px-4 py-3 text-sm leading-6 text-slate-600">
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
                      );
                    },
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="text-sm font-medium text-slate-700">
                  Produto dos fatores
                  adicionais
                </span>

                <p className="mt-1 text-xs text-slate-500">
                  Multiplicador
                  combinado aplicado
                  aos fatores
                  adicionais
                  cadastrados.
                </p>
              </div>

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
          homogeneizado utilizando o
          valor por metro quadrado, o
          fator de oferta e os fatores
          adicionais cadastrados. Cada
          fator adicional deve possuir
          justificativa técnica
          registrada pelo avaliador.
        </p>
      </div>
    </section>
  );
}