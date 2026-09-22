"use client";

import { excluirAmostraMercado } from "@/actions/amostraMercado";

type ExcluirAmostraButtonProps = {
  avaliacaoId: string;
  pesquisaId: string;
  amostraId: string;
};

export default function ExcluirAmostraButton({
  avaliacaoId,
  pesquisaId,
  amostraId,
}: ExcluirAmostraButtonProps) {
  return (
    <form
      action={excluirAmostraMercado}
      onSubmit={(event) => {
        const confirmou = window.confirm(
          "Deseja realmente excluir esta amostra?",
        );

        if (!confirmou) {
          event.preventDefault();
        }
      }}
    >
      <input
        type="hidden"
        name="avaliacaoId"
        value={avaliacaoId}
      />

      <input
        type="hidden"
        name="pesquisaId"
        value={pesquisaId}
      />

      <input
        type="hidden"
        name="amostraId"
        value={amostraId}
      />

      <button
        type="submit"
        className="text-sm font-semibold text-red-600 transition hover:text-red-800"
      >
        Excluir
      </button>
    </form>
  );
}