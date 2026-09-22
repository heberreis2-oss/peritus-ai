"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import {
  useState,
  useTransition,
} from "react";

import { excluirPesquisaMercado } from "../actions";

type BotaoExcluirPesquisaProps = {
  pesquisaId: string;
  titulo: string;
};

export default function BotaoExcluirPesquisa({
  pesquisaId,
  titulo,
}: BotaoExcluirPesquisaProps) {
  const router = useRouter();

  const [pendente, iniciarTransicao] =
    useTransition();

  const [erro, setErro] =
    useState<string | null>(null);

  function handleExcluir() {
    const confirmado = window.confirm(
      `Deseja realmente excluir a pesquisa "${titulo}"?\n\nA pesquisa será cancelada e ocultada da listagem. As amostras serão preservadas.`,
    );

    if (!confirmado) {
      return;
    }

    setErro(null);

    iniciarTransicao(async () => {
      try {
        await excluirPesquisaMercado(
          pesquisaId,
        );

        router.refresh();
      } catch (error) {
        console.error(
          "Erro ao excluir pesquisa:",
          error,
        );

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível excluir a pesquisa.",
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
        title="Excluir pesquisa"
        aria-label={`Excluir pesquisa ${titulo}`}
        className="inline-flex items-center justify-center gap-1 text-sm font-semibold text-red-600 transition hover:text-red-800 disabled:cursor-not-allowed disabled:opacity-50"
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