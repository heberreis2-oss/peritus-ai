"use client";

import { excluirAvaliacao } from "@/actions/avaliacoes";
import { useRouter } from "next/navigation";
import {
  useState,
  useTransition,
} from "react";

type ExcluirAvaliacaoButtonProps = {
  avaliacaoId: string;
  avaliacaoTitulo: string;
  redirecionarPara?: string;
  className?: string;
};

export function ExcluirAvaliacaoButton({
  avaliacaoId,
  avaliacaoTitulo,
  redirecionarPara,
  className,
}: ExcluirAvaliacaoButtonProps) {
  const router = useRouter();

  const [
    mensagemErro,
    setMensagemErro,
  ] = useState<string | null>(null);

  const [
    pendente,
    iniciarTransicao,
  ] = useTransition();

  function confirmarExclusao() {
    if (pendente) {
      return;
    }

    const confirmado = window.confirm(
      `Deseja enviar o trabalho "${avaliacaoTitulo}" para a lixeira?\n\nEle poderá ser restaurado durante 7 dias.`,
    );

    if (!confirmado) {
      return;
    }

    setMensagemErro(null);

    iniciarTransicao(async () => {
      const resultado =
        await excluirAvaliacao(
          avaliacaoId,
        );

      if (!resultado.sucesso) {
        setMensagemErro(
          resultado.mensagem,
        );

        return;
      }

      if (redirecionarPara) {
        router.push(
          redirecionarPara,
        );
      }

      router.refresh();
    });
  }

  return (
    <div>
      <button
        type="button"
        onClick={confirmarExclusao}
        disabled={pendente}
        className={
          className ??
          "rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
        }
      >
        {pendente
          ? "Enviando..."
          : "Excluir agora"}
      </button>

      {mensagemErro ? (
        <p
          role="alert"
          className="mt-2 max-w-xs text-left text-xs text-rose-700"
        >
          {mensagemErro}
        </p>
      ) : null}
    </div>
  );
}
