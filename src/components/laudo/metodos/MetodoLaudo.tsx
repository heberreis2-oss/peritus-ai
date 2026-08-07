import { MetodoComparativoLaudo } from "@/components/laudo/metodos/MetodoComparativoLaudo";
import { MetodoEvolutivoLaudo } from "@/components/laudo/metodos/MetodoEvolutivoLaudo";

type ValorNumerico =
  | number
  | {
      toString(): string;
    }
  | null
  | undefined;

type MetodoLaudoProps = {
  metodo: string | null | undefined;

  pesquisa: Parameters<
    typeof MetodoComparativoLaudo
  >[0]["pesquisa"];

  resultado: Parameters<
    typeof MetodoComparativoLaudo
  >[0]["resultado"];

  area: {
    valor: number;
    descricao: string;
  };
  valorUnitario: number | null;
  valorFinal: number | null;

  calculoEvolutivo:
    | {
        valorTerreno: ValorNumerico;
        areaConstruida: ValorNumerico;
        custoUnitario: ValorNumerico;
        fatorDepreciacao: ValorNumerico;
        valorBenfeitorias: ValorNumerico;
        fatorComercializacao: ValorNumerico;
        valorCalculado: ValorNumerico;
        valorAdotado: ValorNumerico;
        observacoes: string | null;
      }
    | null;
};

function normalizarMetodo(
  metodo: string | null | undefined,
) {
  return (
    metodo
      ?.trim()
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") ??
    ""
  );
}

export function MetodoLaudo({
  metodo,
  pesquisa,
  resultado,
  area,
  valorUnitario,
  valorFinal,
  calculoEvolutivo,
}: MetodoLaudoProps) {
  const metodoNormalizado =
    normalizarMetodo(metodo);

  if (
    metodoNormalizado.includes(
      "EVOLUTIVO",
    )
  ) {
    if (!calculoEvolutivo) {
      return (
        <section className="break-inside-avoid border border-red-200 bg-red-50 p-5 text-sm text-red-900">
          O Método Evolutivo foi selecionado,
          mas ainda não existe cálculo
          evolutivo salvo para esta avaliação.
        </section>
      );
    }

    return (
      <MetodoEvolutivoLaudo
        valorTerreno={
          calculoEvolutivo.valorTerreno
        }
        areaConstruida={
          calculoEvolutivo.areaConstruida
        }
        custoUnitario={
          calculoEvolutivo.custoUnitario
        }
        fatorDepreciacao={
          calculoEvolutivo.fatorDepreciacao
        }
        valorBenfeitorias={
          calculoEvolutivo.valorBenfeitorias
        }
        fatorComercializacao={
          calculoEvolutivo
            .fatorComercializacao
        }
        valorCalculado={
          calculoEvolutivo.valorCalculado
        }
        valorAdotado={
          calculoEvolutivo.valorAdotado
        }
        observacoes={
          calculoEvolutivo.observacoes
        }
        numeroMemoria="6"
        numeroDeterminacao="7"
      />
    );
  }

  return (
    <MetodoComparativoLaudo
      pesquisa={pesquisa}
      resultado={resultado}
      area={area}
      valorUnitario={valorUnitario}
      valorFinal={valorFinal}
      numeroPesquisa="6"
      numeroTratamento="7"
      numeroDeterminacao="8"
    />
  );
}