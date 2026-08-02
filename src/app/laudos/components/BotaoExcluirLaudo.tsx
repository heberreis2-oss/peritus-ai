"use client";

import { useRouter } from "next/navigation";
import {
  useState,
  useTransition,
} from "react";

import { excluirLaudo } from "../actions";

type BotaoExcluirLaudoProps = {
  laudoId: string;
  titulo: string;
};

export default function BotaoExcluirLaudo({
  laudoId,
  titulo,
}: BotaoExcluirLaudoProps) {
  const router = useRouter();

  const [pendente, iniciarTransicao] =
    useTransition();

  const [erro, setErro] =
    useState<string | null>(null);

  function handleExcluir() {
    const confirmado = window.confirm(
      `Deseja realmente excluir o laudo "${titulo}"?\n\nO laudo será cancelado e ocultado da listagem principal.`,
    );

    if (!confirmado) {
      return;
    }

    setErro(null);

    iniciarTransicao(async () => {
      try {
        await excluirLaudo(laudoId);

        router.refresh();
      } catch (error) {
        console.error(
          "Erro ao excluir laudo:",
          error,
        );

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível excluir o laudo.",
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
        title="Excluir laudo"
        aria-label={`Excluir laudo ${titulo}`}
        className="inline-flex h-9 items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 text-sm font-semibold text-red-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <span>
          {pendente
            ? "Excluindo..."
            : "Excluir"}
        </span>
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