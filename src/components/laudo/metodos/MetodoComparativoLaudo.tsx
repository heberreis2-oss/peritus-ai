import { LinhaLaudo } from "@/components/laudo/LinhaLaudo";
import { SecaoLaudo } from "@/components/laudo/SecaoLaudo";
import { TabelaAmostrasLaudo } from "@/components/laudo/TabelaAmostrasLaudo";

type ValorDecimal = {
  toString(): string;
};

type PesquisaComparativa = {
  codigo: string;
  titulo: string;
  dataPesquisa: Date | null;
  bairroRegiao: string | null;
  cidade: string | null;
  estado: string | null;
  amostras: Array<{
    id: string;
    endereco: string | null;
    bairro: string | null;
    cidade: string | null;
    area: number | ValorDecimal | null;
    valorOferta: number | ValorDecimal | null;
    valorMetroQuadrado: number | ValorDecimal | null;
    valorHomogeneizado: number | ValorDecimal | null;
    fonte: string | null;
  }>;
};

type ResultadoComparativo = {
  quantidadeAmostras: number;
  quantidadeAceitas: number;
  quantidadeExcluidas: number;
  quantidadeIgnoradas: number;
  coeficienteVariacao: number | null;
  houveSaneamento: boolean;
  valorCalculado: number | null;
  analise: {
    amostrasExcluidas: Array<{
      id: string;
    }>;
  };
  determinacao: {
    memoriaCalculo: {
      formula: string;
      expressao: string | null;
    };
  };
};

type MetodoComparativoLaudoProps = {
  pesquisa: PesquisaComparativa | null;
  resultado: ResultadoComparativo | null;
  area: {
    valor: number;
    descricao: string;
  };
  valorUnitario: number | null;
  valorFinal: number | null;
  numeroPesquisa?: string;
  numeroTratamento?: string;
  numeroDeterminacao?: string;
};

function converterNumero(
  valor:
    | number
    | ValorDecimal
    | null
    | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return null;
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(valor.toString());

  return Number.isFinite(numero)
    ? numero
    : null;
}

function formatarNumero(
  valor: number | null | undefined,
  casasDecimais = 2,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  return valor.toLocaleString("pt-BR", {
    minimumFractionDigits:
      casasDecimais,
    maximumFractionDigits:
      casasDecimais,
  });
}

function formatarMoeda(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não calculado";
  }

  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatarPercentual(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não calculado";
  }

  return `${formatarNumero(valor)}%`;
}

function formatarData(
  valor: Date | null | undefined,
) {
  if (!valor) {
    return "Não informada";
  }

  return valor.toLocaleDateString(
    "pt-BR",
  );
}

function formatarArea(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined ||
    valor <= 0
  ) {
    return "Não informada";
  }

  return `${formatarNumero(valor)} m²`;
}

function formatarValorUnitario(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não calculado";
  }

  return `${formatarMoeda(valor)}/m²`;
}

