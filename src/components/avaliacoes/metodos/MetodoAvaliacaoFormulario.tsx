"use client";

import FormularioMetodoEvolutivo from "./FormularioMetodoEvolutivo";
import FormularioMetodoInvolutivo from "./FormularioMetodoInvolutivo";
import FormularioMetodoQuantificacaoCusto, {
  type CalculoQuantificacaoCustoInitialData,
} from "@/components/FormularioMetodoQuantificacaoCusto";

export type PesquisaInvolutivoOption = {
  id: string;
  codigo: string;
  titulo: string;
  tipologia: string | null;
  quantidadeElementos: number;
  valorUnitarioReferencia: number | null;
};

export type CalculoInvolutivoInitialData = {
  pesquisaMercadoId: string;
  areaComercializavel: string;
  valorUnitarioReferencia: string;
  receitaGeralVendas: string;
  custosUrbanizacao: string;
  custosConstrucao: string;
  despesasAdicionais: string;
  lucroEmpreendedor: string;
  valorAdotado: string;
  observacoes: string;
};

type MetodoAvaliacaoFormularioProps = {
  metodo: string;
  modo: "novo" | "editar";
  avaliacaoId?: string;

  pesquisasInvolutivo?: PesquisaInvolutivoOption[];

  calculoInvolutivoInicial?: CalculoInvolutivoInitialData;

  calculoQuantificacaoCustoInicial?: CalculoQuantificacaoCustoInitialData;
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
  pesquisasInvolutivo = [],
  calculoInvolutivoInicial,
  calculoQuantificacaoCustoInicial,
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
      "INVOLUTIVO",
    )
  ) {
    if (
      modo === "editar" &&
      avaliacaoId
    ) {
      return (
        <FormularioMetodoInvolutivo
          avaliacaoId={avaliacaoId}
          pesquisas={
            pesquisasInvolutivo
          }
          initialData={
            calculoInvolutivoInicial
          }
        />
      );
    }

    return (
      <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-amber-950">
          Método Involutivo
        </h3>

        <p className="mt-2 text-sm leading-6 text-amber-900">
          Salve primeiro os dados gerais da
          avaliação. Depois, abra a avaliação
          para preencher e calcular o Método
          Involutivo.
        </p>
      </section>
    );
  }

  if (
    metodoNormalizado.includes(
      "QUANTIFICACAO",
    ) ||
    metodoNormalizado.includes(
      "CUSTO",
    )
  ) {
    if (
      modo === "editar" &&
      avaliacaoId
    ) {
      return (
        <FormularioMetodoQuantificacaoCusto
          avaliacaoId={avaliacaoId}
          initialData={
            calculoQuantificacaoCustoInicial
          }
        />
      );
    }

    return (
      <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-amber-950">
          Método da Quantificação do Custo
        </h3>

        <p className="mt-2 text-sm leading-6 text-amber-900">
          Salve primeiro os dados gerais da
          avaliação. Depois, abra a avaliação
          para preencher e calcular o Método
          da Quantificação do Custo.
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