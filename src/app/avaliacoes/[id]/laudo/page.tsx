import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { obterPesquisaPrincipal } from "@/actions/pesquisaMercado";
import { ImprimirLaudoButton } from "@/components/avaliacoes/ImprimirLaudoButton";
import { AssinaturaLaudo } from "@/components/laudo/AssinaturaLaudo";
import { CabecalhoRodapeLaudo } from "@/components/laudo/CabecalhoRodapeLaudo";
import { CaracterizacaoRegiaoLaudo } from "@/components/laudo/CaracterizacaoRegiaoLaudo";
import { CapaLaudo } from "@/components/laudo/CapaLaudo";
import { FundamentacaoNormativaLaudo } from "@/components/laudo/FundamentacaoNormativaLaudo";
import { LinhaLaudo } from "@/components/laudo/LinhaLaudo";
import { MapaLocalizacaoPdfWrapper } from "@/components/laudo/MapaLocalizacaoPdfWrapper";
import { MemorialDescritivoLaudo } from "@/components/laudo/MemorialDescritivoLaudo";
import { MetodoLaudo } from "@/components/laudo/metodos/MetodoLaudo";
import { QuadroResumoLaudo } from "@/components/laudo/QuadroResumoLaudo";
import { QuadroValorMercado } from "@/components/laudo/QuadroValorMercado";
import { RegistroFotografico } from "@/components/laudo/RegistroFotografico";
import { SecaoLaudo } from "@/components/laudo/SecaoLaudo";
import { SeloCofeciCreci } from "@/components/laudo/SeloCofeciCreci";
import {
analisarPesquisaMercado,
} from "@/lib/avaliacoes/comparativo";
import { concluirAvaliacao } from "@/lib/calculos/conclusaoAvaliacao";
import { obterPendenciasEmissaoLaudo } from "@/lib/laudos/validarEmissaoLaudo";
import { labelTipoDocumento } from "@/lib/documentos/tipos";
import { prisma } from "@/lib/prisma";

type LaudoPageProps = {
  searchParams: Promise<{ laudoId?: string; emissaoEm?: string }>;
  params: Promise<{
    id: string;
  }>;
};

type ValorDecimal = {
  toString(): string;
};

function serializarParaClientComponent<T>(
  valor: T,
): T {
  return JSON.parse(
    JSON.stringify(valor),
  ) as T;
}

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

