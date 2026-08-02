import Link from "next/link";
import { notFound } from "next/navigation";

import { obterPesquisaPrincipal } from "@/actions/pesquisaMercado";
import { ImprimirLaudoButton } from "@/components/avaliacoes/ImprimirLaudoButton";
import { AssinaturaLaudo } from "@/components/laudo/AssinaturaLaudo";
import { CabecalhoRodapeLaudo } from "@/components/laudo/CabecalhoRodapeLaudo";
import { CaracterizacaoRegiaoLaudo } from "@/components/laudo/CaracterizacaoRegiaoLaudo";
import { CapaLaudo } from "@/components/laudo/CapaLaudo";
import { FundamentacaoNormativaLaudo } from "@/components/laudo/FundamentacaoNormativaLaudo";
import { LinhaLaudo } from "@/components/laudo/LinhaLaudo";
import { MemorialDescritivoLaudo } from "@/components/laudo/MemorialDescritivoLaudo";
import { QuadroResumoLaudo } from "@/components/laudo/QuadroResumoLaudo";
import { QuadroValorMercado } from "@/components/laudo/QuadroValorMercado";
import { RegistroFotografico } from "@/components/laudo/RegistroFotografico";
import { SecaoLaudo } from "@/components/laudo/SecaoLaudo";
import { SumarioLaudo } from "@/components/laudo/SumarioLaudo";
import { TabelaAmostrasLaudo } from "@/components/laudo/TabelaAmostrasLaudo";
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

function gerarConclusaoAlternativa({
  valorFinal,
  valorUnitario,
  areaAvalianda,
}: {
  valorFinal: number | null;
  valorUnitario: number | null;
  areaAvalianda: number;
}) {
  if (valorFinal === null) {
    return null;
  }

  const partes = [
    `Considerando os dados técnicos disponíveis e o valor adotado nesta avaliação, conclui-se que o valor de mercado do imóvel avaliando, na data de referência, corresponde a ${formatarMoeda(
      valorFinal,
    )}.`,
  ];

  if (
    valorUnitario !== null &&
    areaAvalianda > 0
  ) {
    partes.push(
      `O valor unitário considerado corresponde a ${formatarValorUnitario(
        valorUnitario,
      )}, aplicado à área avalianda de ${formatarArea(
        areaAvalianda,
      )}.`,
    );
  }

  partes.push(
    "Nesta emissão, a conclusão utiliza o valor registrado na avaliação, sem atribuir tratamento estatístico automático quando não houver pesquisa de mercado principal com dados suficientes.",
  );

  return partes.join(" ");
}


function normalizarMetodo(
  metodo: string | null | undefined,
) {
  return (
    metodo
      ?.trim()
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "") ?? ""
  );
}

