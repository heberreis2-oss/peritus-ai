"use client";

import {
  useRef,
  useState,
  useTransition,
} from "react";

import { executarPesquisaAmostrasIa } from "@/actions/pesquisaAmostrasIa";
import { consultarPesquisaAmostrasIa } from "@/actions/pesquisaAmostrasIa";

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

  const [
    mensagemPesquisa,
    setMensagemPesquisa,
  ] = useState<string | undefined>(
    undefined,
  );

  const [
    pesquisaExecutada,
    setPesquisaExecutada,
  ] = useState(false);

  const [
    versaoPesquisa,
    setVersaoPesquisa,
  ] = useState(0);

  const [isPending, startTransition] =
    useTransition();

  const pesquisaEmAndamentoRef =
    useRef(false);

  function pesquisar() {
    if (
      isPending ||
      pesquisaEmAndamentoRef.current
    ) {
      return;
    }

    /*
     * Trava síncrona contra cliques repetidos.
     *
     * O estado isPending depende da atualização
     * do React. O ref é alterado imediatamente,
     * evitando duas chamadas paralelas antes da
     * próxima renderização da interface.
     */
    pesquisaEmAndamentoRef.current = true;

    setMensagemPesquisa(undefined);

    startTransition(async () => {
      try {
        const resultado =
          await executarPesquisaAmostrasIa(
            avaliacaoId,
            pesquisaId,
          );

        if (!("jobId" in resultado) || !resultado.jobId) throw new Error(resultado.mensagem);
        setMensagemPesquisa(resultado.mensagem);
        const limite = Date.now() + 75_000;
        let conclusao = await consultarPesquisaAmostrasIa(resultado.jobId);
        while ((conclusao.status === "PENDENTE" || conclusao.status === "PROCESSANDO") && Date.now() < limite) {
          await new Promise((resolve) => setTimeout(resolve, 2_000));
          conclusao = await consultarPesquisaAmostrasIa(resultado.jobId);
          setMensagemPesquisa(conclusao.mensagem);
        }
        setPesquisaExecutada(true);
        setCandidatos(conclusao.candidatos);
        setMensagemPesquisa(conclusao.mensagem);

        /*
         * Cada nova pesquisa recria o componente
         * de resultados.
         *
         * Isso impede que candidatos selecionados
         * na pesquisa anterior permaneçam marcados
         * depois de clicar em "Pesquisar novamente".
         */
        setVersaoPesquisa(
          (versaoAtual) =>
            versaoAtual + 1,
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

        /*
         * Também limpa qualquer estado interno
         * dos resultados quando uma nova tentativa
         * termina com erro.
         */
        setVersaoPesquisa(
          (versaoAtual) =>
            versaoAtual + 1,
        );
      } finally {
        pesquisaEmAndamentoRef.current =
          false;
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
              : "Buscar com PERITUS AI"}
        </button>
      </div>

      {!pesquisaExecutada ? (
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
          Clique em{" "}
          <strong>
            Buscar com PERITUS AI
          </strong>{" "}
          para iniciar a pesquisa inteligente.
        </div>
      ) : (
        <ResultadosAmostrasIa
          key={versaoPesquisa}
          candidatos={candidatos}
          mensagemPesquisa={
            mensagemPesquisa
          }
        />
      )}
    </div>
  );
}
