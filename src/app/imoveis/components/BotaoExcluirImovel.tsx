"use client";

import { excluirImovel } from "../actions";
import { useRouter } from "next/navigation";
import {
  useState,
  useTransition,
} from "react";

type BotaoExcluirImovelProps = {
  imovelId: string;
  nomeImovel: string;
};

export default function BotaoExcluirImovel({
  imovelId,
  nomeImovel,
}: BotaoExcluirImovelProps) {
  const router = useRouter();

  const [mensagemErro, setMensagemErro] =
    useState<string | null>(null);

  const [pending, startTransition] =
    useTransition();

  function handleExcluir() {
    const confirmado = window.confirm(
      `Deseja realmente excluir o imóvel "${nomeImovel}"?\n\nO imóvel será desativado, mas avaliações, laudos, fotos e vistorias permanecerão preservados.`,
    );

    if (!confirmado) {
      return;
    }

    setMensagemErro(null);

    startTransition(async () => {
      try {
        await excluirImovel(imovelId);
        router.refresh();
      } catch (error) {
        console.error(
          "Erro ao excluir imóvel:",
          error,
        );

        setMensagemErro(
          error instanceof Error
            ? error.message
            : "Não foi possível excluir o imóvel.",
        );
      }
    });
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        onClick={handleExcluir}
        disabled={pending}
        className="rounded-lg bg-red-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Excluindo..." : "Excluir"}
      </button>

      {mensagemErro ? (
        <span
          role="alert"
          className="max-w-48 text-right text-xs text-red-600"
        >
          {mensagemErro}
        </span>
      ) : null}
    </div>
  );
}