function obterMetodologia(
  metodo: string | null | undefined,
  possuiTratamentoEstatistico: boolean,
) {
  const metodoNormalizado =
    normalizarMetodo(metodo);

  if (
    metodoNormalizado.includes(
      "EVOLUTIVO",
    )
  ) {
    return {
      nome:
        metodo?.trim() ||
        "Método Evolutivo",
      paragrafos: [
        "Para a determinação do valor do imóvel foi adotado o Método Evolutivo, mediante a composição do valor do terreno com o custo das benfeitorias existentes, considerando-se, quando aplicável, fatores de depreciação, conservação, funcionalidade e adequação ao mercado.",
        "O resultado foi analisado em conjunto com as características do imóvel, sua localização, padrão construtivo, estado de conservação e os elementos técnicos disponíveis na data de referência.",
      ],
    };
  }

  if (
    metodoNormalizado.includes(
      "INVOLUTIVO",
    )
  ) {
    return {
      nome:
        metodo?.trim() ||
        "Método Involutivo",
      paragrafos: [
        "Para a determinação do valor do imóvel foi adotado o Método Involutivo, com base no aproveitamento eficiente do bem, nas condições de mercado, nas possibilidades de parcelamento ou incorporação e nos custos necessários ao desenvolvimento hipotético do empreendimento.",
        "Foram considerados os elementos técnicos disponíveis, as características físicas e urbanísticas do imóvel e as condições observadas na data de referência.",
      ],
    };
  }

  if (
    metodoNormalizado.includes("RENDA")
  ) {
    return {
      nome:
        metodo?.trim() ||
        "Método da Renda",
      paragrafos: [
        "Para a determinação do valor do imóvel foi adotado o Método da Renda, com base na capitalização da renda líquida possível ou efetivamente gerada pelo bem, consideradas as condições de mercado e os riscos associados.",
        "A análise considerou os elementos disponíveis na data de referência, a capacidade de geração de renda do imóvel e os parâmetros compatíveis com sua tipologia e localização.",
      ],
    };
  }

  if (
    metodoNormalizado.includes(
      "CUSTO",
    ) ||
    metodoNormalizado.includes(
      "QUANTIFICACAO",
    )
  ) {
    return {
      nome:
        metodo?.trim() ||
        "Método da Quantificação do Custo",
      paragrafos: [
        "Para a determinação do valor das benfeitorias foi adotado o Método da Quantificação do Custo, considerando os custos necessários à reprodução ou substituição das construções e os ajustes técnicos aplicáveis.",
        "Foram observados o padrão construtivo, a idade aparente, o estado de conservação, a funcionalidade e os demais elementos técnicos disponíveis na data de referência.",
      ],
    };
  }

  if (
    metodoNormalizado.includes(
      "COMPARATIVO",
    ) ||
    possuiTratamentoEstatistico
  ) {
    return {
      nome:
        metodo?.trim() ||
        "Método Comparativo Direto de Dados de Mercado",
      paragrafos: [
        "Para a determinação do valor de mercado foi adotado o Método Comparativo Direto de Dados de Mercado, com base em elementos de imóveis com características comparáveis ao bem avaliando.",
        possuiTratamentoEstatistico
          ? "Os valores unitários das amostras foram submetidos a tratamento estatístico. Quando identificados elementos discrepantes, foi aplicado o critério de saneamento previsto no modelo de cálculo utilizado."
          : "Os elementos disponíveis foram analisados tecnicamente, sem atribuição de tratamento estatístico automático nesta emissão.",
      ],
    };
  }

  return {
    nome:
      metodo?.trim() ||
      "Método definido pelo avaliador",
    paragrafos: [
      `Para a determinação do valor do imóvel foi adotado o método ${metodo?.trim() || "definido pelo avaliador"}, considerando as características físicas do bem, sua localização, a finalidade da avaliação e os elementos técnicos disponíveis na data de referência.`,
      "Os critérios adotados foram compatibilizados com a natureza do imóvel e com as informações registradas na avaliação.",
    ],
  };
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

          vistorias: {
            orderBy: [
              {
                dataRealizada: "desc",
              },
              {
                criadoEm: "desc",
              },
            ],
            take: 1,
            select: {
              id: true,
              codigo: true,
              dataRealizada: true,
              fotos: {
                orderBy: [
                  {
                    ordem: "asc",
                  },
                  {
                    criadoEm: "asc",
                  },
                ],
                select: {
                  id: true,
                  arquivo: true,
                  legenda: true,
                  ambiente: true,
                  ambienteVistoria: {
                    select: {
                      nome: true,
                    },
                  },
                },
              },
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

  const metodologia =
    obterMetodologia(
      avaliacao.metodoAvaliacao,
      resultado !== null,
    );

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

  const conclusaoLaudo =
    resultado?.conclusaoTextual?.trim() ||
    gerarConclusaoAlternativa({
      valorFinal,
      valorUnitario,
      areaAvalianda: area.valor,
    });

  const vistoriaPrincipal =
    avaliacao.vistorias[0] ?? null;

  const fotosVistoria =
    vistoriaPrincipal?.fotos.map(
      (foto) => ({
        id: foto.id,
        arquivo: foto.arquivo,
        legenda: foto.legenda,
        ambiente:
          foto.ambienteVistoria?.nome ??
          foto.ambiente ??
          null,
      }),
    ) ?? [];

  const pendencias: string[] = [];

  if (!vistoriaPrincipal) {
    pendencias.push(
      "Vistoria não vinculada à avaliação.",
    );
  } else if (
    !vistoriaPrincipal.dataRealizada
  ) {
    pendencias.push(
      "Vistoria ainda não marcada como realizada.",
    );
  }

  if (fotosVistoria.length === 0) {
    pendencias.push(
      "Nenhuma fotografia foi cadastrada na vistoria.",
    );
  }

  if (!pesquisa) {
    pendencias.push(
      "Pesquisa de mercado principal não definida.",
    );
  } else if (
    pesquisa.amostras.length === 0
  ) {
    pendencias.push(
      "A pesquisa principal não possui amostras cadastradas.",
    );
  }

  if (!resultado) {
    pendencias.push(
      "Tratamento estatístico ainda não calculado.",
    );
  }

  if (valorFinal === null) {
    pendencias.push(
      "Valor de mercado ainda não calculado.",
    );
  }

  if (
    !avaliacao.responsavelTecnico?.trim()
  ) {
    pendencias.push(
      "Responsável técnico não informado.",
    );
  }

  if (
    !avaliacao.registroProfissional?.trim()
  ) {
    pendencias.push(
      "Registro profissional não informado.",
    );
  }

  const laudoEmRascunho =
    pendencias.length > 0;

  return (
    <main className="min-h-screen bg-zinc-100 print:bg-white">
      <CabecalhoRodapeLaudo
        codigoAvaliacao={avaliacao.codigo}
        responsavelTecnico={avaliacao.responsavelTecnico}
        cnai={avaliacao.registroProfissional}
      />

      <div className="mx-auto max-w-[210mm] px-4 py-6 print:max-w-none print:p-0">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <Link
            href={`/avaliacoes/${id}/resultado`}
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-700 transition hover:bg-zinc-50"
          >
            Voltar ao resultado
          </Link>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <span
              className={`inline-flex rounded-full border px-3 py-1.5 text-xs font-bold ${
                laudoEmRascunho
                  ? "border-red-200 bg-red-50 text-red-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {laudoEmRascunho
                ? "Rascunho — há pendências"
                : "Pronto para emissão final"}
            </span>

            <ImprimirLaudoButton />
          </div>
        </div>

        <article className="relative bg-white px-8 py-10 shadow-sm print:px-0 print:py-0 print:shadow-none sm:px-12">
          {laudoEmRascunho ? (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2 -rotate-[32deg] select-none text-[72px] font-black tracking-[0.18em] text-red-700/10 print:text-[92px]"
              >
                RASCUNHO
              </div>

              <section className="mb-8 border border-red-200 border-l-4 border-l-red-600 bg-red-50 p-5 text-red-900 print:break-inside-avoid">
                <p className="text-sm font-black uppercase tracking-wide">
                  Documento em rascunho — sem validade técnica
                </p>

                <p className="mt-2 text-sm leading-6">
                  Este laudo ainda possui pendências e não deve ser tratado como documento final.
                </p>

                <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                  {pendencias.map(
                    (pendencia) => (
                      <li key={pendencia}>
                        {pendencia}
                      </li>
                    ),
                  )}
                </ul>
              </section>
            </>
          ) : null}

          <CapaLaudo
            titulo={avaliacao.titulo}
            codigo={avaliacao.codigo}
            imovel={
              avaliacao.imovel?.titulo ??
              "Não informado"
            }
            endereco={endereco}
            dataReferencia={formatarData(
              avaliacao.dataReferencia,
            )}
          />

          <div className="mt-14 space-y-12 print:mt-0">
            <QuadroResumoLaudo
              codigo={avaliacao.codigo}
              cliente={avaliacao.cliente?.nome ?? "Não informado"}
              imovel={avaliacao.imovel?.titulo ?? "Não informado"}
              finalidade={formatarEnum(avaliacao.finalidade)}
              metodo={metodologia.nome}
              area={formatarArea(area.valor)}
              valor={formatarMoeda(valorFinal)}
              dataReferencia={formatarData(avaliacao.dataReferencia)}
            />

            <SumarioLaudo />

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
                    metodologia.nome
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

              <MemorialDescritivoLaudo
                titulo={avaliacao.imovel?.titulo}
                tipo={avaliacao.imovel?.tipo}
                endereco={endereco}
                areaTerreno={converterNumero(
                  avaliacao.imovel?.areaTerreno,
                )}
                areaConstruida={converterNumero(
                  avaliacao.imovel?.areaConstruida,
                )}
                areaPrivativa={converterNumero(
                  avaliacao.imovel?.areaPrivativa,
                )}
              />

              <CaracterizacaoRegiaoLaudo
                bairro={avaliacao.imovel?.bairro}
                cidade={avaliacao.imovel?.cidade}
                estado={avaliacao.imovel?.estado}
              />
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
              {metodologia.paragrafos.map(
                (paragrafo, indice) => (
                  <p
                    key={paragrafo}
                    className={
                      indice === 0
                        ? "text-justify"
                        : "mt-4 text-justify"
                    }
                  >
                    {paragrafo}
                  </p>
                ),
              )}

              <FundamentacaoNormativaLaudo />
            </SecaoLaudo>

            <SecaoLaudo
              numero="6"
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

            <SecaoLaudo
              numero="9"
              titulo="Conclusão"
            >
              {conclusaoLaudo ? (
                <p className="text-justify">
                  {conclusaoLaudo}
                </p>
              ) : (
                <p className="text-justify">
                  Não foi possível
                  determinar o valor de
                  mercado porque não há
                  dados suficientes nem
                  valor previamente
                  registrado para esta
                  avaliação.
                </p>
              )}

              {valorFinal !== null ? (
                <QuadroValorMercado
                  valorFormatado={formatarMoeda(
                    valorFinal,
                  )}
                  origem={
                    resultado
                      ? "calculado"
                      : "informado"
                  }
                />
              ) : null}
            </SecaoLaudo>

            <SecaoLaudo
              numero="10"
              titulo="Registro fotográfico"
            >
              {vistoriaPrincipal ? (
                <>
                  <dl className="mb-6">
                    <LinhaLaudo
                      titulo="Código da vistoria"
                      valor={
                        vistoriaPrincipal.codigo
                      }
                    />

                    <LinhaLaudo
                      titulo="Data da vistoria"
                      valor={formatarData(
                        vistoriaPrincipal.dataRealizada,
                      )}
                    />

                    <LinhaLaudo
                      titulo="Quantidade de fotos"
                      valor={
                        fotosVistoria.length
                      }
                    />
                  </dl>

                  <RegistroFotografico
                    fotos={fotosVistoria}
                  />
                </>
              ) : (
                <p className="text-sm text-zinc-600">
                  Nenhuma vistoria foi
                  vinculada a esta
                  avaliação.
                </p>
              )}
            </SecaoLaudo>

            <SecaoLaudo
              numero="11"
              titulo="Responsabilidade técnica"
            >
              <p className="text-justify">
                Declaro que o presente
                trabalho foi elaborado
                com observância às normas
                técnicas aplicáveis à
                avaliação imobiliária,
                utilizando os elementos
                disponíveis na data de
                referência e os critérios
                técnicos pertinentes.
              </p>

              <AssinaturaLaudo
                nome={avaliacao.responsavelTecnico}
                cnai={avaliacao.registroProfissional}
              />
            </SecaoLaudo>
          </div>
        </article>
      </div>
    </main>
  );
}