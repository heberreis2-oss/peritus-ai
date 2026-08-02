"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { excluirMovimentacao } from "../actions";

type BotaoExcluirMovimentacaoProps = {
  movimentacaoId: string;
  descricao: string;
};

export default function BotaoExcluirMovimentacao({
  movimentacaoId,
  descricao,
}: BotaoExcluirMovimentacaoProps) {
  const router = useRouter();

  const [pendente, iniciarTransicao] =
    useTransition();

  const [erro, setErro] =
    useState<string | null>(null);

  function handleExcluir() {
    const confirmado = window.confirm(
      `Deseja realmente excluir a movimentação "${descricao}"?\n\nEla será cancelada e deixará de aparecer na listagem.`,
    );

    if (!confirmado) {
      return;
    }

    setErro(null);

    iniciarTransicao(async () => {
      try {
        await excluirMovimentacao(
          movimentacaoId,
        );

        router.refresh();
      } catch (error) {
        console.error(
          "Erro ao excluir movimentação:",
          error,
        );

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível excluir a movimentação.",
        );
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleExcluir}
        disabled={pendente}
        title="Excluir movimentação"
        aria-label={`Excluir movimentação ${descricao}`}
        className="inline-flex items-center gap-1 text-sm font-semibold text-red-600 transition hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Trash2 className="h-4 w-4" />

        {pendente
          ? "Excluindo..."
          : "Excluir"}
      </button>

      {erro ? (
        <span
          role="alert"
          className="max-w-64 text-right text-xs text-red-600"
        >
          {erro}
        </span>
      ) : null}
    </div>
  );
}