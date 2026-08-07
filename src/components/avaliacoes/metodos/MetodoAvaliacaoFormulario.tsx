"use client";

import FormularioMetodoEvolutivo from "./FormularioMetodoEvolutivo";

type MetodoAvaliacaoFormularioProps = {
  metodo: string;
  modo: "novo" | "editar";
  avaliacaoId?: string;
};

function normalizarMetodo(
  metodo: string,
) {
  return metodo
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export default function MetodoAvaliacaoFormulario({
  metodo,
  modo,
  avaliacaoId,
}: MetodoAvaliacaoFormularioProps) {
  const metodoNormalizado =
    normalizarMetodo(metodo);

  if (!metodoNormalizado) {
    return null;
  }

  if (
    metodoNormalizado.includes(
      "EVOLUTIVO",
    )
  ) {
    if (
      modo === "editar" &&
      avaliacaoId
    ) {
      return (
        <FormularioMetodoEvolutivo
          avaliacaoId={avaliacaoId}
        />
      );
    }

    return (
      <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-amber-950">
          Método Evolutivo
        </h3>

        <p className="mt-2 text-sm leading-6 text-amber-900">
          Salve primeiro os dados gerais da
          avaliação. Depois, abra a avaliação
          para preencher e calcular o Método
          Evolutivo.
        </p>
      </section>
    );
  }

  if (
    metodoNormalizado.includes(
      "COMPARATIVO",
    )
  ) {
    return null;
  }

  return (
    <section className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-blue-950">
        Método selecionado
      </h3>

      <p className="mt-2 text-sm leading-6 text-blue-900">
        O formulário técnico específico deste
        método será disponibilizado na próxima
        etapa de implementação.
      </p>
    </section>
  );
}