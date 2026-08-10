"use client";

import FormularioMetodoEvolutivo, {
  type CalculoEvolutivoInitialData,
} from "./FormularioMetodoEvolutivo";

import FormularioMetodoInvolutivo from "./FormularioMetodoInvolutivo";

import FormularioValorLocativo from "./FormularioValorLocativo";

import FormularioMetodoQuantificacaoCusto, {
  type CalculoQuantificacaoCustoInitialData,
} from "@/components/FormularioMetodoQuantificacaoCusto";

export type PesquisaEvolutivoOption = {
  id: string;
  codigo: string;
  titulo: string;
  tipologia: string | null;
  quantidadeElementos: number;
  valorUnitarioReferencia: number | null;
};

export type PesquisaInvolutivoOption = {
  id: string;
  codigo: string;
  titulo: string;
  tipologia: string | null;
  quantidadeElementos: number;
  valorUnitarioReferencia: number | null;
};

export type PesquisaLocacaoOption = {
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

export type CalculoValorLocativoInitialData = {
  pesquisaMercadoId: string;
  areaAdotada: string;
  valorUnitarioReferencia: string;
  valorLocativoCalculado: string;
  valorAdotado: string;
  justificativaAreaAdotada: string;
  observacoes: string;
};

type MetodoAvaliacaoFormularioProps = {
  metodo: string;
  modo: "novo" | "editar";
  avaliacaoId?: string;
  finalidade?: string;

  pesquisasEvolutivo?: PesquisaEvolutivoOption[];
  calculoEvolutivoInicial?: CalculoEvolutivoInitialData;

  pesquisasInvolutivo?: PesquisaInvolutivoOption[];
  calculoInvolutivoInicial?: CalculoInvolutivoInitialData;

  pesquisasLocacao?: PesquisaLocacaoOption[];
  calculoValorLocativoInicial?: CalculoValorLocativoInitialData;

  calculoQuantificacaoCustoInicial?: CalculoQuantificacaoCustoInitialData;

  areaTerrenoCadastrada?: string;
  areaConstruidaCadastrada?: string;
  areaPrivativaCadastrada?: string;
};

function normalizarMetodo(
  metodo: string,
) {
  return metodo
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    );
}

function normalizarFinalidade(
  finalidade?: string,
) {
  return (
    finalidade
      ?.trim()
      .toUpperCase()
      .normalize("NFD")
      .replace(
        /[\u0300-\u036f]/g,
        "",
      ) ?? ""
  );
}

export default function MetodoAvaliacaoFormulario({
  metodo,
  modo,
  avaliacaoId,
  finalidade,

  pesquisasEvolutivo = [],
  calculoEvolutivoInicial,

  pesquisasInvolutivo = [],
  calculoInvolutivoInicial,

  pesquisasLocacao = [],
  calculoValorLocativoInicial,

  calculoQuantificacaoCustoInicial,

  areaTerrenoCadastrada,
  areaConstruidaCadastrada,
  areaPrivativaCadastrada,
}: MetodoAvaliacaoFormularioProps) {
  const metodoNormalizado =
    normalizarMetodo(
      metodo,
    );

  const finalidadeNormalizada =
    normalizarFinalidade(
      finalidade,
    );

  if (!metodoNormalizado) {
    return null;
  }

  if (
    finalidadeNormalizada ===
      "LOCACAO" &&
    metodoNormalizado.includes(
      "COMPARATIVO",
    )
  ) {
    if (
      modo === "editar" &&
      avaliacaoId
    ) {
      return (
        <FormularioValorLocativo
          avaliacaoId={
            avaliacaoId
          }
          pesquisas={
            pesquisasLocacao
          }
          initialData={
            calculoValorLocativoInicial
          }
          areaPrivativaCadastrada={
            areaPrivativaCadastrada
          }
        />
      );
    }

    return (
      <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-amber-950">
          Avaliação do Valor Locativo
        </h3>

        <p className="mt-2 text-sm leading-6 text-amber-900">
          Salve primeiro os dados gerais da avaliação.
          Depois, abra a avaliação para cadastrar a
          pesquisa de locação e calcular o valor
          locativo mensal.
        </p>
      </section>
    );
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
          avaliacaoId={
            avaliacaoId
          }
          initialData={
            calculoEvolutivoInicial
          }
          pesquisas={
            pesquisasEvolutivo
          }
          areaTerrenoCadastrada={
            areaTerrenoCadastrada
          }
          areaConstruidaCadastrada={
            areaConstruidaCadastrada
          }
        />
      );
    }

    return (
      <section className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-amber-950">
          Método Evolutivo
        </h3>

        <p className="mt-2 text-sm leading-6 text-amber-900">
          Salve primeiro os dados gerais da avaliação.
          Depois, abra a avaliação para preencher e
          calcular o Método Evolutivo.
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
          avaliacaoId={
            avaliacaoId
          }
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
          Salve primeiro os dados gerais da avaliação.
          Depois, abra a avaliação para preencher e
          calcular o Método Involutivo.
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
          avaliacaoId={
            avaliacaoId
          }
          initialData={
            calculoQuantificacaoCustoInicial
          }
          areaConstruidaCadastrada={
            areaConstruidaCadastrada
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
          Salve primeiro os dados gerais da avaliação.
          Depois, abra a avaliação para preencher e
          calcular o Método da Quantificação do Custo.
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

  return null;
}