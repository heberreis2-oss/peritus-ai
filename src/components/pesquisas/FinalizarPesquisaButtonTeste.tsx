"use client";

import { CheckCircle2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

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
  const router = useRouter();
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
        const resposta = await fetch(
          `/api/avaliacoes/${encodeURIComponent(avaliacaoId)}/pesquisas/${encodeURIComponent(pesquisaId)}/finalizar`,
          {
            method: "POST",
          },
        );

        const resultado = (await resposta.json()) as {
          sucesso?: boolean;
          mensagem?: string;
        };

        if (!resposta.ok || !resultado.sucesso) {
          throw new Error(
            resultado.mensagem ??
              "Não foi possível finalizar a pesquisa.",
          );
        }

        router.push(`/avaliacoes/${avaliacaoId}`);
        router.refresh();
      } catch (error) {
        console.error(
          "Erro ao finalizar pesquisa:",
          error,
        );

        setErro(
          error instanceof Error
            ? error.message
            : "Não foi possível finalizar a pesquisa.",
        );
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
        <p role="alert" className="max-w-sm text-xs text-red-600">
          {erro}
        </p>
      ) : null}
    </div>
  );
}
