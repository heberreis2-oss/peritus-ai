import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

type NovoLaudoPageProps = {
  searchParams: Promise<{
    avaliacaoId?: string;
  }>;
};

type DecimalLike = {
  toString(): string;
};

function gerarCodigoLaudo() {
  const agora = new Date();
  const ano = agora.getFullYear();

  const timestamp = agora
    .getTime()
    .toString()
    .slice(-6);

  const aleatorio = Math.floor(
    Math.random() * 900 + 100,
  );

  return `LAU-${ano}-${timestamp}${aleatorio}`;
}

function formatarNomeEnum(
  valor: string,
) {
  return valor
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(
      /\b\w/g,
      (letra) => letra.toUpperCase(),
    );
}

function formatarFinalidade(
  valor:
    | string
    | null
    | undefined,
) {
  const normalizado = (
    valor ?? ""
  )
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    );

  const rotulos: Record<
    string,
    string
  > = {
    COMPRA_VENDA:
      "Compra e venda",
    LOCACAO:
      "Locação",
    FINANCIAMENTO:
      "Financiamento",
    GARANTIA:
      "Garantia",
    JUDICIAL:
      "Judicial",
    INVENTARIO:
      "Inventário",
    DESAPROPRIACAO:
      "Desapropriação",
    OUTRA:
      "Outra",
  };

  return (
    rotulos[normalizado] ??
    (
      valor
        ? formatarNomeEnum(
            valor,
          )
        : "Não informada"
    )
  );
}

function formatarDataInput(
  data: Date | null,
) {
  if (!data) {
    return "";
  }

  return data
    .toISOString()
    .slice(0, 10);
}

function formatarMoeda(
  valor:
    | DecimalLike
    | number
    | null
    | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(
          valor.toString(),
        );

  if (!Number.isFinite(numero)) {
    return "Não informado";
  }

  return new Intl.NumberFormat(
    "pt-BR",
    {
      style: "currency",
      currency: "BRL",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  ).format(numero);
}

function formatarDecimal(
  valor:
    | DecimalLike
    | number
    | null
    | undefined,
  sufixo = "",
  casas = 2,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(
          valor.toString(),
        );

  if (!Number.isFinite(numero)) {
    return "Não informado";
  }

  const texto =
    new Intl.NumberFormat(
      "pt-BR",
      {
        minimumFractionDigits:
          casas,
        maximumFractionDigits:
          casas,
      },
    ).format(numero);

  return sufixo
    ? `${texto} ${sufixo}`
    : texto;
}

function formatarPercentualFator(
  valor:
    | DecimalLike
    | number
    | null
    | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(
          valor.toString(),
        );

  if (!Number.isFinite(numero)) {
    return "Não informado";
  }

  return new Intl.NumberFormat(
    "pt-BR",
    {
      style: "percent",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  ).format(numero);
}

function formatarFator(
  valor:
    | DecimalLike
    | number
    | null
    | undefined,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "Não informado";
  }

  const numero =
    typeof valor === "number"
      ? valor
      : Number(
          valor.toString(),
        );

  if (!Number.isFinite(numero)) {
    return "Não informado";
  }

  return new Intl.NumberFormat(
    "pt-BR",
    {
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    },
  ).format(numero);
}

function garantirPontuacaoFinal(
  texto:
    | string
    | null
    | undefined,
) {
  const valor =
    texto?.trim() ?? "";

  if (!valor) {
    return "";
  }

  if (/[.!?;:]$/.test(valor)) {
    return valor;
  }

  return `${valor}.`;
}

function normalizarMetodo(
  metodo:
    | string
    | null
    | undefined,
) {
  return (metodo ?? "")
    .trim()
    .toUpperCase()
    .normalize("NFD")
    .replace(
      /[\u0300-\u036f]/g,
      "",
    );
}

async function criarLaudo(
  formData: FormData,
) {
  "use server";

  const titulo = String(
    formData.get("titulo") ?? "",
  ).trim();

  const tipo = String(
    formData.get("tipo") ?? "",
  ).trim();

  const avaliacaoId = String(
    formData.get("avaliacaoId") ?? "",
  ).trim();

  const dataEmissaoInformada =
    String(
      formData.get(
        "dataEmissao",
      ) ?? "",
    ).trim();

  const descricaoImovel =
    String(
      formData.get(
        "descricaoImovel",
      ) ?? "",
    ).trim();

  const conclusao = String(
    formData.get("conclusao") ?? "",
  ).trim();

  const observacoes = String(
    formData.get("observacoes") ?? "",
  ).trim();

  if (!titulo) {
    throw new Error(
      "Informe o título do laudo.",
    );
  }

  if (!tipo) {
    throw new Error(
      "Informe o tipo do laudo.",
    );
  }

  if (!avaliacaoId) {
    throw new Error(
      "Vincule uma avaliação ao laudo.",
    );
  }

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id: avaliacaoId,
      },

      select: {
        id: true,
        clienteId: true,
        imovelId: true,
        finalidade: true,
        valorAvaliado: true,
        metodoAvaliacao: true,
        grauFundamentacao: true,
        responsavelTecnico: true,
        registroProfissional: true,
      },
    });

  if (!avaliacao) {
    throw new Error(
      "A avaliação vinculada não foi encontrada.",
    );
  }

  if (
    !avaliacao.clienteId ||
    !avaliacao.imovelId
  ) {
    throw new Error(
      "A avaliação precisa possuir cliente e imóvel vinculados.",
    );
  }

  const dataEmissao =
    dataEmissaoInformada
      ? new Date(
          `${dataEmissaoInformada}T12:00:00.000Z`,
        )
      : null;

  if (
    dataEmissao &&
    Number.isNaN(
      dataEmissao.getTime(),
    )
  ) {
    throw new Error(
      "A data de emissão informada é inválida.",
    );
  }

  let codigo =
    gerarCodigoLaudo();

  while (
    await prisma.laudo.findUnique({
      where: {
        codigo,
      },

      select: {
        id: true,
      },
    })
  ) {
    codigo =
      gerarCodigoLaudo();
  }

  await prisma.laudo.create({
    data: {
      codigo,
      titulo,
      tipo,

      clienteId:
        avaliacao.clienteId,

      imovelId:
        avaliacao.imovelId,

      avaliacaoId:
        avaliacao.id,

      finalidade:
        avaliacao.finalidade,

      dataEmissao,

      valorAvaliado:
        avaliacao.valorAvaliado,

      /*
       * Não inventamos mais um método
       * Comparativo quando a avaliação
       * não possui método informado.
       */
      metodoAvaliacao:
        avaliacao.metodoAvaliacao,

      grauFundamentacao:
        avaliacao.grauFundamentacao,

      responsavelTecnico:
        avaliacao.responsavelTecnico,

      registroProfissional:
        avaliacao.registroProfissional,

      descricaoImovel:
        descricaoImovel ||
        null,

      conclusao:
        conclusao || null,

      observacoes:
        observacoes || null,
    },
  });

  revalidatePath("/laudos");

  revalidatePath(
    `/avaliacoes/${avaliacao.id}`,
  );

  redirect("/laudos");
}

