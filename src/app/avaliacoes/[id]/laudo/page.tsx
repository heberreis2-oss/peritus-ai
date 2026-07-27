import Link from "next/link";
import { notFound } from "next/navigation";

import { obterPesquisaPrincipal } from "@/actions/pesquisaMercado";
import { ImprimirLaudoButton } from "@/components/avaliacoes/ImprimirLaudoButton";
import { concluirAvaliacao } from "@/lib/calculos/conclusaoAvaliacao";
import { prisma } from "@/lib/prisma";

type LaudoPageProps = {
  params: Promise<{
    id: string;
  }>;
};

type ValorDecimal = {
  toString(): string;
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

function formatarEnum(
  valor: string | null | undefined,
) {
  if (!valor) {
    return "Não informado";
  }

  return valor
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letra) =>
      letra.toUpperCase(),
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

function obterAreaAvalianda(imovel: {
  tipo: string;
  areaTerreno: ValorDecimal | null;
  areaConstruida: ValorDecimal | null;
  areaPrivativa: ValorDecimal | null;
}) {
  const areaTerreno =
    converterNumero(
      imovel.areaTerreno,
    );

  const areaConstruida =
    converterNumero(
      imovel.areaConstruida,
    );

  const areaPrivativa =
    converterNumero(
      imovel.areaPrivativa,
    );

  if (imovel.tipo === "TERRENO") {
    return {
      valor:
        areaTerreno ??
        areaConstruida ??
        areaPrivativa ??
        0,

      descricao:
        "Área do terreno",
    };
  }

  if (
    imovel.tipo ===
    "APARTAMENTO"
  ) {
    return {
      valor:
        areaPrivativa ??
        areaConstruida ??
        areaTerreno ??
        0,

      descricao:
        "Área privativa",
    };
  }

  return {
    valor:
      areaConstruida ??
      areaPrivativa ??
      areaTerreno ??
      0,

    descricao:
      "Área construída",
  };
}

function montarEndereco(imovel: {
  logradouro: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  estado: string | null;
}) {
  return (
    [
      imovel.logradouro,
      imovel.numero,
      imovel.complemento,
      imovel.bairro,
      imovel.cidade,
      imovel.estado,
    ]
      .filter(Boolean)
      .join(", ") ||
    "Não informado"
  );
}

function SecaoLaudo({
  numero,
  titulo,
  children,
}: {
  numero: string;
  titulo: string;
  children: React.ReactNode;
}) {
  return (
    <section className="break-inside-avoid">
      <h2 className="border-b border-zinc-400 pb-2 text-base font-bold uppercase tracking-wide text-zinc-950">
        {numero}. {titulo}
      </h2>

      <div className="mt-4 text-sm leading-7 text-zinc-800">
        {children}
      </div>
    </section>
  );
}

function LinhaLaudo({
  titulo,
  valor,
}: {
  titulo: string;
  valor: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 border-b border-zinc-200 py-2 last:border-b-0 sm:grid-cols-[220px_1fr]">
      <dt className="font-semibold text-zinc-700">
        {titulo}
      </dt>

      <dd className="text-zinc-900">
        {valor}
      </dd>
    </div>
  );
}

export default async function LaudoPage({
  params,
}: LaudoPageProps) {
  const { id } = await params;

  const [avaliacao, pesquisa] =
    await Promise.all([
      prisma.avaliacao.findUnique({
        where: {
          id,
        },

        include: {
          cliente: {
            select: {
              nome: true,
              cpfCnpj: true,
              email: true,
              telefone: true,
            },
          },

          imovel: {
            select: {
              codigo: true,
              titulo: true,
              tipo: true,

              logradouro: true,
              numero: true,
              complemento: true,
              bairro: true,
              cidade: true,
              estado: true,

              areaTerreno: true,
              areaConstruida: true,
              areaPrivativa: true,
            },
          },
        },
      }),

      obterPesquisaPrincipal(id),
    ]);

  if (!avaliacao) {
    notFound();
  }

  const area =
    avaliacao.imovel
      ? obterAreaAvalianda(
          avaliacao.imovel,
        )
      : {
          valor: 0,
          descricao:
            "Área avalianda",
        };

  const resultado =
    pesquisa &&
    avaliacao.imovel
      ? concluirAvaliacao({
          areaAvalianda:
            area.valor,

          amostras:
            pesquisa.amostras.map(
              (amostra) => ({
                id: amostra.id,

                valorHomogeneizado:
                  amostra.valorHomogeneizado,
              }),
            ),
        })
      : null;

  const endereco =
    avaliacao.imovel
      ? montarEndereco(
          avaliacao.imovel,
        )
      : "Imóvel não vinculado";

  const valorFinal =
    resultado?.valorFinal ??
    converterNumero(
      avaliacao.valorAvaliado,
    );

  const valorUnitario =
    resultado
      ?.valorUnitarioAdotado ??
    converterNumero(
      avaliacao.valorMetroQuadrado,
    );

  return (
    <main className="min-h-screen bg-zinc-100 print:bg-white">
      <div className="mx-auto max-w-[210mm] px-4 py-6 print:max-w-none print:p-0">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            href={`/avaliacoes/${id}/resultado`}
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
          >
            Voltar ao resultado
          </Link>

          <ImprimirLaudoButton />
        </div>

        <article className="bg-white px-8 py-10 shadow-sm print:px-0 print:py-0 print:shadow-none sm:px-12">
          <header className="flex min-h-[220mm] flex-col justify-between border border-zinc-300 px-8 py-10 text-center print:min-h-[240mm] print:break-after-page">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.35em] text-zinc-500">
                Peritus
              </p>

              <p className="mt-2 text-xs uppercase tracking-widest text-zinc-500">
                Sistema de Avaliação Imobiliária
              </p>
            </div>

            <div>
              <h1 className="text-3xl font-bold uppercase leading-tight text-zinc-950">
                Laudo de Avaliação
                Imobiliária
              </h1>

              <p className="mt-5 text-base font-semibold text-zinc-700">
                {avaliacao.titulo}
              </p>

              <p className="mt-2 text-sm text-zinc-500">
                Código da avaliação:{" "}
                {avaliacao.codigo}
              </p>
            </div>

            <div className="space-y-2 text-sm text-zinc-700">
              <p>
                <strong>
                  Imóvel:
                </strong>{" "}
                {avaliacao.imovel
                  ?.titulo ??
                  "Não informado"}
              </p>

              <p>
                <strong>
                  Endereço:
                </strong>{" "}
                {endereco}
              </p>

              <p>
                <strong>
                  Data de referência:
                </strong>{" "}
                {formatarData(
                  avaliacao.dataReferencia,
                )}
              </p>
            </div>
          </header>

          <div className="mt-14 space-y-12 print:mt-0">
            <SecaoLaudo
              numero="1"
              titulo="Identificação da avaliação"
            >
              <dl>
                <LinhaLaudo
                  titulo="Código"
                  valor={
                    avaliacao.codigo
                  }
                />

                <LinhaLaudo
                  titulo="Título"
                  valor={
                    avaliacao.titulo
                  }
                />

                <LinhaLaudo
                  titulo="Finalidade"
                  valor={formatarEnum(
                    avaliacao.finalidade,
                  )}
                />

                <LinhaLaudo
                  titulo="Status"
                  valor={formatarEnum(
                    avaliacao.status,
                  )}
                />

                <LinhaLaudo
                  titulo="Data de referência"
                  valor={formatarData(
                    avaliacao.dataReferencia,
                  )}
                />

                <LinhaLaudo
                  titulo="Método de avaliação"
                  valor={
                    avaliacao.metodoAvaliacao ??
                    "Método comparativo direto de dados de mercado"
                  }
                />
              </dl>
            </SecaoLaudo>

            <SecaoLaudo
              numero="2"
              titulo="Identificação do solicitante"
            >
              <dl>
                <LinhaLaudo
                  titulo="Nome"
                  valor={
                    avaliacao.cliente
                      ?.nome ??
                    "Não informado"
                  }
                />

                <LinhaLaudo
                  titulo="CPF/CNPJ"
                  valor={
                    avaliacao.cliente
                      ?.cpfCnpj ??
                    "Não informado"
                  }
                />

                <LinhaLaudo
                  titulo="E-mail"
                  valor={
                    avaliacao.cliente
                      ?.email ??
                    "Não informado"
                  }
                />

                <LinhaLaudo
                  titulo="Telefone"
                  valor={
                    avaliacao.cliente
                      ?.telefone ??
                    "Não informado"
                  }
                />
              </dl>
            </SecaoLaudo>

            <SecaoLaudo
              numero="3"
              titulo="Identificação do imóvel avaliando"
            >
              <dl>
                <LinhaLaudo
                  titulo="Código do imóvel"
                  valor={
                    avaliacao.imovel
                      ?.codigo ??
                    "Não informado"
                  }
                />

                <LinhaLaudo
                  titulo="Descrição"
                  valor={
                    avaliacao.imovel
                      ?.titulo ??
                    "Não informado"
                  }
                />

                <LinhaLaudo
                  titulo="Tipologia"
                  valor={formatarEnum(
                    avaliacao.imovel?.tipo,
                  )}
                />

                <LinhaLaudo
                  titulo="Endereço"
                  valor={endereco}
                />

                <LinhaLaudo
                  titulo="Área do terreno"
                  valor={formatarArea(
                    converterNumero(
                      avaliacao.imovel
                        ?.areaTerreno,
                    ),
                  )}
                />

                <LinhaLaudo
                  titulo="Área construída"
                  valor={formatarArea(
                    converterNumero(
                      avaliacao.imovel
                        ?.areaConstruida,
                    ),
                  )}
                />

                <LinhaLaudo
                  titulo="Área privativa"
                  valor={formatarArea(
                    converterNumero(
                      avaliacao.imovel
                        ?.areaPrivativa,
                    ),
                  )}
                />

                <LinhaLaudo
                  titulo="Área adotada"
                  valor={
                    area.valor > 0
                      ? `${formatarArea(
                          area.valor,
                        )} — ${area.descricao}`
                      : `Não informada — ${area.descricao}`
                  }
                />
              </dl>
            </SecaoLaudo>

            <SecaoLaudo
              numero="4"
              titulo="Objetivo e finalidade"
            >
              <p className="text-justify">
                O presente laudo tem
                por objetivo determinar
                o valor de mercado do
                imóvel avaliando,
                considerando suas
                características físicas,
                sua localização, a data
                de referência e os
                elementos disponíveis no
                mercado imobiliário.
              </p>

              <p className="mt-4 text-justify">
                A finalidade declarada
                para esta avaliação é{" "}
                <strong>
                  {formatarEnum(
                    avaliacao.finalidade,
                  )}
                </strong>
                .
              </p>
            </SecaoLaudo>

            <SecaoLaudo
              numero="5"
              titulo="Metodologia"
            >
              <p className="text-justify">
                Para a determinação do
                valor de mercado foi
                adotado o Método
                Comparativo Direto de
                Dados de Mercado, com
                base em amostras de
                imóveis com
                características
                comparáveis ao bem
                avaliando.
              </p>

              <p className="mt-4 text-justify">
                Os valores unitários das
                amostras foram submetidos
                a tratamento estatístico.
                Quando identificados
                elementos discrepantes,
                foi aplicado o critério
                de Chauvenet para o
                saneamento da amostra.
              </p>
            </SecaoLaudo>

            <SecaoLaudo
              numero="6"
              titulo="Pesquisa de mercado"
            >
              {pesquisa ? (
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
              ) : (
                <p>
                  Não foi definida uma
                  pesquisa principal
                  para esta avaliação.
                </p>
              )}
            </SecaoLaudo>

            <SecaoLaudo
              numero="7"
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
                <p>
                  O tratamento
                  estatístico não pôde
                  ser realizado por
                  ausência de dados.
                </p>
              )}
            </SecaoLaudo>

            <SecaoLaudo
              numero="8"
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

                    <tr className="border-b border-zinc-300">
                      <th className="bg-zinc-100 px-4 py-3 text-left">
                        Valor unitário
                        adotado
                      </th>

                      <td className="px-4 py-3 text-right font-semibold">
                        {formatarValorUnitario(
                          valorUnitario,
                        )}
                      </td>
                    </tr>

                    <tr className="border-b border-zinc-300">
                      <th className="bg-zinc-100 px-4 py-3 text-left">
                        Valor calculado
                      </th>

                      <td className="px-4 py-3 text-right font-semibold">
                        {formatarMoeda(
                          resultado
                            ?.valorCalculado,
                        )}
                      </td>
                    </tr>

                    <tr>
                      <th className="bg-zinc-900 px-4 py-4 text-left text-white">
                        Valor de mercado
                        adotado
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

            <SecaoLaudo
              numero="9"
              titulo="Conclusão"
            >
              {resultado
                ?.conclusaoTextual ? (
                <p className="text-justify">
                  {
                    resultado.conclusaoTextual
                  }
                </p>
              ) : (
                <p className="text-justify">
                  Não foi possível
                  elaborar a conclusão
                  automática devido à
                  ausência de dados
                  suficientes para o
                  cálculo.
                </p>
              )}

              {valorFinal !== null ? (
                <div className="mt-8 border-2 border-zinc-900 px-6 py-5 text-center">
                  <p className="text-sm font-semibold uppercase tracking-wide">
                    Valor de mercado do
                    imóvel
                  </p>

                  <p className="mt-2 text-3xl font-bold">
                    {formatarMoeda(
                      valorFinal,
                    )}
                  </p>
                </div>
              ) : null}
            </SecaoLaudo>

            <SecaoLaudo
              numero="10"
              titulo="Responsabilidade técnica"
            >
              <p className="text-justify">
                O presente trabalho foi
                elaborado com base nas
                informações disponíveis,
                nas características
                cadastradas do imóvel e
                nos elementos da
                pesquisa de mercado
                vinculada à avaliação.
              </p>

              <div className="mx-auto mt-20 max-w-md text-center">
                <div className="border-t border-zinc-900 pt-3">
                  <p className="font-semibold">
                    {avaliacao.responsavelTecnico ??
                      "Responsável técnico"}
                  </p>

                  <p className="text-sm text-zinc-600">
                    {avaliacao.registroProfissional ??
                      "Registro profissional não informado"}
                  </p>
                </div>
              </div>
            </SecaoLaudo>
          </div>
        </article>
      </div>
    </main>
  );
}