function formatarFinalidade(
  valor: string | null | undefined,
) {
  if (!valor) {
    return "Não informada";
  }

  const normalizado = valor
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  const rotulos: Record<string, string> = {
    COMPRA_VENDA: "Compra e venda",
    LOCACAO: "Locação",
    FINANCIAMENTO: "Financiamento",
    GARANTIA: "Garantia",
    JUDICIAL: "Judicial",
    INVENTARIO: "Inventário",
    DESAPROPRIACAO: "Desapropriação",
    OUTRA: "Outra",
  };

  return rotulos[normalizado] ?? formatarEnum(valor);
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

function formatarValorUnitarioLocativo(
  valor: number | null | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não calculado";
  }

  return `${formatarMoeda(valor)}/m²/mês`;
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
  searchParams,
}: LaudoPageProps) {
  await exigirSessaoPagina();

  const { id } = await params;
  const opcoes = await searchParams;
  const dataEmissaoSolicitada = opcoes.emissaoEm && !Number.isNaN(Date.parse(opcoes.emissaoEm)) ? new Date(opcoes.emissaoEm) : null;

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
              latitude: true,
              longitude: true,

              matricula: true,
              cnm: true,
              cartorioRegistro: true,
              titularDocumental: true,
              cadastroMunicipal: true,
              zonaFiscal: true,
              quadra: true,
              lote: true,
              loteamento: true,
              testada: true,
              fundos: true,
              lateralDireita: true,
              lateralEsquerda: true,
              areaConstrucaoPrincipal: true,
              areaConstrucaoComplementar: true,
              areaAverbada: true,
              numeroAverbacao: true,
              dataAverbacao: true,
              conciliacaoDocumental: true,
              gravamesInformados: true,

              areaTerreno: true,
areaConstruida: true,
areaPrivativa: true,
quartos: true,
suites: true,
banheiros: true,
              vagas: true,
              documentos: {
                orderBy: [{ ordem: "asc" }, { criadoEm: "asc" }],
                select: {
                  id: true,
                  tipo: true,
                  titulo: true,
                  descricao: true,
                  analise: true,
                  dataDocumento: true,
                  nomeArquivo: true,
                  incluirNoLaudo: true,
                },
              },
            },
          },

          calculoValorLocativo: {
            select: {
              pesquisaMercadoId: true,
              areaAdotada: true,
              valorUnitarioReferencia: true,
              valorLocativoCalculado: true,
              valorAdotado: true,
              justificativaAreaAdotada: true,
              observacoes: true,
            },
          },

          calculoEvolutivo: {
            select: {
              valorUnitarioTerreno: true,
              areaTerrenoAdotada: true,
              valorTerreno: true,
              areaConstruida: true,
              custoUnitario: true,
              fatorDepreciacao: true,
              valorBenfeitorias: true,
              fatorComercializacao: true,
              valorCalculado: true,
              valorAdotado: true,
              observacoes: true,
            },
          },

          calculoInvolutivo: {
            select: {
              pesquisaMercadoId: true,
              areaComercializavel: true,
              valorUnitarioReferencia: true,
              receitaGeralVendas: true,
              custosUrbanizacao: true,
              custosConstrucao: true,
              despesasAdicionais: true,
              lucroEmpreendedor: true,
              valorCalculado: true,
              valorAdotado: true,
              observacoes: true,
            },
          },

          calculoQuantificacaoCusto: {
            select: {
              areaConstruida: true,
              justificativaAreaAdotada: true,
              custoUnitario: true,
              custoReproducao: true,
              fatorDepreciacao: true,
              valorCalculado: true,
              valorAdotado: true,
              fonteCusto: true,
              observacoes: true,
            },
          },

          dadosJudiciais: {
            select: {
              numeroProcesso: true,
              tribunal: true,
              comarca: true,
              vara: true,
              autorRequerente: true,
              reuRequerido: true,
              magistrado: true,
              objetoPericia: true,
              dataDiligencia: true,
              localDiligencia: true,
              descricaoDiligencia: true,
              documentosAnalisados: true,
              observacoesProcessuais: true,

              quesitos: {
                orderBy: [
                  {
                    origem: "asc",
                  },
                  {
                    ordem: "asc",
                  },
                ],
                select: {
                  id: true,
                  origem: true,
                  ordem: true,
                  texto: true,
                  resposta: true,
                  naoAplicavel: true,
                },
              },
            },
          },

          laudos: {
            where: {
              ...(opcoes.laudoId ? { id: opcoes.laudoId } : {}),
              status: {
                not: "CANCELADO",
              },
            },
            orderBy: {
              atualizadoEm: "desc",
            },
            take: 1,
            select: {
              id: true,
              codigo: true,
              status: true,
              dataEmissao: true,
              arquivoUrl: true,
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
              responsavelTecnico: true,
              registroProfissional: true,
              acompanhante: true,
              condicoesAcesso: true,
              estadoConservacao: true,
              infraestrutura: true,
              caracteristicasObservadas: true,
              anotacoesTecnicas: true,
              observacoes: true,

              ambientes: {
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
                  nome: true,
                  tipo: true,
                  descricao: true,
                  caracteristicas: true,
                  observacoes: true,
                  ordem: true,
                  _count: {
                    select: {
                      fotos: true,
                    },
                  },
                },
              },

              patologias: {
                orderBy: {
                  criadoEm: "asc",
                },
                select: {
                  id: true,
                  localizacao: true,
                  tipo: true,
                  descricao: true,
                  gravidade: true,
                  recomendacao: true,
                  ambiente: {
                    select: {
                      nome: true,
                    },
                  },
                  evidencias: {
                    orderBy: {
                      ordem: "asc",
                    },
                    select: {
                      id: true,
                      foto: {
                        select: {
                          id: true,
                          arquivo: true,
                          legenda: true,
                          nomeArquivo: true,
                          origemImagem: true,
                        },
                      },
                    },
                  },
                },
              },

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
                  origemImagem: true,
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

  const laudoAtual =
    avaliacao.laudos[0] ?? null;

  // A visualização de uma versão emitida também usa o documento preservado.
  if (laudoAtual?.status === "CONCLUIDO" && laudoAtual.arquivoUrl?.startsWith("/api/arquivos/laudos/")) {
    redirect(laudoAtual.arquivoUrl);
  }

  const dataEmissaoApresentada = dataEmissaoSolicitada ?? laudoAtual?.dataEmissao;

  const ehJudicial =
    avaliacao.naturezaTrabalho ===
    "JUDICIAL";

  const dadosJudiciais =
    avaliacao.dadosJudiciais;

  const quesitosJudiciais =
    dadosJudiciais?.quesitos ?? [];

  const quesitosJuizo =
    quesitosJudiciais.filter(
      (quesito) =>
        quesito.origem === "JUIZO",
    );

  const quesitosAutor =
    quesitosJudiciais.filter(
      (quesito) =>
        quesito.origem === "AUTOR",
    );

  const quesitosReu =
    quesitosJudiciais.filter(
      (quesito) =>
        quesito.origem === "REU",
    );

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

  const finalidadeNormalizada =
    (avaliacao.finalidade ?? "")
      .trim()
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const ehLocacao =
    finalidadeNormalizada === "LOCACAO";

  const tipoImovelNormalizado =
    (avaliacao.imovel?.tipo ?? "")
      .trim()
      .toUpperCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");

  const ehUnidadeAutonoma =
    [
      "APARTAMENTO",
      "SALA_COMERCIAL",
      "LOJA",
    ].includes(tipoImovelNormalizado);

  const metodoNormalizado =
    normalizarMetodo(
      avaliacao.metodoAvaliacao,
    );

  const metodoEvolutivo =
    metodoNormalizado.includes(
      "EVOLUTIVO",
    );

  const metodoInvolutivo =
    metodoNormalizado.includes(
      "INVOLUTIVO",
    );

  const metodoQuantificacaoCusto =
    metodoNormalizado.includes(
      "QUANTIFICACAO",
    ) ||
    metodoNormalizado.includes(
      "CUSTO",
    );

  const pesquisaLocacao =
    ehLocacao &&
    avaliacao.calculoValorLocativo
      ?.pesquisaMercadoId
      ? await prisma.pesquisaMercado.findFirst({
          where: {
            id:
              avaliacao.calculoValorLocativo
                .pesquisaMercadoId,
            avaliacaoId:
              avaliacao.id,
          },

          select: {
            id: true,
            codigo: true,
            titulo: true,
            finalidade: true,
            tipologia: true,
            cidade: true,
            estado: true,
            bairroRegiao: true,
            status: true,

            amostras: {
              orderBy: {
                criadoEm: "asc",
              },
              select: {
                id: true,
                fonte: true,
                codigoFonte: true,
                situacaoFonte: true,
                dataVerificacaoFonte: true,
                dataColeta: true,
                endereco: true,
                bairro: true,
                cidade: true,
                estado: true,
                tipoImovel: true,
                area: true,
                areaTerreno: true,
                areaConstruida: true,
                valorOferta: true,
                valorMetroQuadrado: true,
                fatorOferta: true,
                valorHomogeneizado: true,
                papelComparativo: true,
                decisaoUso: true,
                motivoExclusao: true,
                analiseComparativa: true,
                observacoes: true,
                evidenciasFonte: {
                  where: { incluirNoLaudo: true },
                  orderBy: [{ ordem: "asc" }, { criadoEm: "asc" }],
                  select: {
                    id: true,
                    titulo: true,
                    descricao: true,
                    nomeArquivo: true,
                    arquivo: true,
                    tipoMime: true,
                    hashSha256: true,
                  },
                },
                fatoresHomogeneizacao: {
                  orderBy: {
                    ordem: "asc",
                  },
                  select: {
                    id: true,
                    codigo: true,
                    nome: true,
                    valor: true,
                    ordem: true,
                    observacoes: true,
                  },
                },
              },
            },

            _count: {
              select: {
                amostras: true,
              },
            },
          },
        })
      : null;

  const analisePesquisaLocacao =
    pesquisaLocacao
      ? analisarPesquisaMercado(
          pesquisaLocacao.amostras.map(
            (amostra) => ({
              id: amostra.id,
              valorHomogeneizado:
                amostra.valorHomogeneizado,
            }),
          ),
        )
      : null;

  const idsAmostrasExcluidasLocacao =
    new Set(
      analisePesquisaLocacao
        ?.amostrasExcluidas.map(
          (amostra) => amostra.id,
        ) ?? [],
    );

  const pesquisaInvolutivo =
    metodoInvolutivo &&
    avaliacao.calculoInvolutivo
      ?.pesquisaMercadoId
      ? await prisma.pesquisaMercado.findFirst({
          where: {
            id:
              avaliacao.calculoInvolutivo
                .pesquisaMercadoId,
            avaliacaoId:
              avaliacao.id,
          },

          select: {
            id: true,
            codigo: true,
            titulo: true,
            tipologia: true,
            cidade: true,
            estado: true,
            bairroRegiao: true,
            status: true,

            _count: {
              select: {
                amostras: true,
              },
            },
          },
        })
      : null;

  const resultado =
    !ehLocacao &&
    !metodoEvolutivo &&
    !metodoInvolutivo &&
    !metodoQuantificacaoCusto &&
    pesquisa &&
    avaliacao.imovel
      ? concluirAvaliacao({
          areaAvalianda:
            area.valor,

          amostras:
            pesquisa.amostras
              .filter((amostra) => (amostra.decisaoUso ?? "ADOTADA") === "ADOTADA")
              .map(
              (amostra) => ({
                id: amostra.id,

                valorHomogeneizado:
                  amostra.valorHomogeneizado,
              }),
            ),

          valorPretendido: converterNumero(
            avaliacao.valorAvaliado,
          ),
        })
      : null;

  const metodologia =
    ehLocacao
      ? {
          nome:
            avaliacao.metodoAvaliacao?.trim() ||
            "Método Comparativo Direto de Dados de Mercado",
          paragrafos: [
            "Para a determinação do valor locativo mensal foi adotado o Método Comparativo Direto de Dados de Mercado, com base em elementos de imóveis comparáveis ofertados ou negociados para locação.",
            "A análise considerou a tipologia, a localização, a área efetivamente adotada, as características do imóvel avaliando e o valor unitário locativo obtido da pesquisa de mercado na data de referência.",
          ],
        }
      : obterMetodologia(
          avaliacao.metodoAvaliacao,
          resultado !== null,
        );

  const endereco =
    avaliacao.imovel
      ? montarEndereco(
          avaliacao.imovel,
        )
      : "Imóvel não vinculado";

  const latitudeImovel =
    converterNumero(
      avaliacao.imovel?.latitude,
    );

  const longitudeImovel =
    converterNumero(
      avaliacao.imovel?.longitude,
    );

  const areaLocativaAdotada =
    converterNumero(
      avaliacao.calculoValorLocativo
        ?.areaAdotada,
    );

  const valorUnitarioLocativoSalvo =
    converterNumero(
      avaliacao.calculoValorLocativo
        ?.valorUnitarioReferencia,
    );

  const valorUnitarioLocativo = analisePesquisaLocacao?.necessitaNovaColeta ? null :
    analisePesquisaLocacao?.valorUnitarioAdotado ??
    valorUnitarioLocativoSalvo;

  const valorLocativoCalculadoSalvo =
    converterNumero(
      avaliacao.calculoValorLocativo
        ?.valorLocativoCalculado,
    );

  const valorLocativoCalculado = analisePesquisaLocacao?.necessitaNovaColeta ? null :
    areaLocativaAdotada !== null &&
    areaLocativaAdotada > 0 &&
    valorUnitarioLocativo !== null &&
    valorUnitarioLocativo > 0
      ? Math.round(
          areaLocativaAdotada *
            valorUnitarioLocativo *
            100,
        ) / 100
      : valorLocativoCalculadoSalvo;

  const valorLocativoAdotadoSalvo =
    converterNumero(
      avaliacao.calculoValorLocativo
        ?.valorAdotado,
    );

  const valorLocativoAdotado = analisePesquisaLocacao?.necessitaNovaColeta ? null :
    analisePesquisaLocacao &&
    valorLocativoCalculado !== null
      ? converterNumero(
          avaliacao.valorAvaliado,
        ) ??
        valorLocativoCalculado
      : valorLocativoAdotadoSalvo ??
        valorLocativoCalculado ??
        converterNumero(
          avaliacao.valorAvaliado,
        );

  const observacoesLocacaoLaudo =
    pesquisaLocacao &&
    analisePesquisaLocacao &&
    valorUnitarioLocativo !== null
      ? `Valor locativo determinado pelo Método Comparativo Direto de Dados de Mercado, com base na pesquisa ${pesquisaLocacao.codigo} — ${pesquisaLocacao.titulo}, composta por ${analisePesquisaLocacao.quantidadeFinal} elemento(s) válido(s), adotando-se o valor unitário de referência de ${formatarValorUnitarioLocativo(
          valorUnitarioLocativo,
        )}.`
      : avaliacao.calculoValorLocativo
          ?.observacoes ??
        null;

  const valorFinalEvolutivo =
    converterNumero(
      avaliacao.calculoEvolutivo
        ?.valorAdotado,
    ) ??
    converterNumero(
      avaliacao.calculoEvolutivo
        ?.valorCalculado,
    );

  const valorFinalInvolutivo =
    converterNumero(
      avaliacao.calculoInvolutivo
        ?.valorAdotado,
    ) ??
    converterNumero(
      avaliacao.calculoInvolutivo
        ?.valorCalculado,
    );

  const areaQuantificacaoCusto =
    converterNumero(
      avaliacao.calculoQuantificacaoCusto
        ?.areaConstruida,
    );

  const areaConstruidaCadastrada =
    converterNumero(
      avaliacao.imovel?.areaConstruida,
    );

  const existeDivergenciaAreaQuantificacao =
    metodoQuantificacaoCusto &&
    areaConstruidaCadastrada !== null &&
    areaQuantificacaoCusto !== null &&
    Math.abs(
      areaConstruidaCadastrada -
        areaQuantificacaoCusto,
    ) > 0.0001;

  const valorFinalQuantificacaoCusto =
    converterNumero(
      avaliacao.calculoQuantificacaoCusto
        ?.valorAdotado,
    ) ??
    converterNumero(
      avaliacao.calculoQuantificacaoCusto
        ?.valorCalculado,
    );

  const areaTecnica =
    ehLocacao &&
    areaLocativaAdotada !== null &&
    areaLocativaAdotada > 0
      ? {
          valor: areaLocativaAdotada,
          descricao: "Área adotada",
        }
      : metodoQuantificacaoCusto &&
          areaQuantificacaoCusto !== null &&
          areaQuantificacaoCusto > 0
        ? {
            valor: areaQuantificacaoCusto,
            descricao:
              "Área construída adotada no cálculo",
          }
        : area;

  const coletaBloqueada = ehLocacao ? analisePesquisaLocacao?.necessitaNovaColeta : !metodoEvolutivo && !metodoInvolutivo && !metodoQuantificacaoCusto && resultado?.analise.necessitaNovaColeta;

  const valorFinal = coletaBloqueada ? null :
    ehLocacao
      ? valorLocativoAdotado
      : metodoEvolutivo
        ? valorFinalEvolutivo ??
        converterNumero(
          avaliacao.valorAvaliado,
        )
      : metodoInvolutivo
        ? valorFinalInvolutivo ??
          converterNumero(
            avaliacao.valorAvaliado,
          )
        : metodoQuantificacaoCusto
          ? valorFinalQuantificacaoCusto ??
            converterNumero(
              avaliacao.valorAvaliado,
            )
          : converterNumero(
              avaliacao.valorAvaliado,
            ) ??
            resultado?.valorFinal ??
            null;

  const valorUnitario = coletaBloqueada ? null :
    ehLocacao
      ? valorUnitarioLocativo
      : metodoEvolutivo ||
          metodoInvolutivo ||
          metodoQuantificacaoCusto
        ? null
        : resultado
          ?.valorUnitarioAdotado ??
        converterNumero(
          avaliacao.valorMetroQuadrado,
        );

  const conclusaoLaudo =
    ehLocacao
      ? valorFinal !== null
        ? `Considerando a pesquisa de mercado para locação, a área adotada de ${formatarArea(
            areaLocativaAdotada,
          )} e o valor unitário locativo de referência de ${formatarValorUnitarioLocativo(
            valorUnitarioLocativo,
          )}, conclui-se que o valor locativo mensal adotado para o imóvel avaliando, na data de referência, corresponde a ${formatarMoeda(
            valorFinal,
          )}.`
        : null
      : metodoEvolutivo
        ? valorFinal !== null
        ? `Considerando a composição do valor total do terreno com o valor depreciado das benfeitorias e a aplicação do fator de comercialização adotado, conclui-se que o valor de mercado do imóvel avaliando, na data de referência, corresponde a ${formatarMoeda(
            valorFinal,
          )}.`
        : null
      : metodoInvolutivo
        ? valorFinal !== null
          ? `Considerando o aproveitamento hipotético adotado, a pesquisa de mercado do produto imobiliário, a formação da Receita Geral de Vendas, os custos de urbanização e construção, as despesas adicionais e o lucro do empreendedor, conclui-se que o valor residual do terreno avaliando, na data de referência, corresponde a ${formatarMoeda(
              valorFinal,
            )}.`
          : null
        : metodoQuantificacaoCusto
          ? valorFinal !== null
            ? existeDivergenciaAreaQuantificacao &&
              avaliacao.calculoQuantificacaoCusto
                ?.justificativaAreaAdotada
              ? `Considerando a área construída adotada de ${formatarArea(
                  areaQuantificacaoCusto,
                )}, distinta da área construída cadastrada de ${formatarArea(
                  areaConstruidaCadastrada,
                )} pelos motivos técnicos registrados na avaliação, bem como o custo unitário de reprodução, o custo de reprodução das benfeitorias e o fator de depreciação aplicado, conclui-se que o valor adotado pelo Método da Quantificação do Custo, na data de referência, corresponde a ${formatarMoeda(
                  valorFinal,
                )}.`
              : `Considerando a área construída adotada, o custo unitário de reprodução, o custo de reprodução das benfeitorias e o fator de depreciação aplicado, conclui-se que o valor adotado pelo Método da Quantificação do Custo, na data de referência, corresponde a ${formatarMoeda(
                  valorFinal,
                )}.`
            : null
          : resultado &&
              valorFinal !== null &&
              valorUnitario !== null &&
              area.valor > 0
            ? `Considerando o tratamento técnico da pesquisa de mercado, o valor unitário adotado de ${formatarValorUnitario(
                valorUnitario,
              )} e a área avalianda de ${formatarArea(
                area.valor,
              )}, obteve-se o valor matematicamente calculado de ${formatarMoeda(
                resultado.valorCalculado,
              )}. Para fins de conclusão da avaliação, adota-se o valor de mercado de ${formatarMoeda(
                valorFinal,
              )}.`
            : gerarConclusaoAlternativa({
                valorFinal,
                valorUnitario,
                areaAvalianda: area.valor,
              });

  const conclusaoJudicial =
  ehJudicial && valorFinal !== null
    ? `À vista dos elementos constantes dos autos informados no sistema, da diligência e vistoria realizada, da caracterização do imóvel avaliando e do tratamento técnico da pesquisa de mercado, conclui-se que o valor de mercado do imóvel, na data de referência da avaliação, corresponde a ${formatarMoeda(
        valorFinal,
      )}. A conclusão considera ${metodologia.nome}, os elementos comparáveis disponíveis, os documentos efetivamente informados no sistema, as constatações registradas na vistoria e as respostas aos quesitos constantes deste trabalho técnico.`
    : null;

  const vistoriaPrincipal =
    avaliacao.vistorias[0] ?? null;

  const fotosVistoria =
    vistoriaPrincipal?.fotos.map(
      (foto) => ({
        id: foto.id,
        arquivo: foto.arquivo,
        legenda: foto.legenda,
        origemImagem: foto.origemImagem,
        ambiente:
          foto.ambienteVistoria?.nome ??
          foto.ambiente ??
          null,
      }),
    ) ?? [];

  const ambientesVistoria =
    vistoriaPrincipal?.ambientes ?? [];

  const patologiasVistoria =
    vistoriaPrincipal?.patologias ?? [];

  const possuiPatologias =
    patologiasVistoria.length > 0;

  const anotacoesTecnicasVistoria =
    vistoriaPrincipal?.anotacoesTecnicas?.trim() ??
    "";

  const anotacoesTecnicasSemContradicao =
    possuiPatologias &&
    /não\s+foram\s+identificad[ao]s?.*patolog|não\s+foram\s+identificad[ao]s?.*manifestaç/i.test(
      anotacoesTecnicasVistoria,
    )
      ? null
      : anotacoesTecnicasVistoria || null;
      function resolverRespostaQuesito(quesito: {
        texto: string;
        resposta: string | null;
        naoAplicavel: boolean;
      }) {
        if (quesito.naoAplicavel) {
          return "Não aplicável ao objeto desta perícia.";
        }
      
        const pergunta = quesito.texto
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase();
      
        const respostaInformada =
          quesito.resposta?.trim() ?? "";
      
        const respostaGenerica =
          /sera\s+apresentad[oa].*conclus|apresentad[oa]\s+na\s+conclus/i.test(
            respostaInformada
              .normalize("NFD")
              .replace(/[\u0300-\u036f]/g, ""),
          );
      
        const perguntaValorMercado =
          pergunta.includes("valor de mercado") ||
          pergunta.includes("valor do imovel") ||
          pergunta.includes("quanto vale");
      
        if (
          perguntaValorMercado &&
          valorFinal !== null &&
          (!respostaInformada ||
            respostaGenerica)
        ) {
          return `O valor de mercado apurado para o imóvel, na data de referência da avaliação, é de ${formatarMoeda(
            valorFinal,
          )}, conforme a metodologia, a pesquisa de mercado, o tratamento estatístico e a memória de cálculo apresentados neste trabalho técnico.`;
        }
      
        return (
          respostaInformada ||
          "Resposta ainda não informada."
        );
      }

  const pendencias =
    await obterPendenciasEmissaoLaudo(
      avaliacao.id,
    );

  const avisosCoerenciaTemporal: string[] = [];

  if (avaliacao.dataReferencia && pesquisa) {
    const referenciaMs =
      avaliacao.dataReferencia.getTime();

    if (
      pesquisa.dataPesquisa &&
      pesquisa.dataPesquisa.getTime() > referenciaMs
    ) {
      avisosCoerenciaTemporal.push(
        `A data da pesquisa (${formatarData(pesquisa.dataPesquisa)}) é posterior à data de referência da avaliação (${formatarData(avaliacao.dataReferencia)}). Confirme se essa diferença é intencional e tecnicamente adequada.`,
      );
    }

    const coletasPosteriores =
      pesquisa.amostras.filter(
        (amostra) =>
          amostra.dataColeta &&
          amostra.dataColeta.getTime() > referenciaMs,
      );

    if (coletasPosteriores.length > 0) {
      avisosCoerenciaTemporal.push(
        `${coletasPosteriores.length} amostra(s) possui(em) data de coleta posterior à data de referência da avaliação. Confirme se o uso desses dados é intencional e tecnicamente adequado.`,
      );
    }
  }

  const laudoEmRascunho =
    pendencias.length > 0;

  const pesquisaSerializada =
    serializarParaClientComponent(
      pesquisa,
    );

  const pesquisaInvolutivoSerializada =
    serializarParaClientComponent(
      pesquisaInvolutivo,
    );

  /*
   * Componentes de método são Client Components.
   * Objetos Decimal do Prisma não podem atravessar
   * diretamente a fronteira Server -> Client.
   * Por isso os dados enviados aos componentes
   * cliente precisam conter apenas valores
   * serializáveis pelo React/Next.js.
   */
  const calculoEvolutivoSerializado =
    avaliacao.calculoEvolutivo
      ? {
          areaTerrenoAdotada:
            converterNumero(
              avaliacao.calculoEvolutivo
                .areaTerrenoAdotada,
            ),

          valorUnitarioTerreno:
            converterNumero(
              avaliacao.calculoEvolutivo
                .valorUnitarioTerreno,
            ),

          valorTerreno:
            converterNumero(
              avaliacao.calculoEvolutivo
                .valorTerreno,
            ),

          areaConstruida:
            converterNumero(
              avaliacao.calculoEvolutivo
                .areaConstruida,
            ),

          custoUnitario:
            converterNumero(
              avaliacao.calculoEvolutivo
                .custoUnitario,
            ),

          fatorDepreciacao:
            converterNumero(
              avaliacao.calculoEvolutivo
                .fatorDepreciacao,
            ),

          valorBenfeitorias:
            converterNumero(
              avaliacao.calculoEvolutivo
                .valorBenfeitorias,
            ),

          fatorComercializacao:
            converterNumero(
              avaliacao.calculoEvolutivo
                .fatorComercializacao,
            ),

          valorCalculado:
            converterNumero(
              avaliacao.calculoEvolutivo
                .valorCalculado,
            ),

          valorAdotado:
            converterNumero(
              avaliacao.calculoEvolutivo
                .valorAdotado,
            ),

          observacoes:
            avaliacao.calculoEvolutivo
              .observacoes,
        }
      : null;

  const calculoInvolutivoSerializado =
    avaliacao.calculoInvolutivo
      ? {
          pesquisaMercadoId:
            avaliacao.calculoInvolutivo
              .pesquisaMercadoId,

          areaComercializavel:
            converterNumero(
              avaliacao.calculoInvolutivo
                .areaComercializavel,
            ),

          valorUnitarioReferencia:
            converterNumero(
              avaliacao.calculoInvolutivo
                .valorUnitarioReferencia,
            ),

          receitaGeralVendas:
            converterNumero(
              avaliacao.calculoInvolutivo
                .receitaGeralVendas,
            ),

          custosUrbanizacao:
            converterNumero(
              avaliacao.calculoInvolutivo
                .custosUrbanizacao,
            ),

          custosConstrucao:
            converterNumero(
              avaliacao.calculoInvolutivo
                .custosConstrucao,
            ),

          despesasAdicionais:
            converterNumero(
              avaliacao.calculoInvolutivo
                .despesasAdicionais,
            ),

          lucroEmpreendedor:
            converterNumero(
              avaliacao.calculoInvolutivo
                .lucroEmpreendedor,
            ),

          valorCalculado:
            converterNumero(
              avaliacao.calculoInvolutivo
                .valorCalculado,
            ),

          valorAdotado:
            converterNumero(
              avaliacao.calculoInvolutivo
                .valorAdotado,
            ),

          observacoes:
            avaliacao.calculoInvolutivo
              .observacoes,
        }
      : null;

  const calculoQuantificacaoCustoSerializado =
    avaliacao.calculoQuantificacaoCusto
      ? {
          areaConstruida:
            converterNumero(
              avaliacao.calculoQuantificacaoCusto
                .areaConstruida,
            ),

          justificativaAreaAdotada:
            avaliacao.calculoQuantificacaoCusto
              .justificativaAreaAdotada,

          custoUnitario:
            converterNumero(
              avaliacao.calculoQuantificacaoCusto
                .custoUnitario,
            ),

          custoReproducao:
            converterNumero(
              avaliacao.calculoQuantificacaoCusto
                .custoReproducao,
            ),

          fatorDepreciacao:
            converterNumero(
              avaliacao.calculoQuantificacaoCusto
                .fatorDepreciacao,
            ),

          valorCalculado:
            converterNumero(
              avaliacao.calculoQuantificacaoCusto
                .valorCalculado,
            ),

          valorAdotado:
            converterNumero(
              avaliacao.calculoQuantificacaoCusto
                .valorAdotado,
            ),

          fonteCusto:
            avaliacao.calculoQuantificacaoCusto
              .fonteCusto,

          observacoes:
            avaliacao.calculoQuantificacaoCusto
              .observacoes,
        }
      : null;

  const itensSumario =
    ehLocacao
      ? [
          ["1", "Identificação da avaliação"],
          ["2", "Identificação do solicitante"],
          ["3", "Identificação e documentação do imóvel avaliando"],
          ["4", "Objetivo e finalidade"],
          ["5", "Metodologia"],
          ["6", "Pesquisa de mercado para locação"],
          ["7", "Memória de cálculo do valor locativo"],
          ["8", "Conclusão"],
          ["9", "Registro fotográfico"],
          ["10", "Responsabilidade técnica"],
        ]
      : metodoQuantificacaoCusto
        ? [
          ["1", "Identificação da avaliação"],
          ["2", "Identificação do solicitante"],
          ["3", "Identificação e documentação do imóvel avaliando"],
          ["4", "Objetivo e finalidade"],
          ["5", "Metodologia"],
          [
            "6",
            "Memória de cálculo da Quantificação do Custo",
          ],
          [
            "7",
            "Determinação do valor pela Quantificação do Custo",
          ],
          ["8", "Conclusão"],
          ["9", "Registro fotográfico"],
          ["10", "Responsabilidade técnica"],
        ]
      : metodoEvolutivo
        ? [
            ["1", "Identificação da avaliação"],
            ["2", "Identificação do solicitante"],
            ["3", "Identificação e documentação do imóvel avaliando"],
            ["4", "Objetivo e finalidade"],
            ["5", "Metodologia"],
            [
              "6",
              "Memória de cálculo do Método Evolutivo",
            ],
            [
              "7",
              "Determinação do valor pelo Método Evolutivo",
            ],
            ["8", "Conclusão"],
            ["9", "Registro fotográfico"],
            ["10", "Responsabilidade técnica"],
          ]
        : metodoInvolutivo
          ? [
              ["1", "Identificação da avaliação"],
              ["2", "Identificação do solicitante"],
              ["3", "Identificação e documentação do imóvel avaliando"],
              ["4", "Objetivo e finalidade"],
              ["5", "Metodologia"],
              [
                "6",
                "Pesquisa de mercado e empreendimento hipotético",
              ],
              [
                "7",
                "Memória de cálculo do Método Involutivo",
              ],
              [
                "8",
                "Determinação do valor pelo Método Involutivo",
              ],
              ["9", "Conclusão"],
              ["10", "Registro fotográfico"],
              ["11", "Responsabilidade técnica"],
            ]
          : [
              ["1", "Identificação da avaliação"],
              ["2", "Identificação do solicitante"],
              ["3", "Identificação e documentação do imóvel avaliando"],
              ["4", "Objetivo e finalidade"],
              ["5", "Metodologia"],
              ["6", "Pesquisa de mercado"],
              ["7", "Tratamento estatístico"],
              ["8", "Determinação do valor"],
              ["9", "Conclusão"],
              ["10", "Registro fotográfico"],
              ["11", "Responsabilidade técnica"],
            ];

  const numeroRegistroFotografico =
    ehLocacao ||
    metodoQuantificacaoCusto ||
    metodoEvolutivo
      ? "9"
      : "10";

  const numeroResponsabilidadeTecnica =
    ehLocacao ||
    metodoQuantificacaoCusto ||
    metodoEvolutivo
      ? "10"
      : "11";

  return (
    <main data-laudo-id={laudoAtual?.id ?? ""} data-laudo-pendente={String(laudoEmRascunho)} className="min-h-screen bg-zinc-100 print:bg-white">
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
                data-laudo-marca-rascunho="true"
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

          {avisosCoerenciaTemporal.length > 0 ? (
            <section className="mb-8 border border-amber-200 border-l-4 border-l-amber-500 bg-amber-50 p-5 text-amber-950 print:hidden">
              <p className="text-sm font-black uppercase tracking-wide">
                Aviso de coerência temporal
              </p>

              <p className="mt-2 text-sm leading-6">
                Revise as datas abaixo antes da emissão final do laudo.
              </p>

              <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
                {avisosCoerenciaTemporal.map((aviso) => (
                  <li key={aviso}>{aviso}</li>
                ))}
              </ul>
            </section>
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
            dataEmissao={
              dataEmissaoApresentada
                ? formatarData(dataEmissaoApresentada)
                : undefined
            }
          />

          <div className="mt-14 space-y-12 print:mt-0">
            {ehLocacao ? (
              <section className="border border-emerald-200 bg-emerald-50 p-6 print:break-inside-avoid">
                <p className="text-xs font-black uppercase tracking-[0.18em] text-emerald-700">
                  Resumo da avaliação locativa
                </p>

                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Código
                    </p>
                    <p className="mt-1 font-semibold text-zinc-950">
                      {avaliacao.codigo}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Finalidade
                    </p>
                    <p className="mt-1 font-semibold text-zinc-950">
                      {formatarFinalidade(avaliacao.finalidade)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Área adotada
                    </p>
                    <p className="mt-1 font-semibold text-zinc-950">
                      {formatarArea(areaLocativaAdotada)}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-zinc-500">
                      Valor unitário locativo
                    </p>
                    <p className="mt-1 font-semibold text-zinc-950">
                      {formatarValorUnitarioLocativo(
                        valorUnitarioLocativo,
                      )}
                    </p>
                  </div>

                  <div className="sm:col-span-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-emerald-700">
                      Valor locativo mensal
                    </p>
                    <p className="mt-1 text-2xl font-black text-emerald-950">
                      {formatarMoeda(valorFinal)}
                    </p>
                  </div>
                </div>
              </section>
            ) : (
              <QuadroResumoLaudo
                codigo={avaliacao.codigo}
                cliente={avaliacao.cliente?.nome ?? "Não informado"}
                imovel={avaliacao.imovel?.titulo ?? "Não informado"}
                finalidade={formatarFinalidade(avaliacao.finalidade)}
                metodo={metodologia.nome}
                areaTitulo={
                  metodoEvolutivo
                    ? "Área do terreno"
                    : undefined
                }
                area={
                  metodoEvolutivo
                    ? formatarArea(
                        converterNumero(
                          avaliacao.calculoEvolutivo
                            ?.areaTerrenoAdotada,
                        ) ??
                          converterNumero(
                            avaliacao.imovel
                              ?.areaTerreno,
                          ),
                      )
                    : formatarArea(
                        areaTecnica.valor,
                      )
                }
                areaSecundariaTitulo={
                  metodoEvolutivo
                    ? "Área construída"
                    : undefined
                }
                areaSecundaria={
                  metodoEvolutivo
                    ? formatarArea(
                        converterNumero(
                          avaliacao.calculoEvolutivo
                            ?.areaConstruida,
                        ) ??
                          converterNumero(
                            avaliacao.imovel
                              ?.areaConstruida,
                          ),
                      )
                    : undefined
                }
                valor={formatarMoeda(valorFinal)}
                dataReferencia={formatarData(avaliacao.dataReferencia)}
                dataEmissao={
                  laudoAtual?.dataEmissao
                    ? formatarData(laudoAtual.dataEmissao)
                    : undefined
                }
              />
            )}

            {ehJudicial ? (
              <section className="border border-violet-200 bg-violet-50/60 p-6 print:break-inside-avoid">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-black uppercase tracking-[0.18em] text-violet-700">
                      Modo Judicial
                    </p>

                    <h2 className="mt-2 text-2xl font-black text-zinc-950">
                      Identificação processual e elementos da perícia
                    </h2>
                  </div>

                  <span className="inline-flex rounded-full border border-violet-300 bg-white px-3 py-1 text-xs font-bold text-violet-700">
                    PTAM Judicial
                  </span>
                </div>

                {dadosJudiciais ? (
                  <div className="mt-6 space-y-8">
                    <dl>
                      <LinhaLaudo
                        titulo="Número do processo"
                        valor={
                          dadosJudiciais.numeroProcesso ??
                          "Não informado"
                        }
                      />

                      <LinhaLaudo
                        titulo="Tribunal"
                        valor={
                          dadosJudiciais.tribunal ??
                          "Não informado"
                        }
                      />

                      <LinhaLaudo
                        titulo="Comarca"
                        valor={
                          dadosJudiciais.comarca ??
                          "Não informada"
                        }
                      />

                      <LinhaLaudo
                        titulo="Vara"
                        valor={
                          dadosJudiciais.vara ??
                          "Não informada"
                        }
                      />

                      <LinhaLaudo
                        titulo="Magistrado"
                        valor={
                          dadosJudiciais.magistrado ??
                          "Não informado"
                        }
                      />

                      <LinhaLaudo
                        titulo="Autor / Requerente"
                        valor={
                          dadosJudiciais.autorRequerente ??
                          "Não informado"
                        }
                      />

                      <LinhaLaudo
                        titulo="Réu / Requerido"
                        valor={
                          dadosJudiciais.reuRequerido ??
                          "Não informado"
                        }
                      />
                    </dl>

                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">
                        Objeto da perícia
                      </p>

                      <p className="mt-3 whitespace-pre-wrap text-justify text-sm leading-7 text-zinc-800">
                        {dadosJudiciais.objetoPericia ??
                          "Não informado."}
                      </p>
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="border border-violet-200 bg-white p-4">
                        <p className="text-xs font-black uppercase tracking-wide text-zinc-500">
                          Data da diligência
                        </p>

                        <p className="mt-2 text-sm font-semibold text-zinc-950">
                          {formatarData(
                            dadosJudiciais.dataDiligencia,
                          )}
                        </p>
                      </div>

                      <div className="border border-violet-200 bg-white p-4">
                        <p className="text-xs font-black uppercase tracking-wide text-zinc-500">
                          Local da diligência
                        </p>

                        <p className="mt-2 text-sm font-semibold text-zinc-950">
                          {dadosJudiciais.localDiligencia ??
                            "Não informado"}
                        </p>
                      </div>
                    </div>

                    {dadosJudiciais.descricaoDiligencia ? (
                      <div>
                        <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">
                          Descrição da diligência
                        </p>

                        <p className="mt-3 whitespace-pre-wrap text-justify text-sm leading-7 text-zinc-800">
                          {dadosJudiciais.descricaoDiligencia}
                        </p>
                      </div>
                    ) : null}

                    {dadosJudiciais.documentosAnalisados ? (
                      <div>
                        <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">
                          Documentos analisados
                        </p>

                        <p className="mt-3 whitespace-pre-wrap text-justify text-sm leading-7 text-zinc-800">
                          {dadosJudiciais.documentosAnalisados}
                        </p>
                      </div>
                    ) : null}

                    {dadosJudiciais.observacoesProcessuais ? (
                      <div>
                        <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">
                          Observações processuais
                        </p>

                        <p className="mt-3 whitespace-pre-wrap text-justify text-sm leading-7 text-zinc-800">
                          {dadosJudiciais.observacoesProcessuais}
                        </p>
                      </div>
                    ) : null}

                    {vistoriaPrincipal ? (
                      <div className="space-y-6 border-t border-violet-200 pt-7">
                        <div>
                          <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">
                            Síntese da vistoria técnica
                          </p>

                          <dl className="mt-4">
                            <LinhaLaudo
                              titulo="Código da vistoria"
                              valor={vistoriaPrincipal.codigo}
                            />

                            <LinhaLaudo
                              titulo="Data da vistoria"
                              valor={formatarData(
                                vistoriaPrincipal.dataRealizada,
                              )}
                            />

                            <LinhaLaudo
                              titulo="Condições de acesso"
                              valor={
                                vistoriaPrincipal.condicoesAcesso ??
                                "Não informadas"
                              }
                            />

                            <LinhaLaudo
                              titulo="Estado de conservação"
                              valor={
                                vistoriaPrincipal.estadoConservacao ??
                                "Não informado"
                              }
                            />
                          </dl>
                        </div>

                        {vistoriaPrincipal.infraestrutura ? (
                          <div>
                            <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">
                              Infraestrutura observada
                            </p>

                            <p className="mt-3 whitespace-pre-wrap text-justify text-sm leading-7 text-zinc-800">
                              {vistoriaPrincipal.infraestrutura}
                            </p>
                          </div>
                        ) : null}

                        {vistoriaPrincipal.caracteristicasObservadas ? (
                          <div>
                            <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">
                              Relato técnico da vistoria
                            </p>

                            <p className="mt-3 whitespace-pre-wrap text-justify text-sm leading-7 text-zinc-800">
                              {
                                vistoriaPrincipal
                                  .caracteristicasObservadas
                              }
                            </p>
                          </div>
                        ) : null}

                        {anotacoesTecnicasSemContradicao ? (
                          <div>
                            <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">
                              Anotações técnicas
                            </p>

                            <p className="mt-3 whitespace-pre-wrap text-justify text-sm leading-7 text-zinc-800">
                              {anotacoesTecnicasSemContradicao}
                            </p>
                          </div>
                        ) : null}

                        {vistoriaPrincipal.observacoes ? (
                          <div>
                            <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">
                              Observações finais da vistoria
                            </p>

                            <p className="mt-3 whitespace-pre-wrap text-justify text-sm leading-7 text-zinc-800">
                              {vistoriaPrincipal.observacoes}
                            </p>
                          </div>
                        ) : null}

                        <div>
                          <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">
                            Ambientes inspecionados
                          </p>

                          {ambientesVistoria.length === 0 ? (
                            <p className="mt-3 text-sm text-zinc-600">
                              Nenhum ambiente foi individualizado na vistoria.
                            </p>
                          ) : (
                            <div className="mt-4 grid gap-3 sm:grid-cols-2">
                              {ambientesVistoria.map(
                                (ambiente) => (
                                  <div
                                    key={ambiente.id}
                                    className="border border-violet-200 bg-white p-4 print:break-inside-avoid"
                                  >
                                    <p className="font-bold text-zinc-950">
                                      {ambiente.nome}
                                    </p>

                                    {ambiente.tipo ? (
                                      <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                                        {ambiente.tipo}
                                      </p>
                                    ) : null}

                                    {ambiente.descricao ? (
                                      <p className="mt-2 text-sm leading-6 text-zinc-700">
                                        {ambiente.descricao}
                                      </p>
                                    ) : null}

                                    <p className="mt-2 text-xs text-zinc-500">
                                      {ambiente._count.fotos} foto
                                      {ambiente._count.fotos === 1
                                        ? ""
                                        : "s"}{" "}
                                      vinculada
                                      {ambiente._count.fotos === 1
                                        ? ""
                                        : "s"}
                                    </p>
                                  </div>
                                ),
                              )}
                            </div>
                          )}
                        </div>

                        <div>
                          <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">
                            Manifestações patológicas registradas
                          </p>

                          {!possuiPatologias ? (
                            <p className="mt-3 text-sm text-zinc-600">
                              Não foram cadastradas manifestações patológicas específicas nesta vistoria.
                            </p>
                          ) : (
                            <div className="mt-4 space-y-4">
                              {patologiasVistoria.map(
                                (patologia) => (
                                  <div
                                    key={patologia.id}
                                    className="border border-amber-200 bg-amber-50/60 p-4 print:break-inside-avoid"
                                  >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                      <div>
                                        <p className="font-black text-zinc-950">
                                          {patologia.tipo}
                                        </p>

                                        <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-zinc-500">
                                          {patologia.ambiente?.nome ??
                                            "Ambiente não informado"}
                                          {patologia.localizacao
                                            ? ` — ${patologia.localizacao}`
                                            : ""}
                                        </p>
                                      </div>

                                      {patologia.gravidade ? (
                                        <span className="rounded-full border border-amber-300 bg-white px-3 py-1 text-xs font-bold text-amber-800">
                                          {formatarEnum(
                                            patologia.gravidade,
                                          )}
                                        </span>
                                      ) : null}
                                    </div>

                                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-800">
                                      {patologia.descricao}
                                    </p>

                                    {patologia.recomendacao ? (
                                      <div className="mt-3 border-t border-amber-200 pt-3">
                                        <p className="text-[11px] font-black uppercase tracking-wide text-zinc-500">
                                          Recomendação
                                        </p>

                                        <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-800">
                                          {patologia.recomendacao}
                                        </p>
                                      </div>
                                    ) : null}

                                    <p className="mt-3 text-xs text-zinc-500">
                                      {
                                        patologia.evidencias
                                          .length
                                      }{" "}
                                      evidência
                                      {patologia.evidencias
                                        .length === 1
                                        ? ""
                                        : "s"}{" "}
                                      fotográfica
                                      {patologia.evidencias
                                        .length === 1
                                        ? ""
                                        : "s"}{" "}
                                      vinculada
                                      {patologia.evidencias
                                        .length === 1
                                        ? ""
                                        : "s"}
                                    </p>
                                    {patologia.evidencias.length ===
0 ? (
  <div className="mt-3 border border-amber-300 bg-amber-100 px-3 py-2 text-xs font-semibold leading-5 text-amber-950">
    Atenção: esta manifestação
    patológica não possui evidência
    fotográfica vinculada.
    Recomenda-se revisar o cadastro
    antes da emissão definitiva ou
    registrar a justificativa técnica
    nas observações da vistoria.
  </div>
) : null}
                                  </div>
                                ),
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    ) : null}

                    <div>
                      <p className="text-xs font-black uppercase tracking-[0.16em] text-violet-700">
                        Quesitos e respostas
                      </p>

                      {quesitosJudiciais.length === 0 ? (
                        <p className="mt-3 text-sm text-zinc-600">
                          Nenhum quesito judicial foi cadastrado.
                        </p>
                      ) : (
                        <div className="mt-4 space-y-6">
                          {[
                            {
                              titulo: "Quesitos do Juízo",
                              itens: quesitosJuizo,
                            },
                            {
                              titulo:
                                "Quesitos do Autor / Requerente",
                              itens: quesitosAutor,
                            },
                            {
                              titulo:
                                "Quesitos do Réu / Requerido",
                              itens: quesitosReu,
                            },
                          ].map((grupo) =>
                            grupo.itens.length > 0 ? (
                              <div
                                key={grupo.titulo}
                                className="print:break-inside-avoid"
                              >
                                <h3 className="text-sm font-black text-zinc-950">
                                  {grupo.titulo}
                                </h3>

                                <div className="mt-3 space-y-4">
                                  {grupo.itens.map(
                                    (quesito) => (
                                      <div
                                        key={quesito.id}
                                        className="border border-violet-200 bg-white p-4"
                                      >
                                        <p className="text-sm font-bold leading-6 text-zinc-950">
                                          {quesito.ordem}.{" "}
                                          {quesito.texto}
                                        </p>

                                        <div className="mt-3 border-t border-zinc-200 pt-3">
                                          <p className="text-[11px] font-black uppercase tracking-wide text-zinc-500">
                                            Resposta do perito
                                          </p>

                                          <p className="mt-2 whitespace-pre-wrap text-justify text-sm leading-6 text-zinc-800">
                                          {resolverRespostaQuesito(
  quesito,
)}
                                          </p>
                                        </div>
                                      </div>
                                    ),
                                  )}
                                </div>
                              </div>
                            ) : null,
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="mt-5 border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
                    Os dados judiciais ainda não foram preenchidos para esta avaliação.
                  </div>
                )}
              </section>
            ) : null}

            <section className="print:break-inside-avoid">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-zinc-500">
                Organização do documento
              </p>

              <h2 className="mt-2 text-2xl font-black text-zinc-950">
                Sumário
              </h2>

              <div className="mt-7 space-y-3">
                {itensSumario.map(
                  ([numero, titulo]) => (
                    <div
                      key={`${numero}-${titulo}`}
                      className="flex items-end gap-3 text-sm text-zinc-700"
                    >
                      <span className="w-5 shrink-0 font-bold text-zinc-950">
                        {numero}
                      </span>

                      <span className="shrink-0">
                        {titulo}
                      </span>

                      <span className="mb-1 h-px flex-1 border-b border-dashed border-zinc-400" />
                    </div>
                  ),
                )}
              </div>
            </section>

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
                  valor={formatarFinalidade(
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
                  titulo="Matrícula / CNM"
                  valor={
                    [avaliacao.imovel?.matricula, avaliacao.imovel?.cnm]
                      .filter(Boolean)
                      .join(" / ") || "Não informado"
                  }
                />

                <LinhaLaudo
                  titulo="Circunscrição registral"
                  valor={avaliacao.imovel?.cartorioRegistro ?? "Não informado"}
                />

                <LinhaLaudo
                  titulo="Titular documental"
                  valor={avaliacao.imovel?.titularDocumental ?? "Não informado"}
                />

                <LinhaLaudo
                  titulo="Cadastro municipal"
                  valor={avaliacao.imovel?.cadastroMunicipal ?? "Não informado"}
                />

                <LinhaLaudo
                  titulo="Zona / quadra / lote"
                  valor={[
                    avaliacao.imovel?.zonaFiscal,
                    avaliacao.imovel?.quadra ? `Quadra ${avaliacao.imovel.quadra}` : null,
                    avaliacao.imovel?.lote ? `Lote ${avaliacao.imovel.lote}` : null,
                  ].filter(Boolean).join(" · ") || "Não informado"}
                />

                <LinhaLaudo titulo="Loteamento registral" valor={avaliacao.imovel?.loteamento ?? "Não informado"} />

                <LinhaLaudo
                  titulo="Dimensões documentais do terreno"
                  valor={[
                    converterNumero(avaliacao.imovel?.testada) !== null ? `testada ${formatarArea(converterNumero(avaliacao.imovel?.testada)).replace("m²", "m")}` : null,
                    converterNumero(avaliacao.imovel?.fundos) !== null ? `fundos ${formatarArea(converterNumero(avaliacao.imovel?.fundos)).replace("m²", "m")}` : null,
                    converterNumero(avaliacao.imovel?.lateralDireita) !== null ? `lateral direita ${formatarArea(converterNumero(avaliacao.imovel?.lateralDireita)).replace("m²", "m")}` : null,
                    converterNumero(avaliacao.imovel?.lateralEsquerda) !== null ? `lateral esquerda ${formatarArea(converterNumero(avaliacao.imovel?.lateralEsquerda)).replace("m²", "m")}` : null,
                  ].filter(Boolean).join(" · ") || "Não informadas"}
                />

                <LinhaLaudo
                  titulo="Composição documental da construção"
                  valor={[
                    converterNumero(avaliacao.imovel?.areaConstrucaoPrincipal) !== null ? `principal ${formatarArea(converterNumero(avaliacao.imovel?.areaConstrucaoPrincipal))}` : null,
                    converterNumero(avaliacao.imovel?.areaConstrucaoComplementar) !== null ? `complementar ${formatarArea(converterNumero(avaliacao.imovel?.areaConstrucaoComplementar))}` : null,
                    converterNumero(avaliacao.imovel?.areaAverbada) !== null ? `total averbado ${formatarArea(converterNumero(avaliacao.imovel?.areaAverbada))}` : null,
                  ].filter(Boolean).join(" · ") || "Não informada"}
                />

                <LinhaLaudo
                  titulo="Averbação da construção"
                  valor={[
                    avaliacao.imovel?.numeroAverbacao,
                    avaliacao.imovel?.dataAverbacao ? formatarData(avaliacao.imovel.dataAverbacao) : null,
                  ].filter(Boolean).join(" · ") || "Não informada"}
                />

                <LinhaLaudo
                  titulo="Gravames e situação documental informada"
                  valor={avaliacao.imovel?.gravamesInformados ?? "Não verificados ou não informados"}
                />

                {ehUnidadeAutonoma ? (
                  <LinhaLaudo
                    titulo="Área privativa"
                    valor={formatarArea(
                      converterNumero(
                        avaliacao.imovel
                          ?.areaPrivativa,
                      ),
                    )}
                  />
                ) : (
                  <>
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
                  </>
                )}

                {metodoEvolutivo ? (
                  <>
                    <LinhaLaudo
                      titulo="Área do terreno adotada"
                      valor={formatarArea(
                        converterNumero(
                          avaliacao.calculoEvolutivo
                            ?.areaTerrenoAdotada,
                        ) ??
                          converterNumero(
                            avaliacao.imovel
                              ?.areaTerreno,
                          ),
                      )}
                    />

                    <LinhaLaudo
                      titulo="Área construída adotada"
                      valor={formatarArea(
                        converterNumero(
                          avaliacao.calculoEvolutivo
                            ?.areaConstruida,
                        ) ??
                          converterNumero(
                            avaliacao.imovel
                              ?.areaConstruida,
                          ),
                      )}
                    />
                  </>
                ) : metodoInvolutivo ? (
                  <LinhaLaudo
                    titulo="Área comercializável adotada"
                    valor={formatarArea(
                      converterNumero(
                        avaliacao.calculoInvolutivo
                          ?.areaComercializavel,
                      ),
                    )}
                  />
                ) : ehLocacao ? (
                  <LinhaLaudo
                    titulo="Área adotada para locação"
                    valor={
                      areaLocativaAdotada !== null &&
                      areaLocativaAdotada > 0
                        ? formatarArea(
                            areaLocativaAdotada,
                          )
                        : "Não informada"
                    }
                  />
                ) : metodoQuantificacaoCusto ? (
                  <LinhaLaudo
                    titulo="Área construída adotada"
                    valor={
                      areaTecnica.valor > 0
                        ? formatarArea(
                            areaTecnica.valor,
                          )
                        : "Não informada"
                    }
                  />
                ) : (
                  <LinhaLaudo
                    titulo="Área avalianda"
                    valor={
                      areaTecnica.valor > 0
                        ? formatarArea(
                            areaTecnica.valor,
                          )
                        : "Não informada"
                    }
                  />
                )}
              </dl>

              {existeDivergenciaAreaQuantificacao &&
              avaliacao.calculoQuantificacaoCusto
                ?.justificativaAreaAdotada ? (
                <div className="mt-6 border border-amber-200 bg-amber-50 p-5 print:break-inside-avoid">
                  <p className="text-xs font-black uppercase tracking-wide text-amber-800">
                    Justificativa técnica da área adotada
                  </p>

                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-amber-950">
                    {
                      avaliacao.calculoQuantificacaoCusto
                        .justificativaAreaAdotada
                    }
                  </p>
                </div>
              ) : null}

              {avaliacao.imovel?.conciliacaoDocumental ? (
                <div className="mt-6 border border-blue-200 bg-blue-50 p-5 print:break-inside-avoid">
                  <p className="text-xs font-black uppercase tracking-wide text-blue-800">Conciliação documental</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-blue-950">{avaliacao.imovel.conciliacaoDocumental}</p>
                </div>
              ) : null}

              <div className="mt-8 print:break-inside-avoid">
                <h3 className="text-lg font-black text-zinc-950">Documentos examinados</h3>
                {avaliacao.imovel?.documentos.length ? (
                  <div className="mt-4 space-y-3">
                    {avaliacao.imovel.documentos.map((documento) => (
                      <div key={documento.id} className="border border-zinc-300 bg-zinc-50 p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-sm font-black text-zinc-950">{documento.titulo}</p>
                            <p className="mt-1 text-xs font-bold uppercase tracking-wide text-zinc-500">
                              {labelTipoDocumento(documento.tipo)}
                              {documento.dataDocumento ? ` • ${formatarData(documento.dataDocumento)}` : ""}
                            </p>
                          </div>
                          <span className="text-[10px] font-black uppercase text-zinc-500">
                            {documento.incluirNoLaudo ? "Cópia no anexo" : "Preservado no dossiê"}
                          </span>
                        </div>
                        {documento.descricao ? <p className="mt-3 text-sm leading-6 text-zinc-800"><strong>Dados verificados:</strong> {documento.descricao}</p> : null}
                        {documento.analise ? <p className="mt-2 text-sm leading-6 text-zinc-800"><strong>Análise, divergências e limitações:</strong> {documento.analise}</p> : null}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
                    Nenhum arquivo documental foi anexado ao dossiê. Os dados registrais e tributários reproduzem somente as informações cadastradas pelo avaliador.
                  </p>
                )}
                <p className="mt-4 text-xs leading-5 text-zinc-600">
                  A reprodução de matrícula, IPTU, escritura ou certidão documenta a informação examinada, mas não substitui certidão atualizada, levantamento cadastral, análise jurídica dominial ou verificação de ônus, salvo declaração expressa em sentido contrário.
                </p>
              </div>

              <MemorialDescritivoLaudo
                titulo={avaliacao.imovel?.titulo}
                tipo={avaliacao.imovel?.tipo}
                endereco={endereco}
                areaTerreno={
                  ehUnidadeAutonoma
                    ? null
                    : converterNumero(
                        avaliacao.imovel?.areaTerreno,
                      )
                }
                areaConstruida={
                  ehUnidadeAutonoma
                    ? null
                    : converterNumero(
                        avaliacao.imovel?.areaConstruida,
                      )
                }
                areaPrivativa={converterNumero(
                  avaliacao.imovel?.areaPrivativa,
                )}
                areaAdotada={
                  ehLocacao
                    ? areaLocativaAdotada
                    : metodoQuantificacaoCusto
                      ? areaQuantificacaoCusto
                      : null
                }
                justificativaAreaAdotada={
                  ehLocacao
                    ? avaliacao.calculoValorLocativo
                        ?.justificativaAreaAdotada ??
                      null
                    : metodoQuantificacaoCusto
                      ? avaliacao.calculoQuantificacaoCusto
                          ?.justificativaAreaAdotada ??
                        null
                      : null
                }
              />

              <CaracterizacaoRegiaoLaudo
                bairro={avaliacao.imovel?.bairro}
                cidade={avaliacao.imovel?.cidade}
                estado={avaliacao.imovel?.estado}
              />

              {latitudeImovel !== null &&
              longitudeImovel !== null ? (
                <MapaLocalizacaoPdfWrapper
                  latitude={latitudeImovel}
                  longitude={longitudeImovel}
                  endereco={endereco}
                />
              ) : (
                <div className="mt-8 border border-zinc-300 bg-zinc-50 p-5 text-sm text-zinc-600 print:break-inside-avoid">
                  O mapa não foi incluído porque o imóvel
                  ainda não possui coordenadas geográficas
                  cadastradas.
                </div>
              )}
            </SecaoLaudo>

            <SecaoLaudo
              numero="4"
              titulo="Objetivo e finalidade"
            >
              <p className="text-justify">
                {ehLocacao
                  ? "O presente laudo tem por objetivo determinar o valor locativo mensal do imóvel avaliando, considerando suas características físicas, sua localização, a área adotada, a data de referência e os elementos comparáveis disponíveis no mercado de locação."
                  : "O presente laudo tem por objetivo determinar o valor de mercado do imóvel avaliando, considerando suas características físicas, sua localização, a data de referência e os elementos disponíveis no mercado imobiliário."}
              </p>

              <p className="mt-4 text-justify">
                A finalidade declarada
                para esta avaliação é{" "}
                <strong>
                  {formatarFinalidade(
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

            {ehLocacao ? (
              <>
                <SecaoLaudo
                  numero="6"
                  titulo="Pesquisa de mercado para locação"
                >
                  {pesquisaLocacao ? (
                    <div className="space-y-7">
                      <dl>
                        <LinhaLaudo
                          titulo="Pesquisa"
                          valor={`${pesquisaLocacao.codigo} — ${pesquisaLocacao.titulo}`}
                        />

                        <LinhaLaudo
                          titulo="Tipologia pesquisada"
                          valor={formatarEnum(
                            pesquisaLocacao.tipologia,
                          )}
                        />

                        <LinhaLaudo
                          titulo="Região"
                          valor={
                            [
                              pesquisaLocacao.bairroRegiao,
                              pesquisaLocacao.cidade,
                              pesquisaLocacao.estado,
                            ]
                              .filter(Boolean)
                              .join(" — ") ||
                            "Não informada"
                          }
                        />

                        <LinhaLaudo
                          titulo="Elementos cadastrados"
                          valor={pesquisaLocacao._count.amostras}
                        />

                        <LinhaLaudo
                          titulo="Status"
                          valor={
                            pesquisaLocacao.status === "CONCLUIDA"
                              ? "Concluída"
                              : formatarEnum(pesquisaLocacao.status)
                          }
                        />
                      </dl>

                      {pesquisaLocacao.amostras.length > 0 ? (
                        <div className="print:break-inside-avoid">
                          <p className="mb-3 text-xs font-black uppercase tracking-wide text-zinc-700">
                            Elementos comparativos e homogeneização
                          </p>

                          <div className="overflow-x-auto print:overflow-visible">
                            <table className="w-full table-fixed border-collapse text-[10px] leading-4">
                              <thead>
                                <tr className="bg-zinc-100 text-left text-zinc-700">
                                  <th className="w-[4%] border border-zinc-300 p-1.5">#</th>
                                  <th className="w-[25%] border border-zinc-300 p-1.5">Fonte / localização</th>
                                  <th className="w-[9%] border border-zinc-300 p-1.5 text-right">Área</th>
                                  <th className="w-[12%] border border-zinc-300 p-1.5 text-right">Oferta</th>
                                  <th className="w-[11%] border border-zinc-300 p-1.5 text-right">R$/m²</th>
                                  <th className="w-[9%] border border-zinc-300 p-1.5 text-right">F. oferta</th>
                                  <th className="w-[18%] border border-zinc-300 p-1.5">Fatores adicionais</th>
                                  <th className="w-[12%] border border-zinc-300 p-1.5 text-right">Homogeneizado</th>
                                </tr>
                              </thead>

                              <tbody>
                                {pesquisaLocacao.amostras.map(
                                  (amostra, indice) => {
                                    const fatoresAdicionais =
                                      amostra.fatoresHomogeneizacao
                                        .map(
                                          (fator) =>
                                            `${fator.nome || fator.codigo}: ${formatarNumero(
                                              converterNumero(fator.valor),
                                              4,
                                            )}`,
                                        )
                                        .join("; ");

                                    const localizacao = [
                                      amostra.endereco,
                                      amostra.bairro,
                                      amostra.cidade,
                                      amostra.estado,
                                    ]
                                      .filter(Boolean)
                                      .join(" — ");

                                    const excluidaPorIntervalo =
                                      idsAmostrasExcluidasLocacao.has(
                                        amostra.id,
                                      );

                                    return (
                                      <tr
                                        key={amostra.id}
                                        className={`align-top print:break-inside-avoid ${
                                          excluidaPorIntervalo
                                            ? "bg-red-50/70"
                                            : ""
                                        }`}
                                      >
                                        <td className="border border-zinc-300 p-1.5 font-semibold">
                                          {indice + 1}
                                        </td>

                                        <td className="border border-zinc-300 p-1.5">
                                          <div className="break-words font-semibold text-zinc-900">
                                            {amostra.fonte || "Fonte não informada"}
                                          </div>

                                          <div className="mt-1 text-[9px] text-zinc-600">
                                            {amostra.codigoFonte
                                              ? `Referência: ${amostra.codigoFonte} · `
                                              : ""}
                                            {amostra.situacaoFonte === "TRANSACAO_CONFIRMADA"
                                              ? "Transação confirmada"
                                              : amostra.situacaoFonte === "OFERTA_ATIVA"
                                                ? "Oferta ativa"
                                                : amostra.situacaoFonte === "INDISPONIVEL"
                                                  ? "Anúncio vendido ou indisponível"
                                                  : amostra.situacaoFonte === "SEM_PRECO_CONFIRMADO"
                                                    ? "Preço não confirmado"
                                                    : "Disponibilidade não confirmada"}
                                          </div>

                                          <div className="mt-1">
                                            {excluidaPorIntervalo ? (
                                              <span className="inline-flex rounded border border-red-300 bg-red-100 px-1.5 py-0.5 text-[8px] font-black uppercase tracking-wide text-red-800">
                                                Excluída — fora do intervalo ±20%
                                              </span>
                                            ) : (
                                              <span className="inline-flex rounded border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 text-[8px] font-bold uppercase tracking-wide text-emerald-800">
                                                Aceita
                                              </span>
                                            )}
                                          </div>

                                          <div className="mt-1 break-words text-zinc-600">
                                            {localizacao || "Localização não informada"}
                                          </div>
                                          <div className="mt-1 text-[9px] text-zinc-500">
                                            Coleta: {formatarData(amostra.dataColeta)}
                                            {" · Verificação: "}
                                            {formatarData(amostra.dataVerificacaoFonte)}
                                          </div>
                                        </td>

                                        <td className="border border-zinc-300 p-1.5 text-right">
                                          {formatarArea(converterNumero(amostra.area))}
                                        </td>
                                        <td className="border border-zinc-300 p-1.5 text-right">
                                          {formatarMoeda(converterNumero(amostra.valorOferta))}
                                        </td>
                                        <td className="border border-zinc-300 p-1.5 text-right">
                                          {formatarValorUnitarioLocativo(
                                            converterNumero(amostra.valorMetroQuadrado),
                                          )}
                                        </td>
                                        <td className="border border-zinc-300 p-1.5 text-right">
                                          {formatarNumero(
                                            converterNumero(amostra.fatorOferta),
                                            4,
                                          )}
                                        </td>
                                        <td className="break-words border border-zinc-300 p-1.5">
                                          {fatoresAdicionais || "Nenhum"}
                                        </td>
                                        <td className="border border-zinc-300 p-1.5 text-right font-bold">
                                          {formatarValorUnitarioLocativo(
                                            converterNumero(amostra.valorHomogeneizado),
                                          )}
                                        </td>
                                      </tr>
                                    );
                                  },
                                )}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      ) : null}

                      {analisePesquisaLocacao ? (
                        <div className="border border-zinc-300 bg-zinc-50 p-5 print:break-inside-avoid">
                          <p className="text-xs font-black uppercase tracking-wide text-zinc-700">
                            Tratamento estatístico e saneamento
                          </p>

                          <div className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                            <div className="flex justify-between gap-4 border-b border-zinc-200 pb-2">
                              <span className="text-sm text-zinc-600">Amostras válidas</span>
                              <strong className="text-sm text-zinc-950">
                                {analisePesquisaLocacao.quantidadeValida}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-200 pb-2">
                              <span className="text-sm text-zinc-600">Amostras aceitas</span>
                              <strong className="text-sm text-zinc-950">
                                {analisePesquisaLocacao.quantidadeFinal}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-200 pb-2">
                              <span className="text-sm text-zinc-600">Média aritmética inicial</span>
                              <strong className="text-sm text-zinc-950">
                                {formatarValorUnitarioLocativo(
                                  analisePesquisaLocacao.saneamento.mediaInicial,
                                )}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-200 pb-2">
                              <span className="text-sm text-zinc-600">Limite inferior (-20%)</span>
                              <strong className="text-sm text-zinc-950">
                                {formatarValorUnitarioLocativo(
                                  analisePesquisaLocacao.saneamento.limiteInferior,
                                )}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-200 pb-2">
                              <span className="text-sm text-zinc-600">Limite superior (+20%)</span>
                              <strong className="text-sm text-zinc-950">
                                {formatarValorUnitarioLocativo(
                                  analisePesquisaLocacao.saneamento.limiteSuperior,
                                )}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-200 pb-2">
                              <span className="text-sm text-zinc-600">Amostras excluídas (fora de ±20%)</span>
                              <strong className="text-sm text-zinc-950">
                                {analisePesquisaLocacao.quantidadeExcluida}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-200 pb-2">
                              <span className="text-sm text-zinc-600">Média final</span>
                              <strong className="text-sm text-zinc-950">
                                {formatarValorUnitarioLocativo(
                                  analisePesquisaLocacao.estatisticasSaneadas.media,
                                )}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-200 pb-2">
                              <span className="text-sm text-zinc-600">Mediana</span>
                              <strong className="text-sm text-zinc-950">
                                {formatarValorUnitarioLocativo(
                                  analisePesquisaLocacao.estatisticasSaneadas.mediana,
                                )}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-200 pb-2">
                              <span className="text-sm text-zinc-600">Desvio-padrão amostral</span>
                              <strong className="text-sm text-zinc-950">
                                {formatarValorUnitarioLocativo(
                                  analisePesquisaLocacao.estatisticasSaneadas
                                    .desvioPadraoAmostral,
                                )}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-200 pb-2">
                              <span className="text-sm text-zinc-600">Coeficiente de variação</span>
                              <strong className="text-sm text-zinc-950">
                                {formatarPercentual(
                                  analisePesquisaLocacao.estatisticasSaneadas
                                    .coeficienteVariacao,
                                )}
                              </strong>
                            </div>
                            <div className="flex justify-between gap-4 border-b border-zinc-200 pb-2">
                              <span className="text-sm text-zinc-600">Valor unitário adotado</span>
                              <strong className="text-sm text-zinc-950">
                                {formatarValorUnitarioLocativo(
                                  analisePesquisaLocacao.valorUnitarioAdotado,
                                )}
                              </strong>
                            </div>
                          </div>

                          <p className="mt-4 text-sm leading-6 text-zinc-700">
                            {analisePesquisaLocacao.houveSaneamento
                              ? `Foram excluídos ${analisePesquisaLocacao.quantidadeExcluida} elemento(s) com valor unitário fora do intervalo de tolerância de ±20% em relação à média aritmética inicial. A média final foi recalculada somente com as amostras restantes.`
                              : "Todas as amostras válidas permaneceram dentro do intervalo de tolerância de ±20% em relação à média aritmética inicial; portanto, nenhuma amostra foi excluída."}
                          </p>
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <p className="text-sm text-zinc-600">
                      Pesquisa de mercado de locação não localizada.
                    </p>
                  )}
                </SecaoLaudo>

                <SecaoLaudo
                  numero="7"
                  titulo="Memória de cálculo do valor locativo"
                >
                  <dl>
                    <LinhaLaudo
                      titulo="Área adotada"
                      valor={formatarArea(
                        areaLocativaAdotada,
                      )}
                    />

                    <LinhaLaudo
                      titulo="Valor unitário locativo de referência"
                      valor={formatarValorUnitarioLocativo(
                        valorUnitarioLocativo,
                      )}
                    />

                    <LinhaLaudo
                      titulo="Valor locativo mensal calculado"
                      valor={formatarMoeda(
                        valorLocativoCalculado,
                      )}
                    />

                    <LinhaLaudo
                      titulo="Valor locativo mensal adotado"
                      valor={formatarMoeda(
                        valorLocativoAdotado,
                      )}
                    />
                  </dl>

                  {areaLocativaAdotada !== null &&
                  valorUnitarioLocativo !== null ? (
                    <div className="mt-6 border border-blue-200 bg-blue-50 p-5 print:break-inside-avoid">
                      <p className="text-xs font-black uppercase tracking-wide text-blue-800">
                        Memória
                      </p>

                      <p className="mt-2 text-sm leading-6 text-blue-950">
                        {formatarArea(
                          areaLocativaAdotada,
                        )}{" "}
                        ×{" "}
                        {formatarValorUnitarioLocativo(
                          valorUnitarioLocativo,
                        )}{" "}
                        ={" "}
                        <strong>
                          {formatarMoeda(
                            valorLocativoCalculado,
                          )}
                        </strong>
                      </p>
                    </div>
                  ) : null}

                  {avaliacao.calculoValorLocativo
                    ?.justificativaAreaAdotada ? (
                    <div className="mt-6 border border-amber-200 bg-amber-50 p-5 print:break-inside-avoid">
                      <p className="text-xs font-black uppercase tracking-wide text-amber-800">
                        Justificativa da área adotada
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-amber-950">
                        {
                          avaliacao.calculoValorLocativo
                            .justificativaAreaAdotada
                        }
                      </p>
                    </div>
                  ) : null}

                  {observacoesLocacaoLaudo ? (
                    <div className="mt-6 border border-zinc-300 bg-zinc-50 p-5 print:break-inside-avoid">
                      <p className="text-xs font-black uppercase tracking-wide text-zinc-700">
                        Observações técnicas
                      </p>

                      <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-800">
                        {observacoesLocacaoLaudo}
                      </p>
                    </div>
                  ) : null}
                </SecaoLaudo>
              </>
            ) : (
              <MetodoLaudo
                metodo={
                  avaliacao.metodoAvaliacao
                }
                pesquisa={
                  pesquisaSerializada
                }
                resultado={resultado}
                area={areaTecnica}
                valorUnitario={
                  valorUnitario
                }
                valorFinal={valorFinal}
                avaliando={
                  avaliacao.imovel
                    ? {
                        tipoImovel:
                          avaliacao.imovel.tipo,
                
                        area: area.valor,
                
                        quartos:
                          avaliacao.imovel.quartos,
                
                        suites:
                          avaliacao.imovel.suites,
                
                        banheiros:
                          avaliacao.imovel.banheiros,
                
                        vagas:
                          avaliacao.imovel.vagas,
                      }
                    : null
                }
                calculoEvolutivo={
                  calculoEvolutivoSerializado
                }
                calculoInvolutivo={
                  calculoInvolutivoSerializado
                }
                pesquisaInvolutivo={
                  pesquisaInvolutivoSerializada
                }
                calculoQuantificacaoCusto={
                  calculoQuantificacaoCustoSerializado
                }
              />
            )}

            <SecaoLaudo
              numero="8.1"
              titulo="Alcance, premissas e limitações"
            >
              <div className="space-y-3 text-justify">
                <p>
                  Este parecer identifica o valor de mercado na data de referência informada e nas condições registradas no cadastro, na vistoria e nas fontes efetivamente consultadas. Não constitui diagnóstico estrutural, ensaio de instalações, levantamento cadastral, medição topográfica, certidão de ônus ou orçamento de reparos, salvo quando um desses serviços estiver expressamente documentado no próprio trabalho.
                </p>

                <p>
                  As áreas e a situação registral reproduzem os documentos e informações cadastrados pelo avaliador. Divergências entre área documental, área observada e ocupação existente devem ser declaradas e podem exigir revisão da conclusão.
                </p>

                <p>
                  Os dados dos elementos comparáveis são declarações das respectivas fontes. Oferta ativa não equivale a transação concluída; anúncios vendidos, indisponíveis, sem preço confirmado ou com disponibilidade não comprovada não devem formar o quadro adotado como referências atuais.
                </p>

                <p>
                  Fotografias documentam apenas o que é visível no momento do registro. Não autorizam presumir causas, extensão oculta, estabilidade ou custo de correção de manifestações patológicas sem inspeção especializada. Imagens eventualmente tratadas devem permanecer identificadas como apoio visual e nunca substituir os arquivos originais usados como evidência.
                </p>
              </div>
            </SecaoLaudo>

            <SecaoLaudo
              numero={
                ehLocacao ||
                metodoEvolutivo ||
                metodoQuantificacaoCusto
                  ? "8"
                  : "9"
              }
              titulo="Conclusão"
            >
              {(ehJudicial
                ? conclusaoJudicial
                : conclusaoLaudo) ? (
                <p className="text-justify">
                  {ehJudicial
                    ? conclusaoJudicial
                    : conclusaoLaudo}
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
                ehLocacao ? (
                  <div className="mt-6 border-2 border-emerald-300 bg-emerald-50 p-6 text-center print:break-inside-avoid">
                    <p className="text-xs font-black uppercase tracking-[0.16em] text-emerald-700">
                      Valor locativo mensal adotado
                    </p>

                    <p className="mt-2 text-3xl font-black text-emerald-950">
                      {formatarMoeda(
                        valorFinal,
                      )}
                    </p>

                    <p className="mt-2 text-xs text-emerald-800">
                      Valor mensal na data de referência da avaliação.
                    </p>
                  </div>
                ) : (
                  <QuadroValorMercado
                    valorFormatado={formatarMoeda(
                      valorFinal,
                    )}
                    origem={
                      resultado ||
                      metodoEvolutivo ||
                      metodoInvolutivo ||
                      metodoQuantificacaoCusto
                        ? "calculado"
                        : "informado"
                    }
                  />
                )
              ) : null}
            </SecaoLaudo>

            <SecaoLaudo
              numero={numeroRegistroFotografico}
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
              numero={numeroResponsabilidadeTecnica}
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

              <SeloCofeciCreci />

              <AssinaturaLaudo
                nome={avaliacao.responsavelTecnico}
                credenciais={avaliacao.registroProfissional}
              />
            </SecaoLaudo>
          </div>
        </article>
      </div>
    </main>
  );
}
