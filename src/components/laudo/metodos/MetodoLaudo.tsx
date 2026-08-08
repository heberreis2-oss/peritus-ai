"use client";

import { MetodoComparativoLaudo } from "@/components/laudo/metodos/MetodoComparativoLaudo";
import { MetodoEvolutivoLaudo } from "@/components/laudo/metodos/MetodoEvolutivoLaudo";
import { LinhaLaudo } from "@/components/laudo/LinhaLaudo";
import { SecaoLaudo } from "@/components/laudo/SecaoLaudo";

type ValorNumerico =
  | number
  | {
      toString(): string;
    }
  | null
  | undefined;

type PesquisaInvolutivo =
  | {
      id: string;
      codigo: string;
      titulo: string;
      tipologia: string | null;
      cidade: string | null;
      estado: string | null;
      bairroRegiao: string | null;
      status: string;
      _count: {
        amostras: number;
      };
    }
  | null;

type CalculoInvolutivo =
  | {
      pesquisaMercadoId: string | null;
      areaComercializavel: ValorNumerico;
      valorUnitarioReferencia: ValorNumerico;
      receitaGeralVendas: ValorNumerico;
      custosUrbanizacao: ValorNumerico;
      custosConstrucao: ValorNumerico;
      despesasAdicionais: ValorNumerico;
      lucroEmpreendedor: ValorNumerico;
      valorCalculado: ValorNumerico;
      valorAdotado: ValorNumerico;
      observacoes: string | null;
    }
  | null;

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

  calculoInvolutivo: CalculoInvolutivo;
  pesquisaInvolutivo: PesquisaInvolutivo;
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

function converterNumero(
  valor: ValorNumerico,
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
      : Number(
          valor.toString(),
        );

  return Number.isFinite(numero)
    ? numero
    : null;
}

function formatarNumero(
  valor: number | null,
  casas = 2,
) {
  if (valor === null) {
    return "Não informado";
  }

  return valor.toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits:
        casas,
      maximumFractionDigits:
        casas,
    },
  );
}

function formatarMoeda(
  valor: number | null,
) {
  if (valor === null) {
    return "Não calculado";
  }

  return valor.toLocaleString(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );
}

function formatarArea(
  valor: number | null,
) {
  return valor === null
    ? "Não informada"
    : `${formatarNumero(valor)} m²`;
}

function formatarValorUnitario(
  valor: number | null,
) {
  return valor === null
    ? "Não calculado"
    : `${formatarMoeda(valor)}/m²`;
}

