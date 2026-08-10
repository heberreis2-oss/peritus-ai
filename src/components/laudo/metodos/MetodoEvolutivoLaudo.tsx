import { LinhaLaudo } from "@/components/laudo/LinhaLaudo";
import { SecaoLaudo } from "@/components/laudo/SecaoLaudo";

type ValorNumerico =
  | number
  | {
      toString(): string;
    }
  | null
  | undefined;

type MetodoEvolutivoLaudoProps = {
  areaTerreno: ValorNumerico;
  valorUnitarioTerreno: ValorNumerico;
  valorTerreno: ValorNumerico;
  areaConstruida: ValorNumerico;
  custoUnitario: ValorNumerico;
  fatorDepreciacao: ValorNumerico;
  valorBenfeitorias: ValorNumerico;
  fatorComercializacao: ValorNumerico;
  valorCalculado: ValorNumerico;
  valorAdotado: ValorNumerico;
  observacoes?: string | null;
  numeroMemoria?: string;
  numeroDeterminacao?: string;
};

function converterNumero(
  valor: ValorNumerico,
): number | null {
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
  valor: number | null,
  casasDecimais = 2,
) {
  if (valor === null) {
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
  valor: number | null,
) {
  if (valor === null) {
    return "Não calculado";
  }

  return valor.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatarArea(
  valor: number | null,
) {
  if (
    valor === null ||
    valor <= 0
  ) {
    return "Não informada";
  }

  return `${formatarNumero(valor)} m²`;
}

function formatarValorUnitario(
  valor: number | null,
) {
  if (valor === null) {
    return "Não informado";
  }

  return `${formatarMoeda(valor)}/m²`;
}

export function MetodoEvolutivoLaudo({
  areaTerreno,
  valorUnitarioTerreno,
  valorTerreno,
  areaConstruida,
  custoUnitario,
  fatorDepreciacao,
  valorBenfeitorias,
  fatorComercializacao,
  valorCalculado,
  valorAdotado,
  observacoes,
  numeroMemoria = "6",
  numeroDeterminacao = "7",
}: MetodoEvolutivoLaudoProps) {
  const areaTerrenoNumero =
    converterNumero(
      areaTerreno,
    );

  const valorUnitarioTerrenoNumero =
    converterNumero(
      valorUnitarioTerreno,
    );

  const terreno =
    converterNumero(
      valorTerreno,
    );

  const area =
    converterNumero(
      areaConstruida,
    );

  const custo =
    converterNumero(
      custoUnitario,
    );

  const depreciacao =
    converterNumero(
      fatorDepreciacao,
    );

  const benfeitorias =
    converterNumero(
      valorBenfeitorias,
    );

  const comercializacao =
    converterNumero(
      fatorComercializacao,
    );

  const calculado =
    converterNumero(
      valorCalculado,
    );

  const adotado =
    converterNumero(
      valorAdotado,
    );

  const custoReproducao =
    area !== null &&
    custo !== null
      ? area * custo
      : null;

  const valorFinal =
    adotado ??
    calculado;

  const houveValorAdotado =
    adotado !== null &&
    calculado !== null &&
    Math.abs(
      adotado - calculado,
    ) > 0.01;

  return (
    <>
      <SecaoLaudo
        numero={numeroMemoria}
        titulo="Memória do Método Evolutivo"
      >
        <p className="text-justify">
          O valor do imóvel foi determinado
          pelo Método Evolutivo, mediante a
          composição do valor do terreno com
          o valor depreciado das benfeitorias,
          seguida da aplicação do fator de
          comercialização adotado.
        </p>

        <dl className="mt-5">
          <LinhaLaudo
            titulo="Área do terreno"
            valor={formatarArea(
              areaTerrenoNumero,
            )}
          />

          <LinhaLaudo
            titulo="Valor unitário do terreno"
            valor={formatarValorUnitario(
              valorUnitarioTerrenoNumero,
            )}
          />

          <LinhaLaudo
            titulo="Valor total do terreno"
            valor={formatarMoeda(
              terreno,
            )}
          />

          <LinhaLaudo
            titulo="Área construída"
            valor={formatarArea(
              area,
            )}
          />

          <LinhaLaudo
            titulo="Custo unitário"
            valor={formatarValorUnitario(
              custo,
            )}
          />

          <LinhaLaudo
            titulo="Custo de reprodução"
            valor={formatarMoeda(
              custoReproducao,
            )}
          />

          <LinhaLaudo
            titulo="Fator de depreciação"
            valor={formatarNumero(
              depreciacao,
              4,
            )}
          />

          <LinhaLaudo
            titulo="Valor das benfeitorias"
            valor={formatarMoeda(
              benfeitorias,
            )}
          />

          <LinhaLaudo
            titulo="Fator de comercialização"
            valor={formatarNumero(
              comercializacao,
              4,
            )}
          />
        </dl>

        <div className="mt-6 break-inside-avoid border border-zinc-300 bg-zinc-50 p-5">
          <p className="text-sm font-bold uppercase tracking-wide text-zinc-800">
            Memória de cálculo
          </p>

          <div className="mt-4 space-y-5 text-sm leading-6 text-zinc-800">
            <div>
              <p className="font-semibold text-zinc-950">
                1. Valor do terreno
              </p>

              <p className="mt-1">
                {formatarArea(
                  areaTerrenoNumero,
                )}{" "}
                ×{" "}
                {formatarValorUnitario(
                  valorUnitarioTerrenoNumero,
                )}{" "}
                ={" "}
                <strong>
                  {formatarMoeda(
                    terreno,
                  )}
                </strong>
              </p>
            </div>

            <div>
              <p className="font-semibold text-zinc-950">
                2. Custo de reprodução
              </p>

              <p className="mt-1">
                {formatarArea(
                  area,
                )}{" "}
                ×{" "}
                {formatarValorUnitario(
                  custo,
                )}{" "}
                ={" "}
                <strong>
                  {formatarMoeda(
                    custoReproducao,
                  )}
                </strong>
              </p>
            </div>

            <div>
              <p className="font-semibold text-zinc-950">
                3. Valor depreciado das benfeitorias
              </p>

              <p className="mt-1">
                {formatarMoeda(
                  custoReproducao,
                )}{" "}
                ×{" "}
                {formatarNumero(
                  depreciacao,
                  4,
                )}{" "}
                ={" "}
                <strong>
                  {formatarMoeda(
                    benfeitorias,
                  )}
                </strong>
              </p>
            </div>

            <div>
              <p className="font-semibold text-zinc-950">
                4. Valor do imóvel
              </p>

              <p className="mt-1">
                ({" "}
                {formatarMoeda(
                  terreno,
                )}{" "}
                +{" "}
                {formatarMoeda(
                  benfeitorias,
                )}{" "}
                ) ×{" "}
                {formatarNumero(
                  comercializacao,
                  4,
                )}{" "}
                ={" "}
                <strong>
                  {formatarMoeda(
                    calculado,
                  )}
                </strong>
              </p>
            </div>
          </div>
        </div>

        {observacoes?.trim() ? (
          <div className="mt-5 break-inside-avoid border border-zinc-300 p-4">
            <p className="font-semibold text-zinc-900">
              Observações técnicas
            </p>

            <p className="mt-2 whitespace-pre-line text-justify">
              {observacoes.trim()}
            </p>
          </div>
        ) : null}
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
                  Valor do terreno
                </th>

                <td className="px-4 py-3 text-right font-semibold">
                  {formatarMoeda(
                    terreno,
                  )}
                </td>
              </tr>

              <tr className="border-b border-zinc-300">
                <th className="bg-zinc-100 px-4 py-3 text-left">
                  Valor das benfeitorias
                </th>

                <td className="px-4 py-3 text-right font-semibold">
                  {formatarMoeda(
                    benfeitorias,
                  )}
                </td>
              </tr>

              <tr className="border-b border-zinc-300">
                <th className="bg-zinc-100 px-4 py-3 text-left">
                  Fator de comercialização
                </th>

                <td className="px-4 py-3 text-right font-semibold">
                  {formatarNumero(
                    comercializacao,
                    4,
                  )}
                </td>
              </tr>

              <tr
                className={
                  houveValorAdotado
                    ? "border-b border-zinc-300"
                    : ""
                }
              >
                <th className="bg-zinc-100 px-4 py-3 text-left">
                  Valor calculado
                </th>

                <td className="px-4 py-3 text-right font-semibold">
                  {formatarMoeda(
                    calculado,
                  )}
                </td>
              </tr>

              {houveValorAdotado ? (
                <tr>
                  <th className="bg-zinc-900 px-4 py-4 text-left text-white">
                    Valor adotado
                  </th>

                  <td className="bg-zinc-900 px-4 py-4 text-right text-lg font-bold text-white">
                    {formatarMoeda(
                      valorFinal,
                    )}
                  </td>
                </tr>
              ) : (
                <tr>
                  <th className="bg-zinc-900 px-4 py-4 text-left text-white">
                    Valor do imóvel
                  </th>

                  <td className="bg-zinc-900 px-4 py-4 text-right text-lg font-bold text-white">
                    {formatarMoeda(
                      valorFinal,
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {houveValorAdotado ? (
          <p className="mt-4 text-justify text-xs leading-5 text-zinc-600">
            O valor adotado difere do valor
            matematicamente calculado e deve
            estar acompanhado da respectiva
            justificativa técnica nas
            observações da avaliação.
          </p>
        ) : null}
      </SecaoLaudo>
    </>
  );
}