export default async function NovoLaudoPage({
  searchParams,
}: NovoLaudoPageProps) {
  const parametros =
    await searchParams;

  const avaliacaoIdInformada =
    typeof parametros.avaliacaoId ===
    "string"
      ? parametros.avaliacaoId
      : "";

  const [
    clientes,
    imoveis,
    avaliacoes,
  ] = await Promise.all([
    prisma.cliente.findMany({
      where: {
        status: "ATIVO",
      },

      select: {
        id: true,
        nome: true,
      },

      orderBy: {
        nome: "asc",
      },
    }),

    prisma.imovel.findMany({
      where: {
        status: "ATIVO",
      },

      select: {
        id: true,
        titulo: true,
        clienteId: true,
      },

      orderBy: {
        titulo: "asc",
      },
    }),

    prisma.avaliacao.findMany({
      where: {
        status: {
          not: "CANCELADA",
        },
      },

      select: {
        id: true,
        codigo: true,
        titulo: true,
        status: true,
        clienteId: true,
        imovelId: true,
        finalidade: true,
        dataReferencia: true,

        valorAvaliado: true,
        metodoAvaliacao: true,
        grauFundamentacao: true,
        grauPrecisao: true,

        responsavelTecnico: true,
        registroProfissional: true,

        calculoValorLocativo: {
          select: {
            pesquisaMercadoId:
              true,

            areaAdotada:
              true,

            valorUnitarioReferencia:
              true,

            valorLocativoCalculado:
              true,

            valorAdotado:
              true,

            justificativaAreaAdotada:
              true,

            observacoes:
              true,
          },
        },

        calculoEvolutivo: {
          select: {
            pesquisaMercadoId:
              true,

            valorUnitarioTerreno:
              true,

            areaTerrenoAdotada:
              true,

            valorTerreno:
              true,

            areaConstruida:
              true,

            justificativaAreaAdotada:
              true,

            custoUnitario:
              true,

            fatorDepreciacao:
              true,

            valorBenfeitorias:
              true,

            fatorComercializacao:
              true,

            valorCalculado:
              true,

            valorAdotado:
              true,

            observacoes:
              true,
          },
        },

        calculoQuantificacaoCusto: {
          select: {
            areaConstruida: true,
            custoUnitario: true,
            custoReproducao: true,
            fatorDepreciacao: true,
            valorCalculado: true,
            valorAdotado: true,
            fonteCusto: true,
            observacoes: true,
          },
        },

        calculoInvolutivo: {
          select: {
            pesquisaMercadoId:
              true,

            areaComercializavel:
              true,

            valorUnitarioReferencia:
              true,

            receitaGeralVendas:
              true,

            custosUrbanizacao:
              true,

            custosConstrucao:
              true,

            despesasAdicionais:
              true,

            lucroEmpreendedor:
              true,

            valorCalculado:
              true,

            valorAdotado:
              true,

            observacoes:
              true,
          },
        },

        cliente: {
          select: {
            nome: true,
            status: true,
          },
        },

        imovel: {
          select: {
            id: true,
            codigo: true,
            titulo: true,
            tipo: true,
            status: true,
            cep: true,
            logradouro: true,
            numero: true,
            complemento: true,
            bairro: true,
            cidade: true,
            estado: true,
            areaTerreno: true,
            areaConstruida: true,
            areaPrivativa: true,
            quartos: true,
            suites: true,
            banheiros: true,
            vagas: true,
            anoConstrucao: true,
            padraoConstrutivo: true,
            conservacao: true,
            descricao: true,
            observacoes: true,
          },
        },

        vistorias: {
          where: {
            status: {
              not: "CANCELADA",
            },
          },

          orderBy: {
            criadoEm: "desc",
          },

          select: {
            id: true,
            codigo: true,
            titulo: true,
            status: true,
            dataRealizada: true,
            estadoConservacao: true,
            infraestrutura: true,
            caracteristicasObservadas: true,
            anotacoesTecnicas: true,
            observacoes: true,

            ambientes: {
              orderBy: {
                ordem: "asc",
              },

              select: {
                nome: true,
                tipo: true,
                descricao: true,
                caracteristicas: true,
                observacoes: true,
              },
            },

            patologias: {
              orderBy: {
                criadoEm: "asc",
              },

              select: {
                localizacao: true,
                tipo: true,
                descricao: true,
                gravidade: true,
                recomendacao: true,
              },
            },
          },
        },
      },

      orderBy: {
        atualizadoEm: "desc",
      },
    }),
  ]);

  const avaliacoesDisponiveis =
    avaliacoes.filter(
      (avaliacao) =>
        avaliacao.cliente
          ?.status ===
          "ATIVO" &&
        avaliacao.imovel
          ?.status ===
          "ATIVO",
    );

  const avaliacaoSelecionada =
    avaliacoesDisponiveis.find(
      (avaliacao) =>
        avaliacao.id ===
        avaliacaoIdInformada,
    ) ?? null;

  const clienteSelecionado =
    avaliacaoSelecionada
      ? clientes.find(
          (cliente) =>
            cliente.id ===
            avaliacaoSelecionada.clienteId,
        ) ?? null
      : null;

  const imovelSelecionado =
    avaliacaoSelecionada
      ? imoveis.find(
          (imovel) =>
            imovel.id ===
            avaliacaoSelecionada.imovelId,
        ) ?? null
      : null;

  /*
   * No schema atual, pesquisaMercadoId
   * é apenas um String? dentro de
   * CalculoInvolutivo. Por isso a
   * pesquisa é carregada separadamente.
   */
  const pesquisaLocacao =
    avaliacaoSelecionada
      ?.calculoValorLocativo
      ?.pesquisaMercadoId
      ? await prisma.pesquisaMercado.findFirst({
          where: {
            id:
              avaliacaoSelecionada
                .calculoValorLocativo
                .pesquisaMercadoId,

            avaliacaoId:
              avaliacaoSelecionada.id,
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

            _count: {
              select: {
                amostras:
                  true,
              },
            },
          },
        })
      : null;

  const pesquisaEvolutivo =
    avaliacaoSelecionada
      ?.calculoEvolutivo
      ?.pesquisaMercadoId
      ? await prisma.pesquisaMercado.findFirst({
          where: {
            id:
              avaliacaoSelecionada
                .calculoEvolutivo
                .pesquisaMercadoId,

            avaliacaoId:
              avaliacaoSelecionada.id,
          },

          select: {
            id: true,
            codigo: true,
            titulo: true,
            tipologia: true,
            cidade: true,
            estado: true,
            bairroRegiao: true,

            _count: {
              select: {
                amostras:
                  true,
              },
            },
          },
        })
      : null;

  const pesquisaInvolutivo =
    avaliacaoSelecionada
      ?.calculoInvolutivo
      ?.pesquisaMercadoId
      ? await prisma.pesquisaMercado.findFirst({
          where: {
            id:
              avaliacaoSelecionada
                .calculoInvolutivo
                .pesquisaMercadoId,

            avaliacaoId:
              avaliacaoSelecionada.id,
          },

          select: {
            id: true,
            codigo: true,
            titulo: true,
            tipologia: true,
            cidade: true,
            estado: true,
            bairroRegiao: true,

            _count: {
              select: {
                amostras:
                  true,
              },
            },
          },
        })
      : null;

  const tituloInicial =
    avaliacaoSelecionada &&
    imovelSelecionado
      ? `Laudo ${imovelSelecionado.titulo}`
      : "";

  const dataEmissaoInicial =
    formatarDataInput(
      avaliacaoSelecionada
        ?.dataReferencia ??
        null,
    );

  const finalidadeInicial =
    avaliacaoSelecionada
      ?.finalidade ?? "";

  const responsavelInicial =
    avaliacaoSelecionada
      ?.responsavelTecnico ??
    "";

  const registroInicial =
    avaliacaoSelecionada
      ?.registroProfissional ??
    "";

  const metodoInicial =
    avaliacaoSelecionada
      ?.metodoAvaliacao ??
    "";

  const grauFundamentacaoInicial =
    avaliacaoSelecionada
      ?.grauFundamentacao ??
    "";

  const grauPrecisaoInicial =
    avaliacaoSelecionada
      ?.grauPrecisao ??
    "";

  const calculoValorLocativo =
    avaliacaoSelecionada
      ?.calculoValorLocativo ??
    null;

  const calculoInvolutivo =
    avaliacaoSelecionada
      ?.calculoInvolutivo ??
    null;

  const calculoEvolutivo =
    avaliacaoSelecionada
      ?.calculoEvolutivo ??
    null;

  const calculoQuantificacaoCusto =
    avaliacaoSelecionada
      ?.calculoQuantificacaoCusto ??
    null;

  const finalidadeNormalizada =
    (
      finalidadeInicial ?? ""
    )
      .trim()
      .toUpperCase()
      .normalize("NFD")
      .replace(
        /[\u0300-\u036f]/g,
        "",
      );

  const ehLocacao =
    finalidadeNormalizada ===
    "LOCACAO";

  const metodoNormalizado =
    normalizarMetodo(
      metodoInicial,
    );

  const ehEvolutivo =
    metodoNormalizado.includes(
      "EVOLUTIVO",
    );

  const ehQuantificacaoCusto =
    metodoNormalizado.includes(
      "QUANTIFICACAO",
    ) ||
    metodoNormalizado.includes(
      "CUSTO",
    );

  const ehInvolutivo =
    normalizarMetodo(
      metodoInicial,
    ).includes(
      "INVOLUTIVO",
    );

  const vistoriaSelecionada =
    avaliacaoSelecionada
      ?.vistorias.find(
        (vistoria) =>
          vistoria.status ===
          "REALIZADA",
      ) ??
    avaliacaoSelecionada
      ?.vistorias[0] ??
    null;

  const imovelDetalhado =
    avaliacaoSelecionada
      ?.imovel ??
    null;

  const enderecoAutomatico =
    imovelDetalhado
      ? [
          [
            imovelDetalhado.logradouro,
            imovelDetalhado.numero,
            imovelDetalhado.complemento,
          ]
            .filter(Boolean)
            .join(", "),
          [
            imovelDetalhado.bairro,
            imovelDetalhado.cidade,
            imovelDetalhado.estado,
          ]
            .filter(Boolean)
            .join(" - "),
          imovelDetalhado.cep
            ? `CEP ${imovelDetalhado.cep}`
            : null,
        ]
          .filter(Boolean)
          .join(" | ")
      : "";

  const descricaoAutomaticaPartes: string[] =
    [];

  if (imovelDetalhado) {
    descricaoAutomaticaPartes.push(
      `Imóvel ${formatarNomeEnum(
        String(
          imovelDetalhado.tipo,
        ),
      ).toLowerCase()}, identificado como "${imovelDetalhado.titulo}".`,
    );

    if (enderecoAutomatico) {
      descricaoAutomaticaPartes.push(
        `Endereço: ${enderecoAutomatico}.`,
      );
    }

    const areas: string[] = [];

    const tipoImovelNormalizado =
      String(
        imovelDetalhado.tipo,
      )
        .trim()
        .toUpperCase()
        .normalize("NFD")
        .replace(
          /[\u0300-\u036f]/g,
          "",
        );

    const ehUnidadeAutonoma =
      [
        "APARTAMENTO",
        "SALA_COMERCIAL",
        "LOJA",
      ].includes(
        tipoImovelNormalizado,
      );

    if (
      ehUnidadeAutonoma &&
      imovelDetalhado.areaPrivativa
    ) {
      areas.push(
        `área privativa de ${formatarDecimal(
          imovelDetalhado.areaPrivativa,
          "m²",
        )}`,
      );
    } else {
      if (
        imovelDetalhado.areaTerreno
      ) {
        areas.push(
          `área de terreno de ${formatarDecimal(
            imovelDetalhado.areaTerreno,
            "m²",
          )}`,
        );
      }

      if (
        imovelDetalhado.areaConstruida
      ) {
        areas.push(
          `área construída de ${formatarDecimal(
            imovelDetalhado.areaConstruida,
            "m²",
          )}`,
        );
      }

      if (
        imovelDetalhado.areaPrivativa
      ) {
        areas.push(
          `área privativa de ${formatarDecimal(
            imovelDetalhado.areaPrivativa,
            "m²",
          )}`,
        );
      }
    }

    if (areas.length > 0) {
      descricaoAutomaticaPartes.push(
        `${
          ehUnidadeAutonoma
            ? "Área da unidade cadastrada"
            : "Dados de área cadastrados"
        }: ${areas.join(
          "; ",
        )}.`,
      );
    }

    const composicao: string[] = [];

    if (
      imovelDetalhado.quartos !==
      null
    ) {
      composicao.push(
        `${imovelDetalhado.quartos} quarto${
          imovelDetalhado.quartos ===
          1
            ? ""
            : "s"
        }`,
      );
    }

    if (
      imovelDetalhado.suites !==
      null
    ) {
      composicao.push(
        `${imovelDetalhado.suites} suíte${
          imovelDetalhado.suites ===
          1
            ? ""
            : "s"
        }`,
      );
    }

    if (
      imovelDetalhado.banheiros !==
      null
    ) {
      composicao.push(
        `${imovelDetalhado.banheiros} banheiro${
          imovelDetalhado.banheiros ===
          1
            ? ""
            : "s"
        }`,
      );
    }

    if (
      imovelDetalhado.vagas !==
      null
    ) {
      composicao.push(
        `${imovelDetalhado.vagas} vaga${
          imovelDetalhado.vagas ===
          1
            ? ""
            : "s"
        }`,
      );
    }

    if (composicao.length > 0) {
      descricaoAutomaticaPartes.push(
        `Composição cadastrada: ${composicao.join(
          ", ",
        )}.`,
      );
    }

    if (
      imovelDetalhado.anoConstrucao
    ) {
      descricaoAutomaticaPartes.push(
        `Ano de construção informado: ${imovelDetalhado.anoConstrucao}.`,
      );
    }

    if (
      imovelDetalhado.padraoConstrutivo
    ) {
      descricaoAutomaticaPartes.push(
        `Padrão construtivo cadastrado: ${imovelDetalhado.padraoConstrutivo}.`,
      );
    }

    if (
      imovelDetalhado.conservacao
    ) {
      descricaoAutomaticaPartes.push(
        `Estado de conservação cadastrado no imóvel: ${imovelDetalhado.conservacao}.`,
      );
    }

    if (
      imovelDetalhado.descricao
    ) {
      descricaoAutomaticaPartes.push(
        imovelDetalhado.descricao,
      );
    }
  }

  if (vistoriaSelecionada) {
    if (
      vistoriaSelecionada.estadoConservacao
    ) {
      descricaoAutomaticaPartes.push(
        `Na vistoria, foi registrado o estado de conservação: ${vistoriaSelecionada.estadoConservacao}.`,
      );
    }

    if (
      vistoriaSelecionada.infraestrutura
    ) {
      descricaoAutomaticaPartes.push(
        `Infraestrutura observada: ${garantirPontuacaoFinal(
          vistoriaSelecionada.infraestrutura,
        )}`,
      );
    }

    if (
      vistoriaSelecionada.caracteristicasObservadas
    ) {
      descricaoAutomaticaPartes.push(
        `Características observadas em vistoria: ${garantirPontuacaoFinal(
          vistoriaSelecionada.caracteristicasObservadas,
        )}`,
      );
    }

    if (
      vistoriaSelecionada.ambientes.length >
      0
    ) {
      const ambientes =
        vistoriaSelecionada.ambientes
          .map(
            (ambiente) => {
              const detalhes = [
                ambiente.tipo,
                ambiente.descricao,
                ambiente.caracteristicas,
                ambiente.observacoes,
              ].filter(Boolean);

              return detalhes.length > 0
                ? `${ambiente.nome} (${detalhes.join(
                    "; ",
                  )})`
                : ambiente.nome;
            },
          )
          .join("; ");

      descricaoAutomaticaPartes.push(
        `Ambientes registrados na vistoria: ${ambientes}.`,
      );
    }

    if (
      vistoriaSelecionada.anotacoesTecnicas
    ) {
      descricaoAutomaticaPartes.push(
        `Anotações técnicas da vistoria: ${garantirPontuacaoFinal(
          vistoriaSelecionada.anotacoesTecnicas,
        )}`,
      );
    }

    if (
      vistoriaSelecionada.observacoes
    ) {
      descricaoAutomaticaPartes.push(
        `Observações da vistoria: ${garantirPontuacaoFinal(
          vistoriaSelecionada.observacoes,
        )}`,
      );
    }

    if (
      vistoriaSelecionada.patologias.length >
      0
    ) {
      const patologias =
        vistoriaSelecionada.patologias
          .map(
            (patologia) => {
              const detalhes = [
                patologia.localizacao
                  ? `localização: ${patologia.localizacao}`
                  : null,
                patologia.gravidade
                  ? `gravidade: ${patologia.gravidade}`
                  : null,
                patologia.recomendacao
                  ? `recomendação: ${patologia.recomendacao}`
                  : null,
              ].filter(Boolean);

              return `${patologia.tipo}: ${patologia.descricao}${
                detalhes.length > 0
                  ? ` (${detalhes.join(
                      "; ",
                    )})`
                  : ""
              }`;
            },
          )
          .join("; ");

      descricaoAutomaticaPartes.push(
        `Patologias registradas na vistoria: ${patologias}.`,
      );
    }
  }

  const descricaoAutomatica =
    descricaoAutomaticaPartes.join(
      "\n\n",
    );

  const conclusaoAutomaticaPartes: string[] =
    [];

  if (
    ehLocacao &&
    calculoValorLocativo
  ) {
    conclusaoAutomaticaPartes.push(
      "Para a presente avaliação locativa foi adotado o Método Comparativo Direto de Dados de Mercado.",
    );

    if (
      calculoValorLocativo.areaAdotada &&
      calculoValorLocativo.valorUnitarioReferencia &&
      calculoValorLocativo.valorLocativoCalculado
    ) {
      conclusaoAutomaticaPartes.push(
        `Considerou-se área adotada de ${formatarDecimal(
          calculoValorLocativo.areaAdotada,
          "m²",
        )} e valor unitário locativo de referência de ${formatarMoeda(
          calculoValorLocativo.valorUnitarioReferencia,
        )}/m²/mês, resultando em valor locativo mensal calculado de ${formatarMoeda(
          calculoValorLocativo.valorLocativoCalculado,
        )}.`,
      );
    }

    const valorLocativoAdotado =
      calculoValorLocativo.valorAdotado ??
      calculoValorLocativo.valorLocativoCalculado ??
      avaliacaoSelecionada
        ?.valorAvaliado ??
      null;

    if (valorLocativoAdotado) {
      conclusaoAutomaticaPartes.push(
        `O valor locativo mensal adotado para o imóvel é de ${formatarMoeda(
          valorLocativoAdotado,
        )}.`,
      );
    }

    if (pesquisaLocacao) {
      conclusaoAutomaticaPartes.push(
        `A pesquisa de mercado utilizada foi ${pesquisaLocacao.codigo} — ${pesquisaLocacao.titulo}, referente à tipologia ${
          pesquisaLocacao.tipologia
            ? formatarNomeEnum(
                pesquisaLocacao.tipologia,
              )
            : "não informada"
        }, com ${pesquisaLocacao._count.amostras} elemento${
          pesquisaLocacao._count.amostras ===
          1
            ? ""
            : "s"
        } cadastrado${
          pesquisaLocacao._count.amostras ===
          1
            ? ""
            : "s"
        }.`,
      );
    }

    if (
      calculoValorLocativo.observacoes
    ) {
      conclusaoAutomaticaPartes.push(
        `Observações técnicas do valor locativo: ${calculoValorLocativo.observacoes}`,
      );
    }
  } else if (
    ehEvolutivo &&
    calculoEvolutivo
  ) {
    conclusaoAutomaticaPartes.push(
      "Para a presente avaliação foi adotado o Método Evolutivo.",
    );

    if (
      calculoEvolutivo.areaTerrenoAdotada &&
      calculoEvolutivo.valorUnitarioTerreno &&
      calculoEvolutivo.valorTerreno
    ) {
      conclusaoAutomaticaPartes.push(
        `O valor do terreno foi determinado com base em pesquisa de mercado, considerando área de ${formatarDecimal(
          calculoEvolutivo.areaTerrenoAdotada,
          "m²",
        )} e valor unitário de referência de ${formatarMoeda(
          calculoEvolutivo.valorUnitarioTerreno,
        )}/m², resultando em ${formatarMoeda(
          calculoEvolutivo.valorTerreno,
        )}.`,
      );
    }

    if (
      calculoEvolutivo.areaConstruida &&
      calculoEvolutivo.custoUnitario
    ) {
      const custoReproducao =
        Number(
          calculoEvolutivo.areaConstruida.toString(),
        ) *
        Number(
          calculoEvolutivo.custoUnitario.toString(),
        );

      if (
        Number.isFinite(
          custoReproducao,
        )
      ) {
        conclusaoAutomaticaPartes.push(
          `Para as benfeitorias, considerou-se área construída de ${formatarDecimal(
            calculoEvolutivo.areaConstruida,
            "m²",
          )} e custo unitário de reprodução de ${formatarMoeda(
            calculoEvolutivo.custoUnitario,
          )}/m², resultando em custo de reprodução de ${formatarMoeda(
            custoReproducao,
          )}.`,
        );
      }
    }

    if (
      calculoEvolutivo.fatorDepreciacao &&
      calculoEvolutivo.valorBenfeitorias
    ) {
      conclusaoAutomaticaPartes.push(
        `Aplicado o fator de depreciação de ${formatarFator(
          calculoEvolutivo.fatorDepreciacao,
        )}, obteve-se o valor das benfeitorias de ${formatarMoeda(
          calculoEvolutivo.valorBenfeitorias,
        )}.`,
      );
    }

    if (
      calculoEvolutivo.valorTerreno &&
      calculoEvolutivo.valorBenfeitorias
    ) {
      const subtotal =
        Number(
          calculoEvolutivo.valorTerreno.toString(),
        ) +
        Number(
          calculoEvolutivo.valorBenfeitorias.toString(),
        );

      if (
        Number.isFinite(
          subtotal,
        )
      ) {
        conclusaoAutomaticaPartes.push(
          `A soma do terreno e das benfeitorias corresponde a ${formatarMoeda(
            subtotal,
          )}.`,
        );
      }
    }

    if (
      calculoEvolutivo.fatorComercializacao &&
      calculoEvolutivo.valorCalculado
    ) {
      conclusaoAutomaticaPartes.push(
        `Aplicado o fator de comercialização de ${formatarFator(
          calculoEvolutivo.fatorComercializacao,
        )}, o valor determinado pelo Método Evolutivo corresponde a ${formatarMoeda(
          calculoEvolutivo.valorCalculado,
        )}.`,
      );
    }

    if (
      calculoEvolutivo.valorAdotado
    ) {
      conclusaoAutomaticaPartes.push(
        `O valor adotado para a avaliação é de ${formatarMoeda(
          calculoEvolutivo.valorAdotado,
        )}.`,
      );
    }

    if (pesquisaEvolutivo) {
      conclusaoAutomaticaPartes.push(
        `A pesquisa de mercado utilizada para fundamentar o valor do terreno foi ${pesquisaEvolutivo.codigo} — ${pesquisaEvolutivo.titulo}, com ${pesquisaEvolutivo._count.amostras} elemento${
          pesquisaEvolutivo._count.amostras === 1
            ? ""
            : "s"
        } cadastrado${
          pesquisaEvolutivo._count.amostras === 1
            ? ""
            : "s"
        }.`,
      );
    }
  } else if (
    ehInvolutivo &&
    calculoInvolutivo
  ) {
    conclusaoAutomaticaPartes.push(
      "Para a presente avaliação foi adotado o Método Involutivo.",
    );

    if (
      calculoInvolutivo.areaComercializavel &&
      calculoInvolutivo.valorUnitarioReferencia &&
      calculoInvolutivo.receitaGeralVendas
    ) {
      conclusaoAutomaticaPartes.push(
        `A Receita Geral de Vendas do empreendimento hipotético foi estimada considerando área comercializável de ${formatarDecimal(
          calculoInvolutivo.areaComercializavel,
          "m²",
        )} e valor unitário de referência de ${formatarMoeda(
          calculoInvolutivo.valorUnitarioReferencia,
        )}/m², resultando em VGV de ${formatarMoeda(
          calculoInvolutivo.receitaGeralVendas,
        )}.`,
      );
    }

    const custosTotaisInvolutivo =
      Number(
        calculoInvolutivo.custosUrbanizacao?.toString() ?? 0,
      ) +
      Number(
        calculoInvolutivo.custosConstrucao?.toString() ?? 0,
      ) +
      Number(
        calculoInvolutivo.despesasAdicionais?.toString() ?? 0,
      );

    if (
      Number.isFinite(
        custosTotaisInvolutivo,
      )
    ) {
      conclusaoAutomaticaPartes.push(
        `Foram considerados custos de urbanização de ${formatarMoeda(
          calculoInvolutivo.custosUrbanizacao,
        )}, custos de construção de ${formatarMoeda(
          calculoInvolutivo.custosConstrucao,
        )} e despesas adicionais de ${formatarMoeda(
          calculoInvolutivo.despesasAdicionais,
        )}, totalizando ${formatarMoeda(
          custosTotaisInvolutivo,
        )}.`,
      );
    }

    if (
      calculoInvolutivo.lucroEmpreendedor &&
      calculoInvolutivo.receitaGeralVendas
    ) {
      const valorLucroEmpreendedor =
        Number(
          calculoInvolutivo.receitaGeralVendas.toString(),
        ) *
        Number(
          calculoInvolutivo.lucroEmpreendedor.toString(),
        );

      if (
        Number.isFinite(
          valorLucroEmpreendedor,
        )
      ) {
        conclusaoAutomaticaPartes.push(
          `Adotou-se taxa de lucro do empreendedor de ${formatarPercentualFator(
            calculoInvolutivo.lucroEmpreendedor,
          )}, correspondente a ${formatarMoeda(
            valorLucroEmpreendedor,
          )}.`,
        );
      }
    }

    if (
      calculoInvolutivo.valorCalculado
    ) {
      conclusaoAutomaticaPartes.push(
        `Após a dedução dos custos, despesas e lucro do empreendedor da Receita Geral de Vendas, obteve-se valor residual calculado de ${formatarMoeda(
          calculoInvolutivo.valorCalculado,
        )}.`,
      );
    }

    if (
      calculoInvolutivo.valorAdotado
    ) {
      conclusaoAutomaticaPartes.push(
        `O valor adotado para a avaliação é de ${formatarMoeda(
          calculoInvolutivo.valorAdotado,
        )}.`,
      );
    }

    if (pesquisaInvolutivo) {
      conclusaoAutomaticaPartes.push(
        `A pesquisa de mercado utilizada para fundamentar as premissas de comercialização foi ${pesquisaInvolutivo.codigo} — ${pesquisaInvolutivo.titulo}, referente ao produto ${
          pesquisaInvolutivo.tipologia
            ? formatarNomeEnum(
                pesquisaInvolutivo.tipologia,
              )
            : "não informado"
        }, com ${pesquisaInvolutivo._count.amostras} elemento${
          pesquisaInvolutivo._count.amostras === 1
            ? ""
            : "s"
        } cadastrado${
          pesquisaInvolutivo._count.amostras === 1
            ? ""
            : "s"
        }.`,
      );
    }

    if (
      calculoInvolutivo.observacoes
    ) {
      conclusaoAutomaticaPartes.push(
        `Observações do Método Involutivo: ${calculoInvolutivo.observacoes}.`,
      );
    }
  } else if (
    ehQuantificacaoCusto &&
    calculoQuantificacaoCusto
  ) {
    conclusaoAutomaticaPartes.push(
      "Para a presente avaliação foi adotado o Método da Quantificação do Custo.",
    );

    if (
      calculoQuantificacaoCusto.areaConstruida &&
      calculoQuantificacaoCusto.custoUnitario &&
      calculoQuantificacaoCusto.custoReproducao
    ) {
      conclusaoAutomaticaPartes.push(
        `Considerou-se área construída de ${formatarDecimal(
          calculoQuantificacaoCusto.areaConstruida,
          "m²",
        )} e custo unitário de reprodução de ${formatarMoeda(
          calculoQuantificacaoCusto.custoUnitario,
        )}/m², resultando em custo de reprodução de ${formatarMoeda(
          calculoQuantificacaoCusto.custoReproducao,
        )}.`,
      );
    }

    if (
      calculoQuantificacaoCusto.fatorDepreciacao &&
      calculoQuantificacaoCusto.valorCalculado
    ) {
      conclusaoAutomaticaPartes.push(
        `Aplicado o fator de depreciação de ${formatarPercentualFator(
          calculoQuantificacaoCusto.fatorDepreciacao,
        )}, obteve-se o valor calculado das benfeitorias de ${formatarMoeda(
          calculoQuantificacaoCusto.valorCalculado,
        )}.`,
      );
    }

    if (
      calculoQuantificacaoCusto.valorAdotado
    ) {
      conclusaoAutomaticaPartes.push(
        `O valor adotado para a avaliação é de ${formatarMoeda(
          calculoQuantificacaoCusto.valorAdotado,
        )}.`,
      );
    }

    if (
      calculoQuantificacaoCusto.fonteCusto
    ) {
      conclusaoAutomaticaPartes.push(
        `Fonte do custo unitário informada: ${calculoQuantificacaoCusto.fonteCusto}.`,
      );
    }
  } else if (
    avaliacaoSelecionada
      ?.valorAvaliado
  ) {
    const metodoParaConclusao =
      metodoInicial ||
      "método informado na avaliação";

    const metodoJaPossuiPrefixo =
      normalizarMetodo(
        metodoParaConclusao,
      ).startsWith(
        "METODO",
      );

    conclusaoAutomaticaPartes.push(
      `A avaliação foi desenvolvida ${
        metodoJaPossuiPrefixo
          ? `pelo ${metodoParaConclusao}`
          : `pelo método ${metodoParaConclusao}`
      }, tendo sido adotado o valor de ${formatarMoeda(
        avaliacaoSelecionada.valorAvaliado,
      )}.`,
    );
  }

  if (
    avaliacaoSelecionada
      ?.dataReferencia
  ) {
    conclusaoAutomaticaPartes.push(
      `Data de referência da avaliação: ${new Intl.DateTimeFormat(
        "pt-BR",
        {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          timeZone: "UTC",
        },
      ).format(
        avaliacaoSelecionada.dataReferencia,
      )}.`,
    );
  }

  const conclusaoAutomatica =
    conclusaoAutomaticaPartes.join(
      "\n\n",
    );

  return (
    <AppLayout
      title="Novo Laudo"
      subtitle="Cadastre as informações para emissão de um novo laudo"
      activeItem="Laudos"
    >
      <form
        action={criarLaudo}
        className="space-y-6"
      >
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Dados do Laudo
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label
                htmlFor="titulo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Título do laudo *
              </label>

              <input
                id="titulo"
                name="titulo"
                type="text"
                required
                defaultValue={
                  tituloInicial
                }
                placeholder="Ex.: Laudo de avaliação do imóvel residencial"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="avaliacaoId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Avaliação vinculada *
              </label>

              <select
                id="avaliacaoId"
                name="avaliacaoId"
                required
                defaultValue={
                  avaliacaoSelecionada
                    ?.id ?? ""
                }
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">
                  Selecione a avaliação
                </option>

                {avaliacoesDisponiveis.map(
                  (avaliacao) => (
                    <option
                      key={
                        avaliacao.id
                      }
                      value={
                        avaliacao.id
                      }
                    >
                      {
                        avaliacao.codigo
                      }
                      {" — "}
                      {
                        avaliacao.titulo
                      }
                      {" ("}
                      {formatarNomeEnum(
                        avaliacao.status,
                      )}
                      {")"}
                    </option>
                  ),
                )}
              </select>

              {avaliacoesDisponiveis.length ===
              0 ? (
                <p className="mt-2 text-xs text-amber-700">
                  Nenhuma avaliação válida está disponível.
                </p>
              ) : null}

              <p className="mt-2 text-xs text-slate-500">
                Cliente, imóvel, finalidade e dados técnicos são carregados da avaliação vinculada.
              </p>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Cliente
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {clienteSelecionado
                  ?.nome ??
                  "Carregado pela avaliação selecionada"}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Imóvel
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {imovelSelecionado
                  ?.titulo ??
                  "Carregado pela avaliação selecionada"}
              </div>
            </div>

            <div>
              <label
                htmlFor="tipo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Tipo de laudo *
              </label>

              <select
                id="tipo"
                name="tipo"
                required
                defaultValue=""
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option
                  value=""
                  disabled
                >
                  Selecione o tipo
                </option>

                <option value="Avaliação Residencial">
                  Avaliação Residencial
                </option>

                <option value="Avaliação Comercial">
                  Avaliação Comercial
                </option>

                <option value="Perícia Judicial">
                  Perícia Judicial
                </option>

                <option value="Garantia Bancária">
                  Garantia Bancária
                </option>

                <option value="Inventário">
                  Inventário
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="dataEmissao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Data de emissão
              </label>

              <input
                id="dataEmissao"
                name="dataEmissao"
                type="date"
                defaultValue={
                  dataEmissaoInicial
                }
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Responsável técnico
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {responsavelInicial ||
                  "Não informado na avaliação"}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Registro profissional
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
                {registroInicial ||
                  "Não informado na avaliação"}
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Informações da Avaliação
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Finalidade
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800">
                {formatarFinalidade(
                  finalidadeInicial,
                )}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                {ehLocacao
                  ? "Valor locativo mensal"
                  : "Valor avaliado"}
              </label>

              <div className="min-h-12 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
                {formatarMoeda(
                  avaliacaoSelecionada
                    ?.valorAvaliado,
                )}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Método de avaliação
              </label>

              <div className="min-h-12 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm font-semibold text-blue-900">
                {metodoInicial ||
                  "Não informado"}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Grau de fundamentação
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800">
                {grauFundamentacaoInicial ||
                  "Não informado"}
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Grau de precisão
              </label>

              <div className="min-h-12 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800">
                {grauPrecisaoInicial ||
                  "Não informado"}
              </div>
            </div>
          </div>
        </section>

        {ehLocacao &&
        calculoValorLocativo ? (
          <section className="overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
            <div className="border-b border-emerald-100 bg-emerald-50 px-6 py-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
                Memória técnica
              </p>

              <h2 className="mt-2 text-xl font-bold text-emerald-950">
                Valor Locativo
              </h2>

              <p className="mt-2 max-w-4xl text-sm leading-6 text-emerald-900">
                Determinação do valor locativo mensal pelo Método Comparativo Direto de Dados de Mercado.
              </p>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Pesquisa de mercado utilizada
                </h3>

                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  {pesquisaLocacao ? (
                    <>
                      <p className="font-semibold text-slate-900">
                        {pesquisaLocacao.codigo}
                        {" — "}
                        {pesquisaLocacao.titulo}
                      </p>

                      <p className="mt-2 text-sm text-slate-600">
                        Tipologia pesquisada:{" "}
                        <strong>
                          {pesquisaLocacao.tipologia
                            ? formatarNomeEnum(
                                pesquisaLocacao.tipologia,
                              )
                            : "Não informada"}
                        </strong>
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        Região:{" "}
                        {[
                          pesquisaLocacao.bairroRegiao,
                          pesquisaLocacao.cidade,
                          pesquisaLocacao.estado,
                        ]
                          .filter(Boolean)
                          .join(" — ") ||
                          "Não informada"}
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        Elementos cadastrados:{" "}
                        <strong>
                          {pesquisaLocacao._count.amostras}
                        </strong>
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-amber-800">
                      O cálculo registra uma pesquisa de locação, mas ela não foi localizada nesta avaliação.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Determinação do valor locativo mensal
                </h3>

                <div className="mt-3 grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Área adotada
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {formatarDecimal(
                        calculoValorLocativo.areaAdotada,
                        "m²",
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Valor unitário locativo
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {calculoValorLocativo.valorUnitarioReferencia
                        ? `${formatarMoeda(
                            calculoValorLocativo.valorUnitarioReferencia,
                          )}/m²/mês`
                        : "Não informado"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                      Valor locativo mensal
                    </p>

                    <p className="mt-2 text-xl font-bold text-emerald-950">
                      {formatarMoeda(
                        calculoValorLocativo.valorAdotado ??
                          calculoValorLocativo.valorLocativoCalculado,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
                  <p className="text-sm text-blue-900">
                    <strong>Memória:</strong>{" "}
                    {formatarDecimal(
                      calculoValorLocativo.areaAdotada,
                      "m²",
                    )}{" "}
                    ×{" "}
                    {calculoValorLocativo.valorUnitarioReferencia
                      ? `${formatarMoeda(
                          calculoValorLocativo.valorUnitarioReferencia,
                        )}/m²/mês`
                      : "valor unitário não informado"}
                    {" = "}
                    <strong>
                      {formatarMoeda(
                        calculoValorLocativo.valorLocativoCalculado,
                      )}
                    </strong>
                  </p>
                </div>
              </div>

              {calculoValorLocativo.justificativaAreaAdotada ? (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                    Justificativa da área adotada
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                    {calculoValorLocativo.justificativaAreaAdotada}
                  </p>
                </div>
              ) : null}

              {calculoValorLocativo.observacoes ? (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                    Observações técnicas
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                    {calculoValorLocativo.observacoes}
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {ehEvolutivo &&
        calculoEvolutivo ? (
          <section className="overflow-hidden rounded-xl border border-blue-200 bg-white shadow-sm">
            <div className="border-b border-blue-100 bg-blue-50 px-6 py-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
                Memória técnica
              </p>

              <h2 className="mt-2 text-xl font-bold text-blue-950">
                Método Evolutivo
              </h2>

              <p className="mt-2 max-w-4xl text-sm leading-6 text-blue-900">
                Composição do valor do terreno, das benfeitorias e aplicação do fator de comercialização utilizada na avaliação vinculada.
              </p>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Pesquisa de mercado do terreno
                </h3>

                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  {pesquisaEvolutivo ? (
                    <>
                      <p className="font-semibold text-slate-900">
                        {pesquisaEvolutivo.codigo}
                        {" — "}
                        {pesquisaEvolutivo.titulo}
                      </p>

                      <p className="mt-2 text-sm text-slate-600">
                        Tipologia pesquisada:{" "}
                        <strong>
                          {pesquisaEvolutivo.tipologia
                            ? formatarNomeEnum(
                                pesquisaEvolutivo.tipologia,
                              )
                            : "Não informada"}
                        </strong>
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        Região:{" "}
                        {[
                          pesquisaEvolutivo.bairroRegiao,
                          pesquisaEvolutivo.cidade,
                          pesquisaEvolutivo.estado,
                        ]
                          .filter(Boolean)
                          .join(" — ") ||
                          "Não informada"}
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        Elementos cadastrados:{" "}
                        <strong>
                          {pesquisaEvolutivo._count.amostras}
                        </strong>
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-amber-800">
                      O cálculo registra uma pesquisa de mercado, mas ela não foi localizada nesta avaliação.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Formação do valor do terreno
                </h3>

                <div className="mt-3 grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Área do terreno
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {formatarDecimal(
                        calculoEvolutivo.areaTerrenoAdotada,
                        "m²",
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Valor unitário
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {calculoEvolutivo.valorUnitarioTerreno
                        ? `${formatarMoeda(
                            calculoEvolutivo.valorUnitarioTerreno,
                          )}/m²`
                        : "Não informado"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                      Valor do terreno
                    </p>

                    <p className="mt-2 text-xl font-bold text-blue-950">
                      {formatarMoeda(
                        calculoEvolutivo.valorTerreno,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
                  <p className="text-sm text-blue-900">
                    <strong>Memória:</strong>{" "}
                    {formatarDecimal(
                      calculoEvolutivo.areaTerrenoAdotada,
                      "m²",
                    )}{" "}
                    ×{" "}
                    {calculoEvolutivo.valorUnitarioTerreno
                      ? `${formatarMoeda(
                          calculoEvolutivo.valorUnitarioTerreno,
                        )}/m²`
                      : "valor unitário não informado"}
                    {" = "}
                    <strong>
                      {formatarMoeda(
                        calculoEvolutivo.valorTerreno,
                      )}
                    </strong>
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Formação do valor das benfeitorias
                </h3>

                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Área construída
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarDecimal(
                        calculoEvolutivo.areaConstruida,
                        "m²",
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Custo unitário
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {calculoEvolutivo.custoUnitario
                        ? `${formatarMoeda(
                            calculoEvolutivo.custoUnitario,
                          )}/m²`
                        : "Não informado"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Fator de depreciação
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarFator(
                        calculoEvolutivo.fatorDepreciacao,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs text-emerald-700">
                      Valor das benfeitorias
                    </p>

                    <p className="mt-1 text-lg font-bold text-emerald-950">
                      {formatarMoeda(
                        calculoEvolutivo.valorBenfeitorias,
                      )}
                    </p>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Composição final do imóvel
                </h3>

                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Valor do terreno
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarMoeda(
                        calculoEvolutivo.valorTerreno,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Benfeitorias
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarMoeda(
                        calculoEvolutivo.valorBenfeitorias,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Fator de comercialização
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarFator(
                        calculoEvolutivo.fatorComercializacao,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs text-emerald-700">
                      Valor adotado
                    </p>

                    <p className="mt-1 text-lg font-bold text-emerald-950">
                      {formatarMoeda(
                        calculoEvolutivo.valorAdotado,
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {calculoEvolutivo.justificativaAreaAdotada ? (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                    Justificativa da área adotada
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
                    {calculoEvolutivo.justificativaAreaAdotada}
                  </p>
                </div>
              ) : null}

              {calculoEvolutivo.observacoes ? (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                    Observações do cálculo
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                    {calculoEvolutivo.observacoes}
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {ehQuantificacaoCusto &&
        calculoQuantificacaoCusto ? (
          <section className="overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
            <div className="border-b border-emerald-100 bg-emerald-50 px-6 py-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-700">
                Memória técnica
              </p>

              <h2 className="mt-2 text-xl font-bold text-emerald-950">
                Método da Quantificação do Custo
              </h2>

              <p className="mt-2 max-w-4xl text-sm leading-6 text-emerald-900">
                Memória do custo de reprodução, depreciação e valor das benfeitorias utilizada na avaliação vinculada.
              </p>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Formação do custo de reprodução
                </h3>

                <div className="mt-3 grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Área construída
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {formatarDecimal(
                        calculoQuantificacaoCusto.areaConstruida,
                        "m²",
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Custo unitário
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {calculoQuantificacaoCusto.custoUnitario
                        ? `${formatarMoeda(
                            calculoQuantificacaoCusto.custoUnitario,
                          )}/m²`
                        : "Não informado"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
                      Custo de reprodução
                    </p>

                    <p className="mt-2 text-xl font-bold text-blue-950">
                      {formatarMoeda(
                        calculoQuantificacaoCusto.custoReproducao,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
                  <p className="text-sm text-blue-900">
                    <strong>Memória:</strong>{" "}
                    {formatarDecimal(
                      calculoQuantificacaoCusto.areaConstruida,
                      "m²",
                    )}{" "}
                    ×{" "}
                    {calculoQuantificacaoCusto.custoUnitario
                      ? `${formatarMoeda(
                          calculoQuantificacaoCusto.custoUnitario,
                        )}/m²`
                      : "custo unitário não informado"}
                    {" = "}
                    <strong>
                      {formatarMoeda(
                        calculoQuantificacaoCusto.custoReproducao,
                      )}
                    </strong>
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Depreciação e determinação do valor
                </h3>

                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Fator de depreciação
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarPercentualFator(
                        calculoQuantificacaoCusto.fatorDepreciacao,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                    <p className="text-xs text-blue-700">
                      Valor calculado das benfeitorias
                    </p>

                    <p className="mt-1 text-lg font-bold text-blue-950">
                      {formatarMoeda(
                        calculoQuantificacaoCusto.valorCalculado,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs text-emerald-700">
                      Valor adotado
                    </p>

                    <p className="mt-1 text-lg font-bold text-emerald-950">
                      {formatarMoeda(
                        calculoQuantificacaoCusto.valorAdotado,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
                  <p className="text-sm text-emerald-900">
                    <strong>Memória:</strong>{" "}
                    {formatarMoeda(
                      calculoQuantificacaoCusto.custoReproducao,
                    )}{" "}
                    ×{" "}
                    {formatarPercentualFator(
                      calculoQuantificacaoCusto.fatorDepreciacao,
                    )}
                    {" = "}
                    <strong>
                      {formatarMoeda(
                        calculoQuantificacaoCusto.valorCalculado,
                      )}
                    </strong>
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Fonte do custo
                </h3>

                <p className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                  {calculoQuantificacaoCusto.fonteCusto ||
                    "Não informada."}
                </p>
              </div>

              {calculoQuantificacaoCusto.observacoes ? (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                    Observações do cálculo
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                    {calculoQuantificacaoCusto.observacoes}
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        {ehInvolutivo &&
        calculoInvolutivo ? (
          <section className="overflow-hidden rounded-xl border border-violet-200 bg-white shadow-sm">
            <div className="border-b border-violet-100 bg-violet-50 px-6 py-5">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-700">
                Memória técnica
              </p>

              <h2 className="mt-2 text-xl font-bold text-violet-950">
                Método Involutivo
              </h2>

              <p className="mt-2 max-w-4xl text-sm leading-6 text-violet-900">
                Premissas de comercialização e memória do cálculo residual utilizadas na avaliação vinculada.
              </p>
            </div>

            <div className="space-y-6 p-6">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Pesquisa de mercado utilizada
                </h3>

                <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
                  {pesquisaInvolutivo ? (
                    <>
                      <p className="font-semibold text-slate-900">
                        {pesquisaInvolutivo.codigo}
                        {" — "}
                        {pesquisaInvolutivo.titulo}
                      </p>

                      <p className="mt-2 text-sm text-slate-600">
                        Produto pesquisado:{" "}
                        <strong>
                          {pesquisaInvolutivo.tipologia
                            ? formatarNomeEnum(
                                pesquisaInvolutivo.tipologia,
                              )
                            : "Não informado"}
                        </strong>
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        Região:{" "}
                        {[
                          pesquisaInvolutivo.bairroRegiao,
                          pesquisaInvolutivo.cidade,
                          pesquisaInvolutivo.estado,
                        ]
                          .filter(Boolean)
                          .join(" — ") ||
                          "Não informada"}
                      </p>

                      <p className="mt-1 text-sm text-slate-600">
                        Elementos cadastrados:{" "}
                        <strong>
                          {pesquisaInvolutivo._count.amostras}
                        </strong>
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-amber-800">
                      O cálculo registra uma pesquisa de mercado, mas ela não foi localizada nesta avaliação.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Formação da Receita Geral de Vendas
                </h3>

                <div className="mt-3 grid gap-4 md:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Área comercializável
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {formatarDecimal(
                        calculoInvolutivo.areaComercializavel,
                        "m²",
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Valor unitário de referência
                    </p>

                    <p className="mt-2 text-lg font-bold text-slate-900">
                      {calculoInvolutivo.valorUnitarioReferencia
                        ? `${formatarMoeda(
                            calculoInvolutivo.valorUnitarioReferencia,
                          )}/m²`
                        : "Não informado"}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                      VGV
                    </p>

                    <p className="mt-2 text-xl font-bold text-emerald-900">
                      {formatarMoeda(
                        calculoInvolutivo.receitaGeralVendas,
                      )}
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3">
                  <p className="text-sm text-blue-900">
                    <strong>Memória:</strong>{" "}
                    {formatarDecimal(
                      calculoInvolutivo.areaComercializavel,
                      "m²",
                    )}{" "}
                    ×{" "}
                    {calculoInvolutivo.valorUnitarioReferencia
                      ? `${formatarMoeda(
                          calculoInvolutivo.valorUnitarioReferencia,
                        )}/m²`
                      : "valor unitário não informado"}
                    {" = "}
                    <strong>
                      {formatarMoeda(
                        calculoInvolutivo.receitaGeralVendas,
                      )}
                    </strong>
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                  Custos e resultado residual
                </h3>

                <div className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Custos de urbanização
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarMoeda(
                        calculoInvolutivo.custosUrbanizacao,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Custos de construção
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarMoeda(
                        calculoInvolutivo.custosConstrucao,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Despesas adicionais
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarMoeda(
                        calculoInvolutivo.despesasAdicionais,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-500">
                      Lucro do empreendedor
                    </p>

                    <p className="mt-1 font-bold text-slate-900">
                      {formatarPercentualFator(
                        calculoInvolutivo.lucroEmpreendedor,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                    <p className="text-xs text-blue-700">
                      Valor residual calculado
                    </p>

                    <p className="mt-1 text-lg font-bold text-blue-950">
                      {formatarMoeda(
                        calculoInvolutivo.valorCalculado,
                      )}
                    </p>
                  </div>

                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                    <p className="text-xs text-emerald-700">
                      Valor adotado
                    </p>

                    <p className="mt-1 text-lg font-bold text-emerald-950">
                      {formatarMoeda(
                        calculoInvolutivo.valorAdotado,
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {calculoInvolutivo.observacoes ? (
                <div>
                  <h3 className="text-sm font-bold uppercase tracking-wide text-slate-500">
                    Observações do cálculo
                  </h3>

                  <p className="mt-3 whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                    {calculoInvolutivo.observacoes}
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        ) : null}

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Descrição e conclusão
          </h2>

          <div className="space-y-5">
            <div>
              <label
                htmlFor="descricaoImovel"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Descrição do imóvel
              </label>

              <textarea
                id="descricaoImovel"
                name="descricaoImovel"
                rows={8}
                defaultValue={
                  descricaoAutomatica
                }
                placeholder="Descreva as características do imóvel..."
                className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="conclusao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Conclusão do laudo
              </label>

              <textarea
                id="conclusao"
                name="conclusao"
                rows={8}
                defaultValue={
                  conclusaoAutomatica
                }
                placeholder="Digite a conclusão da avaliação..."
                className="w-full resize-y rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="observacoes"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Observações adicionais
              </label>

              <textarea
                id="observacoes"
                name="observacoes"
                rows={4}
                placeholder="Digite informações adicionais..."
                className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href={
              avaliacaoSelecionada
                ? `/avaliacoes/${avaliacaoSelecionada.id}`
                : "/laudos"
            }
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Cancelar
          </Link>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Salvar Laudo
          </button>
        </div>
      </form>
    </AppLayout>
  );
}