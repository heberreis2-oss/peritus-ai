"use client";

import { excluirVistoria } from "../actions";

interface BotaoExcluirVistoriaProps {
  vistoriaId: string;
}

export default function BotaoExcluirVistoria({
  vistoriaId,
}: BotaoExcluirVistoriaProps) {
  return (
    <form
      action={excluirVistoria.bind(null, vistoriaId)}
      onSubmit={(event) => {
        const confirmar = window.confirm(
          "Deseja realmente excluir esta vistoria?"
        );

        if (!confirmar) {
          event.preventDefault();
        }
      }}
      className="inline"
    >
      <button
        type="submit"
        className="text-sm font-semibold text-red-600 hover:text-red-800"
      >
        Excluir
      </button>
    </form>
  );
}