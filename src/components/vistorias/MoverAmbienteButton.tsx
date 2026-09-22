"use client";

import {
  reordenarAmbiente,
  type AmbienteActionState,
} from "@/actions/ambiente";
import { ArrowDown, ArrowUp } from "lucide-react";
import { useActionState } from "react";

const estadoInicial: AmbienteActionState = {
  sucesso: false,
  mensagem: "",
};

type Props = {
  avaliacaoId: string;
  vistoriaId: string;
  ambienteId: string;
  direcao: "subir" | "descer";
  desabilitado?: boolean;
};

export default function MoverAmbienteButton({
  avaliacaoId,
  vistoriaId,
  ambienteId,
  direcao,
  desabilitado = false,
}: Props) {
  const actionComContexto = reordenarAmbiente.bind(
    null,
    avaliacaoId,
    vistoriaId,
    ambienteId,
    direcao,
  );

  const [estado, formAction, pendente] = useActionState(
    actionComContexto,
    estadoInicial,
  );

  const subindo = direcao === "subir";
  const Icone = subindo ? ArrowUp : ArrowDown;
  const texto = subindo ? "Subir" : "Descer";

  return (
    <form action={formAction}>
      <button
        type="submit"
        disabled={desabilitado || pendente}
        title={`${texto} ambiente`}
        aria-label={`${texto} ambiente`}
        className="inline-flex h-9 items-center justify-center gap-1 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Icone className="h-4 w-4" />
        {pendente ? "Movendo..." : texto}
      </button>

      {estado.mensagem && !estado.sucesso ? (
        <p className="mt-1 text-xs text-red-600">
          {estado.mensagem}
        </p>
      ) : null}
    </form>
  );
}