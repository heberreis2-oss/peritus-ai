"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import {
  marcarPesquisaComoPrincipal,
} from "@/actions/pesquisaMercado";

type PesquisaPrincipalButtonProps = {
  pesquisaId: string;
  principal: boolean;
};

export default function PesquisaPrincipalButton({
  pesquisaId,
  principal,
}: PesquisaPrincipalButtonProps) {
  const router = useRouter();

  const [pendente, iniciarTransicao] =
    useTransition();

  const [mensagem, setMensagem] =
    useState<string | null>(null);

  const [erro, setErro] =
    useState(false);

  function handlePrincipal() {
    if (principal) {
      return;
    }

    setMensagem(null);
    setErro(false);

    iniciarTransicao(async () => {
      try {
        const resultado =
          await marcarPesquisaComoPrincipal(
            pesquisaId,
          );

        setMensagem(resultado.mensagem);
        setErro(!resultado.sucesso);

        if (resultado.sucesso) {
          router.refresh();
        }
      } catch (error) {
        console.error(
          "Erro ao definir pesquisa principal:",
          error,
        );

        setErro(true);
        setMensagem(
          "Não foi possível definir esta pesquisa como principal.",
        );
      }
    });
  }

  if (principal) {
    return (
      <div className="inline-flex h-11 items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 px-5 text-sm font-semibold text-emerald-700">
        ✓ Pesquisa principal
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-2">
      <button
        type="button"
        onClick={handlePrincipal}
        disabled={pendente}
        className="inline-flex h-11 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 px-5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {pendente
          ? "Definindo..."
          : "Definir como principal"}
      </button>

      {mensagem ? (
        <p
          className={`text-xs ${
            erro
              ? "text-red-600"
              : "text-emerald-700"
          }`}
        >
          {mensagem}
        </p>
      ) : null}
    </div>
  );
}