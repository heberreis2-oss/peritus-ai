"use client";

import { CheckCircle2 } from "lucide-react";
import { useState, useTransition } from "react";

import { finalizarPesquisaMercado } from "@/app/avaliacoes/[id]/pesquisas/actions";

const ERRO_PAGINA_DESATUALIZADA =
  "O sistema foi atualizado enquanto esta página estava aberta. Recarregue a página e tente novamente.";

function mensagemErroFinalizacao(error: unknown): string {
  if (!(error instanceof Error)) {
    return "Não foi possível finalizar a pesquisa.";
  }

  if (
    error.message.includes("Server Components render") ||
    error.message.includes("Failed to find Server Action")
  ) {
    return ERRO_PAGINA_DESATUALIZADA;
  }

  return error.message;
}

type FinalizarPesquisaButtonProps = {
  avaliacaoId: string;
  pesquisaId: string;
  titulo: string;
  quantidadeAmostras: number;
  status: string;
};

export default function FinalizarPesquisaButton({
  avaliacaoId,
  pesquisaId,
  titulo,
  quantidadeAmostras,
  status,
}: FinalizarPesquisaButtonProps) {
  const [pendente, iniciarTransicao] =
    useTransition();

  const [erro, setErro] =
    useState<string | null>(null);

  const concluida =
    status === "CONCLUIDA";

  const cancelada =
    status === "CANCELADA";

  function handleFinalizar() {
    if (quantidadeAmostras < 1) {
      setErro(
        "Cadastre pelo menos uma amostra antes de finalizar a pesquisa.",
      );

      return;
    }

    const confirmado = window.confirm(
      `Deseja finalizar a pesquisa "${titulo}"?\n\nDepois disso, o fluxo da avaliação avançará para a etapa de laudo.`,
    );

    if (!confirmado) {
      return;
    }

    setErro(null);

    iniciarTransicao(async () => {
      try {
        await finalizarPesquisaMercado(
          avaliacaoId,
          pesquisaId,
        );
      } catch (error) {
        console.error(
          "Erro ao finalizar pesquisa:",
          error,
        );

        setErro(mensagemErroFinalizacao(error));
      }
    });
  }

  if (concluida) {
    return (
      <div className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700">
        <CheckCircle2 className="h-5 w-5" />
        Pesquisa finalizada
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-2 sm:items-end">
      <button
        type="button"
        onClick={handleFinalizar}
        disabled={
          pendente ||
          cancelada ||
          quantidadeAmostras < 1
        }
        className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-emerald-700 px-5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <CheckCircle2 className="h-5 w-5" />

        {pendente
          ? "Finalizando..."
          : "Finalizar pesquisa"}
      </button>

      {quantidadeAmostras < 1 &&
      !cancelada ? (
        <p className="text-xs text-amber-700">
          Cadastre pelo menos uma amostra.
        </p>
      ) : null}

      {cancelada ? (
        <p className="text-xs text-red-600">
          Uma pesquisa cancelada não pode ser finalizada.
        </p>
      ) : null}

      {erro ? (
        <div className="flex max-w-sm flex-col items-start gap-2 sm:items-end">
          <p role="alert" className="text-xs text-red-600">
            {erro}
          </p>

          {erro === ERRO_PAGINA_DESATUALIZADA ? (
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="text-xs font-semibold text-blue-700 underline underline-offset-2"
            >
              Recarregar página
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