export function MetodoComparativoLaudo({
  pesquisa,
  resultado,
  area,
  valorUnitario,
  valorFinal,
  numeroPesquisa = "6",
  numeroTratamento = "7",
  numeroDeterminacao = "8",
}: MetodoComparativoLaudoProps) {
  const idsAmostrasExcluidas =
    new Set(
      resultado?.analise.amostrasExcluidas.map(
        (amostra) => amostra.id,
      ) ?? [],
    );

  return (
    <>
<SecaoLaudo
  numero={numeroPesquisa}
  titulo="Pesquisa de mercado"
>
  {pesquisa ? (
    <div>
      <dl>
      <LinhaLaudo
        titulo="Código da pesquisa"
        valor={
          pesquisa.codigo
        }
      />

      <LinhaLaudo
        titulo="Título"
        valor={
          pesquisa.titulo
        }
      />

      <LinhaLaudo
        titulo="Data da pesquisa"
        valor={formatarData(
          pesquisa.dataPesquisa,
        )}
      />

      <LinhaLaudo
        titulo="Região pesquisada"
        valor={
          [
            pesquisa.bairroRegiao,
            pesquisa.cidade,
            pesquisa.estado,
          ]
            .filter(Boolean)
            .join(", ") ||
          "Não informada"
        }
      />

      <LinhaLaudo
        titulo="Amostras cadastradas"
        valor={
          pesquisa.amostras
            .length
        }
      />

      <LinhaLaudo
        titulo="Amostras aceitas"
        valor={
          resultado
            ?.quantidadeAceitas ??
          0
        }
      />

      <LinhaLaudo
        titulo="Amostras excluídas"
        valor={
          resultado
            ?.quantidadeExcluidas ??
          0
        }
      />

      <LinhaLaudo
        titulo="Amostras ignoradas"
        valor={
          resultado
            ?.quantidadeIgnoradas ??
          0
        }
      />
      </dl>

      <TabelaAmostrasLaudo
        amostras={pesquisa.amostras.map(
          (amostra) => ({
            id: amostra.id,
            endereco: amostra.endereco,
            bairro: amostra.bairro,
            cidade: amostra.cidade,
            area: converterNumero(amostra.area),
            valorOferta: converterNumero(
              amostra.valorOferta,
            ),
            valorMetroQuadrado: converterNumero(
              amostra.valorMetroQuadrado,
            ),
            valorHomogeneizado: converterNumero(
              amostra.valorHomogeneizado,
            ),
            fonte: amostra.fonte,
            situacao:
              idsAmostrasExcluidas.has(amostra.id)
                ? "EXCLUIDA_CHAUVENET"
                : "ACEITA",
          }),
        )}
      />
    </div>
  ) : (
    <p>
      Não foi definida uma
      pesquisa principal
      para esta avaliação.
    </p>
  )}
</SecaoLaudo>

<SecaoLaudo
  numero={numeroTratamento}
  titulo="Tratamento estatístico"
>
  {resultado ? (
    <dl>
      <LinhaLaudo
        titulo="Quantidade inicial"
        valor={
          resultado
            .quantidadeAmostras
        }
      />

      <LinhaLaudo
        titulo="Quantidade final"
        valor={
          resultado
            .quantidadeAceitas
        }
      />

      <LinhaLaudo
        titulo="Coeficiente de variação"
        valor={formatarPercentual(
          resultado.coeficienteVariacao,
        )}
      />

      <LinhaLaudo
        titulo="Saneamento"
        valor={
          resultado.houveSaneamento
            ? "Aplicado com exclusão de amostras discrepantes"
            : "Não houve exclusão de amostras"
        }
      />

      <LinhaLaudo
        titulo="Valor unitário adotado"
        valor={formatarValorUnitario(
          valorUnitario,
        )}
      />
    </dl>
  ) : (
    <div className="space-y-3">
      <p className="text-justify">
        Não houve tratamento
        estatístico automático
        nesta emissão, pois não
        existe pesquisa principal
        com dados suficientes
        vinculada à avaliação.
      </p>

      {valorUnitario !== null ? (
        <dl>
          <LinhaLaudo
            titulo="Valor unitário informado na avaliação"
            valor={formatarValorUnitario(
              valorUnitario,
            )}
          />
        </dl>
      ) : null}
    </div>
  )}
</SecaoLaudo>

<SecaoLaudo
  numero={numeroDeterminacao}
  titulo="Determinação do valor"
>
  <div className="overflow-hidden border border-zinc-400">
    <table className="w-full border-collapse text-sm">
      <tbody>
        <tr className="border-b border-zinc-300">
          <th className="w-1/2 bg-zinc-100 px-4 py-3 text-left">
            Área avalianda
          </th>

          <td className="px-4 py-3 text-right font-semibold">
            {formatarArea(
              area.valor,
            )}
          </td>
        </tr>

        {valorUnitario !== null ? (
          <tr className="border-b border-zinc-300">
            <th className="bg-zinc-100 px-4 py-3 text-left">
              {resultado
                ? "Valor unitário adotado"
                : "Valor unitário informado"}
            </th>

            <td className="px-4 py-3 text-right font-semibold">
              {formatarValorUnitario(
                valorUnitario,
              )}
            </td>
          </tr>
        ) : null}

        {resultado?.valorCalculado !==
        null &&
        resultado?.valorCalculado !==
          undefined ? (
          <tr className="border-b border-zinc-300">
            <th className="bg-zinc-100 px-4 py-3 text-left">
              Valor calculado
            </th>

            <td className="px-4 py-3 text-right font-semibold">
              {formatarMoeda(
                resultado.valorCalculado,
              )}
            </td>
          </tr>
        ) : null}

        <tr>
          <th className="bg-zinc-900 px-4 py-4 text-left text-white">
            {resultado
              ? "Valor de mercado adotado"
              : "Valor informado na avaliação"}
          </th>

          <td className="bg-zinc-900 px-4 py-4 text-right text-lg font-bold text-white">
            {formatarMoeda(
              valorFinal,
            )}
          </td>
        </tr>
      </tbody>
    </table>
  </div>

  {resultado
    ?.determinacao
    .memoriaCalculo
    .expressao ? (
    <div className="mt-5 border border-zinc-300 bg-zinc-50 p-4">
      <p className="font-semibold">
        Memória de cálculo
      </p>

      <p className="mt-2">
        {
          resultado
            .determinacao
            .memoriaCalculo
            .formula
        }
      </p>

      <p>
        {
          resultado
            .determinacao
            .memoriaCalculo
            .expressao
        }
      </p>
    </div>
  ) : null}
</SecaoLaudo>
    </>
  );
}