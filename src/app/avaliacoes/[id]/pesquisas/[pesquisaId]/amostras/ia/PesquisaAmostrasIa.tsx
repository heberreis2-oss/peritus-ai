"use client";

import {
  useState,
  useTransition,
} from "react";

import { executarPesquisaAmostrasIa } from "@/actions/pesquisaAmostrasIa";

import type {
  AmostraCandidataIa,
} from "@/lib/ia/pesquisaAmostras/tipos";

import ResultadosAmostrasIa from "./ResultadosAmostrasIa";

type PesquisaAmostrasIaProps = {
  avaliacaoId: string;
  pesquisaId: string;
};

export default function PesquisaAmostrasIa({
  avaliacaoId,
  pesquisaId,
}: PesquisaAmostrasIaProps) {
  const [candidatos, setCandidatos] =
    useState<AmostraCandidataIa[]>([]);

  const [mensagemPesquisa, setMensagemPesquisa] =
    useState<string | undefined>(
      undefined,
    );

  const [pesquisaExecutada, setPesquisaExecutada] =
    useState(false);

  const [isPending, startTransition] =
    useTransition();

  function pesquisar() {
    if (isPending) {
      return;
    }

    setMensagemPesquisa(undefined);

    startTransition(async () => {
      try {
        const resultado =
          await executarPesquisaAmostrasIa(
            avaliacaoId,
            pesquisaId,
          );

        setPesquisaExecutada(true);
        setCandidatos(
          resultado.candidatos,
        );

        setMensagemPesquisa(
          resultado.mensagem,
        );
      } catch (erro) {
        console.error(
          "Erro ao pesquisar amostras com a PERITUS IA:",
          erro,
        );

        setPesquisaExecutada(true);
        setCandidatos([]);

        setMensagemPesquisa(
          "Não foi possível executar a pesquisa da PERITUS IA neste momento.",
        );
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Buscar imóveis comparáveis
          </h2>

          <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-500">
            A PERITUS IA pesquisará possíveis amostras e
            apresentará as fontes encontradas para conferência.
            Nenhum imóvel será incluído na pesquisa sem a sua
            seleção.
          </p>
        </div>

        <button
          type="button"
          onClick={pesquisar}
          disabled={isPending}
          className="inline-flex h-11 shrink-0 items-center justify-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending
            ? "Pesquisando..."
            : pesquisaExecutada
              ? "Pesquisar novamente"
              : "Buscar amostras semelhantes"}
        </button>
      </div>

      {!pesquisaExecutada ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
          Clique em{" "}
          <strong>
            Buscar amostras semelhantes
          </strong>{" "}
          para iniciar a pesquisa inteligente.
        </div>
      ) : (
        <ResultadosAmostrasIa
          candidatos={candidatos}
          mensagemPesquisa={
            mensagemPesquisa
          }
        />
      )}
    </div>
  );
}