function formatarPercentualFator(
  valor: number | null,
) {
  if (valor === null) {
    return "Não informado";
  }

  return new Intl.NumberFormat(
    "pt-BR",
    {
      style: "percent",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  ).format(valor);
}

function formatarEnum(
  valor: string | null | undefined,
) {
  if (!valor) {
    return "Não informado";
  }

  return valor
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(
      /\b\w/g,
      (letra) =>
        letra.toUpperCase(),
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
  calculoInvolutivo,
  pesquisaInvolutivo,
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
        <SecaoLaudo
          numero="6"
          titulo="Método Evolutivo"
        >
          <p className="text-sm text-zinc-600">
            O Método Evolutivo foi
            selecionado, mas ainda não
            existe cálculo evolutivo salvo
            para esta avaliação.
          </p>
        </SecaoLaudo>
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

  if (
    metodoNormalizado.includes(
      "INVOLUTIVO",
    )
  ) {
    if (!calculoInvolutivo) {
      return (
        <SecaoLaudo
          numero="6"
          titulo="Método Involutivo"
        >
          <p className="text-sm text-zinc-600">
            O Método Involutivo foi
            selecionado, mas ainda não
            existe cálculo involutivo salvo
            para esta avaliação.
          </p>
        </SecaoLaudo>
      );
    }

    const areaComercializavel =
      converterNumero(
        calculoInvolutivo.areaComercializavel,
      );

    const valorUnitarioReferencia =
      converterNumero(
        calculoInvolutivo.valorUnitarioReferencia,
      );

    const receitaGeralVendas =
      converterNumero(
        calculoInvolutivo.receitaGeralVendas,
      );

    const custosUrbanizacao =
      converterNumero(
        calculoInvolutivo.custosUrbanizacao,
      );

    const custosConstrucao =
      converterNumero(
        calculoInvolutivo.custosConstrucao,
      );

    const despesasAdicionais =
      converterNumero(
        calculoInvolutivo.despesasAdicionais,
      );

    const lucroEmpreendedor =
      converterNumero(
        calculoInvolutivo.lucroEmpreendedor,
      );

    const valorCalculado =
      converterNumero(
        calculoInvolutivo.valorCalculado,
      );

    const valorAdotado =
      converterNumero(
        calculoInvolutivo.valorAdotado,
      );

    const custosTotais =
      custosUrbanizacao !== null &&
      custosConstrucao !== null &&
      despesasAdicionais !== null
        ? custosUrbanizacao +
          custosConstrucao +
          despesasAdicionais
        : null;

    const valorLucro =
      receitaGeralVendas !== null &&
      lucroEmpreendedor !== null
        ? receitaGeralVendas *
          lucroEmpreendedor
        : null;

    const regiao =
      pesquisaInvolutivo
        ? [
            pesquisaInvolutivo.bairroRegiao,
            pesquisaInvolutivo.cidade,
            pesquisaInvolutivo.estado,
          ]
            .filter(Boolean)
            .join(" — ")
        : "";

    return (
      <>
        <SecaoLaudo
          numero="6"
          titulo="Pesquisa de mercado e empreendimento hipotético"
        >
          <p className="text-justify">
            Para a aplicação do Método
            Involutivo foi adotado um
            empreendimento hipotético
            compatível com o aproveitamento
            considerado para o terreno. A
            pesquisa de mercado abaixo
            fundamenta o valor unitário de
            comercialização do produto
            imobiliário projetado.
          </p>

          <dl className="mt-6">
            <LinhaLaudo
              titulo="Pesquisa utilizada"
              valor={
                pesquisaInvolutivo
                  ? `${pesquisaInvolutivo.codigo} — ${pesquisaInvolutivo.titulo}`
                  : "Não localizada"
              }
            />

            <LinhaLaudo
              titulo="Produto pesquisado"
              valor={formatarEnum(
                pesquisaInvolutivo
                  ?.tipologia,
              )}
            />

            <LinhaLaudo
              titulo="Região pesquisada"
              valor={
                regiao ||
                "Não informada"
              }
            />

            <LinhaLaudo
              titulo="Elementos cadastrados"
              valor={
                pesquisaInvolutivo
                  ? pesquisaInvolutivo
                      ._count.amostras
                  : "Não informado"
              }
            />

            <LinhaLaudo
              titulo="Área comercializável do empreendimento"
              valor={formatarArea(
                areaComercializavel,
              )}
            />

            <LinhaLaudo
              titulo="Valor unitário de referência"
              valor={formatarValorUnitario(
                valorUnitarioReferencia,
              )}
            />
          </dl>
        </SecaoLaudo>

        <SecaoLaudo
          numero="7"
          titulo="Memória de cálculo do Método Involutivo"
        >
          <p className="text-justify">
            A Receita Geral de Vendas
            resulta da multiplicação da área
            comercializável pelo valor
            unitário de referência. Do VGV
            são deduzidos os custos de
            urbanização, os custos de
            construção, as despesas
            adicionais e a remuneração do
            empreendedor.
          </p>

          <div className="mt-6 border border-zinc-300 bg-zinc-50 p-5 print:break-inside-avoid">
            <p className="text-sm font-bold text-zinc-900">
              Formação do VGV
            </p>

            <p className="mt-2 text-sm text-zinc-700">
              {formatarArea(
                areaComercializavel,
              )}{" "}
              ×{" "}
              {formatarValorUnitario(
                valorUnitarioReferencia,
              )}{" "}
              ={" "}
              <strong>
                {formatarMoeda(
                  receitaGeralVendas,
                )}
              </strong>
            </p>
          </div>

          <dl className="mt-6">
            <LinhaLaudo
              titulo="Receita Geral de Vendas — VGV"
              valor={formatarMoeda(
                receitaGeralVendas,
              )}
            />

            <LinhaLaudo
              titulo="Custos de urbanização"
              valor={formatarMoeda(
                custosUrbanizacao,
              )}
            />

            <LinhaLaudo
              titulo="Custos de construção"
              valor={formatarMoeda(
                custosConstrucao,
              )}
            />

            <LinhaLaudo
              titulo="Despesas adicionais"
              valor={formatarMoeda(
                despesasAdicionais,
              )}
            />

            <LinhaLaudo
              titulo="Custos totais"
              valor={formatarMoeda(
                custosTotais,
              )}
            />

            <LinhaLaudo
              titulo="Taxa de lucro do empreendedor"
              valor={formatarPercentualFator(
                lucroEmpreendedor,
              )}
            />

            <LinhaLaudo
              titulo="Lucro do empreendedor"
              valor={formatarMoeda(
                valorLucro,
              )}
            />
          </dl>

          <div className="mt-6 border-l-4 border-l-blue-700 bg-blue-50 p-5 print:break-inside-avoid">
            <p className="text-xs font-black uppercase tracking-wide text-blue-800">
              Expressão do valor residual
            </p>

            <p className="mt-2 text-sm leading-6 text-blue-950">
              Valor residual = VGV − custos
              totais − lucro do empreendedor
            </p>

            <p className="mt-2 text-sm font-semibold text-blue-950">
              {formatarMoeda(
                receitaGeralVendas,
              )}{" "}
              −{" "}
              {formatarMoeda(
                custosTotais,
              )}{" "}
              −{" "}
              {formatarMoeda(
                valorLucro,
              )}{" "}
              ={" "}
              {formatarMoeda(
                valorCalculado,
              )}
            </p>
          </div>
        </SecaoLaudo>

        <SecaoLaudo
          numero="8"
          titulo="Determinação do valor pelo Método Involutivo"
        >
          <dl>
            <LinhaLaudo
              titulo="Valor residual calculado"
              valor={formatarMoeda(
                valorCalculado,
              )}
            />

            <LinhaLaudo
              titulo="Valor adotado"
              valor={formatarMoeda(
                valorAdotado ??
                  valorCalculado,
              )}
            />
          </dl>

          {calculoInvolutivo.observacoes ? (
            <div className="mt-6 border border-zinc-300 bg-zinc-50 p-5 print:break-inside-avoid">
              <p className="text-xs font-bold uppercase tracking-wide text-zinc-600">
                Observações técnicas
              </p>

              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-700">
                {
                  calculoInvolutivo.observacoes
                }
              </p>
            </div>
          ) : null}
        </SecaoLaudo>
      </>
    );
  }

  return (
    <MetodoComparativoLaudo
      pesquisa={pesquisa}
      resultado={resultado}
      area={area}
      valorUnitario={
        valorUnitario
      }
      valorFinal={valorFinal}
    />
  );
}