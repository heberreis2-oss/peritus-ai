"use client";

import Link from "next/link";
import {
  useActionState,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  statusVistoriaOptions,
  type VistoriaFormState,
} from "../schema";

type VistoriaAction = (
  previousState: VistoriaFormState,
  formData: FormData,
) => Promise<VistoriaFormState>;

type ImovelOption = {
  id: string;
  label: string;
};

type AvaliacaoOption = {
  id: string;
  label: string;
  imovelId: string;
};

type FormVistoriaProps = {
  action: VistoriaAction;
  initialState: VistoriaFormState;
  imoveis: ImovelOption[];
  avaliacoes: AvaliacaoOption[];
  cancelHref?: string;
  submitLabel?: string;
};

const inputClassName =
  "w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

const textareaClassName =
  "w-full resize-y rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function CampoErro({
  mensagem,
}: {
  mensagem?: string;
}) {
  if (!mensagem) {
    return null;
  }

  return (
    <p
      role="alert"
      className="mt-1 text-sm font-medium text-red-600"
    >
      {mensagem}
    </p>
  );
}

function obterValor(
  valor: string | null | undefined,
) {
  return valor ?? "";
}

export default function FormVistoria({
  action,
  initialState,
  imoveis,
  avaliacoes,
  cancelHref = "/vistorias",
  submitLabel = "Salvar vistoria",
}: FormVistoriaProps) {
  const [state, formAction, pending] = useActionState(
    action,
    initialState,
  );

  const [imovelSelecionado, setImovelSelecionado] =
    useState(
      obterValor(state.values?.imovelId),
    );

  useEffect(() => {
    setImovelSelecionado(
      obterValor(state.values?.imovelId),
    );
  }, [state.values?.imovelId]);

  const avaliacoesFiltradas = useMemo(() => {
    if (!imovelSelecionado) {
      return avaliacoes;
    }

    return avaliacoes.filter(
      (avaliacao) =>
        avaliacao.imovelId === imovelSelecionado,
    );
  }, [avaliacoes, imovelSelecionado]);

  const valorAvaliacaoAtual = obterValor(
    state.values?.avaliacaoId,
  );

  const avaliacaoAtualContinuaDisponivel =
    !valorAvaliacaoAtual ||
    avaliacoesFiltradas.some(
      (avaliacao) =>
        avaliacao.id === valorAvaliacaoAtual,
    );

  return (
    <form action={formAction} className="space-y-6">
      {state.message ? (
        <div
          role="alert"
          className={`rounded-xl border px-4 py-3 text-sm ${
            state.success
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          {state.message}
        </div>
      ) : null}

      {state.errors?.form ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {state.errors.form}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Dados da vistoria
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Identifique a vistoria, vincule o imóvel e informe as datas.
          </p>
        </div>

        <div className="grid gap-5 p-6 md:grid-cols-2 xl:grid-cols-4">
          <div className="md:col-span-2 xl:col-span-4">
            <label
              htmlFor="titulo"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Título da vistoria
            </label>
            <input
              id="titulo"
              name="titulo"
              type="text"
              required
              defaultValue={obterValor(
                state.values?.titulo,
              )}
              placeholder="Ex.: Vistoria técnica do imóvel"
              className={inputClassName}
            />
            <CampoErro
              mensagem={state.errors?.titulo}
            />
          </div>

          <div className="xl:col-span-2">
            <label
              htmlFor="imovelId"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Imóvel
            </label>
            <select
              id="imovelId"
              name="imovelId"
              required
              value={imovelSelecionado}
              onChange={(event) =>
                setImovelSelecionado(
                  event.target.value,
                )
              }
              className={inputClassName}
            >
              <option value="">
                Selecione um imóvel
              </option>
              {imoveis.map((imovel) => (
                <option
                  key={imovel.id}
                  value={imovel.id}
                >
                  {imovel.label}
                </option>
              ))}
            </select>
            <CampoErro
              mensagem={state.errors?.imovelId}
            />
          </div>

          <div className="xl:col-span-2">
            <label
              htmlFor="avaliacaoId"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Avaliação
              <span className="ml-1 font-normal text-slate-400">
                (opcional)
              </span>
            </label>
            <select
              id="avaliacaoId"
              name="avaliacaoId"
              defaultValue={
                avaliacaoAtualContinuaDisponivel
                  ? valorAvaliacaoAtual
                  : ""
              }
              key={`${imovelSelecionado}-${valorAvaliacaoAtual}`}
              className={inputClassName}
            >
              <option value="">
                Nenhuma avaliação vinculada
              </option>
              {avaliacoesFiltradas.map(
                (avaliacao) => (
                  <option
                    key={avaliacao.id}
                    value={avaliacao.id}
                  >
                    {avaliacao.label}
                  </option>
                ),
              )}
            </select>
            <CampoErro
              mensagem={state.errors?.avaliacaoId}
            />
          </div>

          <div>
            <label
              htmlFor="status"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Status
            </label>
            <select
              id="status"
              name="status"
              required
              defaultValue={
                state.values?.status ?? "AGENDADA"
              }
              className={inputClassName}
            >
              {statusVistoriaOptions.map((status) => (
                <option
                  key={status.value}
                  value={status.value}
                >
                  {status.label}
                </option>
              ))}
            </select>
            <CampoErro
              mensagem={state.errors?.status}
            />
          </div>

          <div>
            <label
              htmlFor="dataAgendada"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Data agendada
            </label>
            <input
              id="dataAgendada"
              name="dataAgendada"
              type="datetime-local"
              defaultValue={obterValor(
                state.values?.dataAgendada,
              )}
              className={inputClassName}
            />
            <CampoErro
              mensagem={
                state.errors?.dataAgendada
              }
            />
          </div>

          <div>
            <label
              htmlFor="dataRealizada"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Data realizada
            </label>
            <input
              id="dataRealizada"
              name="dataRealizada"
              type="datetime-local"
              defaultValue={obterValor(
                state.values?.dataRealizada,
              )}
              className={inputClassName}
            />
            <CampoErro
              mensagem={
                state.errors?.dataRealizada
              }
            />
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Responsáveis e acompanhamento
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Informe o responsável técnico e quem acompanhou a inspeção.
          </p>
        </div>

        <div className="grid gap-5 p-6 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label
              htmlFor="responsavelTecnico"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Responsável técnico
            </label>
            <input
              id="responsavelTecnico"
              name="responsavelTecnico"
              type="text"
              defaultValue={obterValor(
                state.values?.responsavelTecnico,
              )}
              placeholder="Nome do profissional"
              className={inputClassName}
            />
            <CampoErro
              mensagem={
                state.errors?.responsavelTecnico
              }
            />
          </div>

          <div>
            <label
              htmlFor="registroProfissional"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Registro profissional
            </label>
            <input
              id="registroProfissional"
              name="registroProfissional"
              type="text"
              defaultValue={obterValor(
                state.values?.registroProfissional,
              )}
              placeholder="Ex.: CREA, CAU ou CFT"
              className={inputClassName}
            />
            <CampoErro
              mensagem={
                state.errors?.registroProfissional
              }
            />
          </div>

          <div>
            <label
              htmlFor="acompanhante"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Acompanhante
            </label>
            <input
              id="acompanhante"
              name="acompanhante"
              type="text"
              defaultValue={obterValor(
                state.values?.acompanhante,
              )}
              placeholder="Nome do acompanhante"
              className={inputClassName}
            />
            <CampoErro
              mensagem={state.errors?.acompanhante}
            />
          </div>

          <div>
            <label
              htmlFor="telefoneAcompanhante"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Telefone do acompanhante
            </label>
            <input
              id="telefoneAcompanhante"
              name="telefoneAcompanhante"
              type="tel"
              defaultValue={obterValor(
                state.values?.telefoneAcompanhante,
              )}
              placeholder="(00) 00000-0000"
              className={inputClassName}
            />
            <CampoErro
              mensagem={
                state.errors?.telefoneAcompanhante
              }
            />
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-semibold text-slate-900">
            Informações técnicas
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Registre as condições encontradas e as observações relevantes.
          </p>
        </div>

        <div className="grid gap-5 p-6 lg:grid-cols-2">
          <div>
            <label
              htmlFor="condicoesAcesso"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Condições de acesso
            </label>
            <textarea
              id="condicoesAcesso"
              name="condicoesAcesso"
              rows={4}
              defaultValue={obterValor(
                state.values?.condicoesAcesso,
              )}
              placeholder="Descreva acessos, restrições, vias, portões, chaves e demais condições."
              className={textareaClassName}
            />
            <CampoErro
              mensagem={
                state.errors?.condicoesAcesso
              }
            />
          </div>

          <div>
            <label
              htmlFor="estadoConservacao"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Estado de conservação
            </label>
            <textarea
              id="estadoConservacao"
              name="estadoConservacao"
              rows={4}
              defaultValue={obterValor(
                state.values?.estadoConservacao,
              )}
              placeholder="Descreva o estado geral de conservação do imóvel."
              className={textareaClassName}
            />
            <CampoErro
              mensagem={
                state.errors?.estadoConservacao
              }
            />
          </div>

          <div>
            <label
              htmlFor="infraestrutura"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Infraestrutura
            </label>
            <textarea
              id="infraestrutura"
              name="infraestrutura"
              rows={4}
              defaultValue={obterValor(
                state.values?.infraestrutura,
              )}
              placeholder="Informe redes, instalações, equipamentos e serviços disponíveis."
              className={textareaClassName}
            />
            <CampoErro
              mensagem={
                state.errors?.infraestrutura
              }
            />
          </div>

          <div>
            <label
              htmlFor="caracteristicasObservadas"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Características observadas
            </label>
            <textarea
              id="caracteristicasObservadas"
              name="caracteristicasObservadas"
              rows={4}
              defaultValue={obterValor(
                state.values
                  ?.caracteristicasObservadas,
              )}
              placeholder="Descreva características construtivas, acabamentos, ambientes e particularidades."
              className={textareaClassName}
            />
            <CampoErro
              mensagem={
                state.errors
                  ?.caracteristicasObservadas
              }
            />
          </div>

          <div>
            <label
              htmlFor="anotacoesTecnicas"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Anotações técnicas
            </label>
            <textarea
              id="anotacoesTecnicas"
              name="anotacoesTecnicas"
              rows={4}
              defaultValue={obterValor(
                state.values?.anotacoesTecnicas,
              )}
              placeholder="Registre medições, verificações, indícios, patologias ou pontos de atenção."
              className={textareaClassName}
            />
            <CampoErro
              mensagem={
                state.errors?.anotacoesTecnicas
              }
            />
          </div>

          <div>
            <label
              htmlFor="observacoes"
              className="mb-2 block text-sm font-medium text-slate-700"
            >
              Observações gerais
            </label>
            <textarea
              id="observacoes"
              name="observacoes"
              rows={4}
              defaultValue={obterValor(
                state.values?.observacoes,
              )}
              placeholder="Inclua informações adicionais relevantes."
              className={textareaClassName}
            />
            <CampoErro
              mensagem={state.errors?.observacoes}
            />
          </div>
        </div>
      </section>

      <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
        <Link
          href={cancelHref}
          className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          Cancelar
        </Link>

        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-11 items-center justify-center rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending ? "Salvando..." : submitLabel}
        </button>
      </div>
    </form>
  );
}