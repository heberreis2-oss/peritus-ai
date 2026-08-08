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
      (total, valor) =>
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
  const {
    id,
  } = await params;

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id,
      },

      include: {
        calculoInvolutivo:
          true,

        calculoQuantificacaoCusto:
          true,
      },
    });

  if (!avaliacao) {
    notFound();
  }

  const [
    clientes,
    imoveis,
    pesquisasInvolutivo,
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
          nome: "asc",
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
          titulo: "asc",
        },

        select: {
          id: true,
          codigo: true,
          titulo: true,
          tipo: true,
          logradouro:
            true,
          numero: true,
          bairro: true,
          cidade: true,
          clienteId:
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

        orderBy: {
          atualizadoEm:
            "desc",
        },

        select: {
          id: true,
          codigo: true,
          titulo: true,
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
    ]);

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

  const pesquisasDisponiveis =
    pesquisasInvolutivo.map(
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

          observacoes:
            avaliacao.calculoQuantificacaoCusto
              .observacoes ??
            "",
        }
      : undefined;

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
          imoveis
        }
        modo="editar"
        initialData={
          initialData
        }
        pesquisasInvolutivo={
          pesquisasDisponiveis
        }
        calculoInvolutivoInicial={
          calculoInvolutivoInicial
        }
        calculoQuantificacaoCustoInicial={
          calculoQuantificacaoCustoInicial
        }
      />
    </AppLayout>
  );
}