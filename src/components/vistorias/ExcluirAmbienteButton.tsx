"use client";

import {
  excluirAmbiente,
  type AmbienteActionState,
} from "@/actions/ambiente";
import { useActionState } from "react";

const estadoInicial: AmbienteActionState = {
  sucesso: false,
  mensagem: "",
};

type ExcluirAmbienteButtonProps = {
  avaliacaoId: string;
  vistoriaId: string;
  ambienteId: string;
  ambienteNome: string;
};

export default function ExcluirAmbienteButton({
  avaliacaoId,
  vistoriaId,
  ambienteId,
  ambienteNome,
}: ExcluirAmbienteButtonProps) {
  const excluirAmbienteComContexto = excluirAmbiente.bind(
    null,
    avaliacaoId,
    vistoriaId,
    ambienteId,
  );

  const [estado, formAction, pendente] = useActionState(
    excluirAmbienteComContexto,
    estadoInicial,
  );

  function confirmarExclusao(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    const confirmou = window.confirm(
      `Tem certeza que deseja excluir o ambiente "${ambienteNome}"?\n\nEsta ação não poderá ser desfeita.`,
    );

    if (!confirmou) {
      event.preventDefault();
    }
  }

  return (
    <div>
      <form
        action={formAction}
        onSubmit={confirmarExclusao}
      >
        <button
          type="submit"
          disabled={pendente}
          className="inline-flex items-center justify-center rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pendente
            ? "Excluindo..."
            : "Excluir ambiente"}
        </button>
      </form>

      {estado.mensagem && !estado.sucesso ? (
        <p
          role="alert"
          className="mt-2 max-w-sm text-sm text-red-600"
        >
          {estado.mensagem}
        </p>
      ) : null}
    </div>
  );
}