import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import NovaAvaliacaoForm from "@/components/NovaAvaliacaoForm";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

function formatarDataInput(
  data: Date | null,
) {
  if (!data) {
    return "";
  }

  const ano =
    data.getFullYear();

  const mes = String(
    data.getMonth() + 1,
  ).padStart(2, "0");

  const dia = String(
    data.getDate(),
  ).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function formatarDecimalInput(
  valor: unknown,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "";
  }

  const numero =
    Number(valor);

  if (
    Number.isNaN(numero)
  ) {
    return "";
  }

  return numero.toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );
}

function formatarFatorInput(
  valor: unknown,
) {
  if (
    valor === null ||
    valor === undefined
  ) {
    return "";
  }

  const numero =
    Number(valor);

  if (
    Number.isNaN(numero)
  ) {
    return "";
  }

  return numero.toLocaleString(
    "pt-BR",
    {
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    },
  );
}

function calcularMediaValores(
  valores: number[],
) {
  if (
    valores.length === 0
  ) {
    return null;
  }

  const soma =
    valores.reduce(
      (
        total,
        valor,
      ) =>
        total + valor,
      0,
    );

  return (
    soma /
    valores.length
  );
}

export default async function EditarAvaliacaoPage({
  params,
}: Props) {
  await exigirSessaoPagina();

  const {
    id,
  } = await params;

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id,
      },

      include: {
        calculoEvolutivo:
          true,

        calculoInvolutivo:
          true,

        calculoQuantificacaoCusto:
          true,

        calculoValorLocativo:
          true,
      },
    });

  if (!avaliacao) {
    notFound();
  }

  const [
    clientes,
    imoveis,
    pesquisasMercado,
    profissionais,
  ] =
    await Promise.all([
      prisma.cliente.findMany({
        where: {
          OR: [
            {
              status:
                "ATIVO",
            },

            ...(avaliacao.clienteId
              ? [
                  {
                    id:
                      avaliacao.clienteId,
                  },
                ]
              : []),
          ],
        },

        orderBy: {
          nome:
            "asc",
        },

        select: {
          id: true,
          codigo: true,
          nome: true,
        },
      }),

      prisma.imovel.findMany({
        where: {
          OR: [
            {
              status:
                "ATIVO",
            },

            ...(avaliacao.imovelId
              ? [
                  {
                    id:
                      avaliacao.imovelId,
                  },
                ]
              : []),
          ],
        },

        orderBy: {
          titulo:
            "asc",
        },

        select: {
          id: true,
          codigo: true,
          titulo: true,
          tipo: true,

          logradouro:
            true,

          numero:
            true,

          bairro:
            true,

          cidade:
            true,

          clienteId:
            true,

          areaTerreno:
            true,

          areaConstruida:
            true,

          areaPrivativa:
            true,
        },
      }),

      prisma.pesquisaMercado.findMany({
        where: {
          avaliacaoId:
            avaliacao.id,

          status:
            "CONCLUIDA",
        },

        orderBy: [
          {
            principal:
              "desc",
          },

          {
            atualizadoEm:
              "desc",
          },
        ],

        select: {
          id: true,
          codigo: true,
          titulo: true,
          finalidade:
            true,
          tipologia:
            true,

          amostras: {
            select: {
              valorHomogeneizado:
                true,
            },
          },
        },
      }),

      prisma.profissional.findMany({
        orderBy: {
          nome: "asc",
        },

        select: {
          id: true,
          nome: true,
          titulo: true,
          creci: true,
          cnai: true,
        },
      }),
    ]);

  /*
   * =========================================================
   * IMÓVEIS SERIALIZADOS
   * =========================================================
   *
   * Os Decimal do Prisma não devem ser enviados
   * diretamente para componentes Client.
   */

  const imoveisSerializados =
    imoveis.map(
      (imovel) => ({
        ...imovel,

        areaTerreno:
          imovel.areaTerreno !==
          null
            ? imovel.areaTerreno.toString()
            : null,

        areaConstruida:
          imovel.areaConstruida !==
          null
            ? imovel.areaConstruida.toString()
            : null,

        areaPrivativa:
          imovel.areaPrivativa !==
          null
            ? imovel.areaPrivativa.toString()
            : null,
      }),
    );

  /*
   * =========================================================
   * DADOS GERAIS DA AVALIAÇÃO
   * =========================================================
   */

  const initialData = {
    id:
      avaliacao.id,

    clienteId:
      avaliacao.clienteId ??
      "",

    imovelId:
      avaliacao.imovelId ??
      "",

    titulo:
      avaliacao.titulo,

    finalidade:
      avaliacao.finalidade,

    dataVistoria:
      formatarDataInput(
        avaliacao.dataVistoria,
      ),

    dataReferencia:
      formatarDataInput(
        avaliacao.dataReferencia,
      ),

    valorAvaliado:
      formatarDecimalInput(
        avaliacao.valorAvaliado,
      ),

    valorMetroQuadrado:
      formatarDecimalInput(
        avaliacao.valorMetroQuadrado,
      ),

    metodoAvaliacao:
      avaliacao.metodoAvaliacao ??
      "",

    grauFundamentacao:
      avaliacao.grauFundamentacao ??
      "",

    grauPrecisao:
      avaliacao.grauPrecisao ??
      "",

    responsavelTecnico:
      avaliacao.responsavelTecnico ??
      "",

    registroProfissional:
      avaliacao.registroProfissional ??
      "",

    observacoes:
      avaliacao.observacoes ??
      "",

    status:
      avaliacao.status,
  };

  /*
   * =========================================================
   * PESQUISAS DE MERCADO DISPONÍVEIS
   * =========================================================
   *
   * A mesma estrutura pode ser utilizada pelo
   * Método Evolutivo e pelo Método Involutivo.
   *
   * O valor unitário de referência corresponde
   * à média dos valores homogeneizados válidos.
   */

  const pesquisasDisponiveis =
    pesquisasMercado.map(
      (pesquisa) => {
        const valoresValidos =
          pesquisa.amostras
            .map(
              (amostra) =>
                amostra.valorHomogeneizado !==
                null
                  ? Number(
                      amostra.valorHomogeneizado.toString(),
                    )
                  : null,
            )
            .filter(
              (
                valor,
              ): valor is number =>
                valor !==
                  null &&
                Number.isFinite(
                  valor,
                ) &&
                valor > 0,
            );

        const media =
          calcularMediaValores(
            valoresValidos,
          );

        return {
          id:
            pesquisa.id,

          codigo:
            pesquisa.codigo,

          titulo:
            pesquisa.titulo,

          finalidade:
            pesquisa.finalidade
              ? String(
                  pesquisa.finalidade,
                )
              : null,

          tipologia:
            pesquisa.tipologia
              ? String(
                  pesquisa.tipologia,
                )
              : null,

          quantidadeElementos:
            valoresValidos.length,

          valorUnitarioReferencia:
            media,
        };
      },
    );

  const pesquisasLocacao =
    pesquisasDisponiveis
      .filter(
        (pesquisa) =>
          pesquisa.finalidade ===
          "LOCACAO",
      )
      .map(
        ({
          finalidade:
            _finalidade,
          ...pesquisa
        }) =>
          pesquisa,
      );

  /*
   * =========================================================
   * MÉTODO EVOLUTIVO
   * =========================================================
   */

  const calculoEvolutivoInicial =
    avaliacao.calculoEvolutivo
      ? {
          pesquisaMercadoId:
            avaliacao.calculoEvolutivo
              .pesquisaMercadoId ??
            "",

          valorUnitarioTerreno:
            formatarDecimalInput(
              avaliacao.calculoEvolutivo
                .valorUnitarioTerreno,
            ),

          areaTerrenoAdotada:
            formatarDecimalInput(
              avaliacao.calculoEvolutivo
                .areaTerrenoAdotada,
            ),

          valorTerreno:
            formatarDecimalInput(
              avaliacao.calculoEvolutivo
                .valorTerreno,
            ),

          areaConstruida:
            formatarDecimalInput(
              avaliacao.calculoEvolutivo
                .areaConstruida,
            ),

          custoUnitario:
            formatarDecimalInput(
              avaliacao.calculoEvolutivo
                .custoUnitario,
            ),

          fatorDepreciacao:
            formatarFatorInput(
              avaliacao.calculoEvolutivo
                .fatorDepreciacao,
            ),

          fatorComercializacao:
            formatarFatorInput(
              avaliacao.calculoEvolutivo
                .fatorComercializacao,
            ),

          valorAdotado:
            formatarDecimalInput(
              avaliacao.calculoEvolutivo
                .valorAdotado,
            ),

          observacoes:
            avaliacao.calculoEvolutivo
              .observacoes ??
            "",

          justificativaAreaAdotada:
            avaliacao.calculoEvolutivo
              .justificativaAreaAdotada ??
            "",
        }
      : undefined;

  /*
   * =========================================================
   * MÉTODO INVOLUTIVO
   * =========================================================
   */

  const calculoInvolutivoInicial =
    avaliacao.calculoInvolutivo
      ? {
          pesquisaMercadoId:
            avaliacao.calculoInvolutivo
              .pesquisaMercadoId ??
            "",

          areaComercializavel:
            formatarDecimalInput(
              avaliacao.calculoInvolutivo
                .areaComercializavel,
            ),

          valorUnitarioReferencia:
            formatarDecimalInput(
              avaliacao.calculoInvolutivo
                .valorUnitarioReferencia,
            ),

          receitaGeralVendas:
            formatarDecimalInput(
              avaliacao.calculoInvolutivo
                .receitaGeralVendas,
            ),

          custosUrbanizacao:
            formatarDecimalInput(
              avaliacao.calculoInvolutivo
                .custosUrbanizacao,
            ),

          custosConstrucao:
            formatarDecimalInput(
              avaliacao.calculoInvolutivo
                .custosConstrucao,
            ),

          despesasAdicionais:
            formatarDecimalInput(
              avaliacao.calculoInvolutivo
                .despesasAdicionais,
            ),

          lucroEmpreendedor:
            formatarFatorInput(
              avaliacao.calculoInvolutivo
                .lucroEmpreendedor,
            ),

          valorAdotado:
            formatarDecimalInput(
              avaliacao.calculoInvolutivo
                .valorAdotado,
            ),

          observacoes:
            avaliacao.calculoInvolutivo
              .observacoes ??
            "",
        }
      : undefined;

  /*
   * =========================================================
   * VALOR LOCATIVO
   * =========================================================
   */

  const calculoValorLocativoInicial =
    avaliacao.calculoValorLocativo
      ? {
          pesquisaMercadoId:
            avaliacao.calculoValorLocativo
              .pesquisaMercadoId ??
            "",

          areaAdotada:
            formatarDecimalInput(
              avaliacao.calculoValorLocativo
                .areaAdotada,
            ),

          valorUnitarioReferencia:
            formatarDecimalInput(
              avaliacao.calculoValorLocativo
                .valorUnitarioReferencia,
            ),

          valorLocativoCalculado:
            formatarDecimalInput(
              avaliacao.calculoValorLocativo
                .valorLocativoCalculado,
            ),

          valorAdotado:
            formatarDecimalInput(
              avaliacao.calculoValorLocativo
                .valorAdotado,
            ),

          justificativaAreaAdotada:
            avaliacao.calculoValorLocativo
              .justificativaAreaAdotada ??
            "",

          observacoes:
            avaliacao.calculoValorLocativo
              .observacoes ??
            "",
        }
      : undefined;

  /*
   * =========================================================
   * MÉTODO DA QUANTIFICAÇÃO DO CUSTO
   * =========================================================
   */

  const calculoQuantificacaoCustoInicial =
    avaliacao.calculoQuantificacaoCusto
      ? {
          areaConstruida:
            formatarDecimalInput(
              avaliacao.calculoQuantificacaoCusto
                .areaConstruida,
            ),

          custoUnitario:
            formatarDecimalInput(
              avaliacao.calculoQuantificacaoCusto
                .custoUnitario,
            ),

          fatorDepreciacao:
            formatarFatorInput(
              avaliacao.calculoQuantificacaoCusto
                .fatorDepreciacao,
            ),

          valorAdotado:
            formatarDecimalInput(
              avaliacao.calculoQuantificacaoCusto
                .valorAdotado,
            ),

          fonteCusto:
            avaliacao.calculoQuantificacaoCusto
              .fonteCusto ??
            "",

          justificativaAreaAdotada:
            avaliacao.calculoQuantificacaoCusto
              .justificativaAreaAdotada ??
            "",

          observacoes:
            avaliacao.calculoQuantificacaoCusto
              .observacoes ??
            "",
        }
      : undefined;

  /*
   * =========================================================
   * PÁGINA
   * =========================================================
   */

  return (
    <AppLayout
      title="Editar Avaliação"
      subtitle={`${avaliacao.codigo} — ${avaliacao.titulo}`}
      activeItem="Avaliações"
    >
      <Link
        href={`/avaliacoes/${avaliacao.id}`}
        className="text-sm font-medium text-blue-600 hover:underline"
      >
        ← Voltar para a avaliação
      </Link>

      <NovaAvaliacaoForm
        clientes={
          clientes
        }

        imoveis={
          imoveisSerializados
        }

        profissionais={
          profissionais
        }

        modo="editar"

        initialData={
          initialData
        }

        pesquisasEvolutivo={
          pesquisasDisponiveis
        }

        pesquisasInvolutivo={
          pesquisasDisponiveis
        }

        pesquisasLocacao={
          pesquisasLocacao
        }

        calculoEvolutivoInicial={
          calculoEvolutivoInicial
        }

        calculoInvolutivoInicial={
          calculoInvolutivoInicial
        }

        calculoValorLocativoInicial={
          calculoValorLocativoInicial
        }

        calculoQuantificacaoCustoInicial={
          calculoQuantificacaoCustoInicial
        }
      />
    </AppLayout>
  );
}