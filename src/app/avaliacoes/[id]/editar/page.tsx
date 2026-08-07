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

  const ano = data.getFullYear();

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

  const numero = Number(valor);

  if (Number.isNaN(numero)) {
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

export default async function EditarAvaliacaoPage({
  params,
}: Props) {
  const { id } = await params;

  const avaliacao =
    await prisma.avaliacao.findUnique({
      where: {
        id,
      },
    });

  if (!avaliacao) {
    notFound();
  }

  const [clientes, imoveis] =
    await Promise.all([
      prisma.cliente.findMany({
        where: {
          OR: [
            {
              status: "ATIVO",
            },

            ...(avaliacao.clienteId
              ? [
                  {
                    id: avaliacao.clienteId,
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
              status: "ATIVO",
            },

            ...(avaliacao.imovelId
              ? [
                  {
                    id: avaliacao.imovelId,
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
          logradouro: true,
          numero: true,
          bairro: true,
          cidade: true,
          clienteId: true,
        },
      }),
    ]);

  const initialData = {
    id: avaliacao.id,

    clienteId:
      avaliacao.clienteId ?? "",

    imovelId:
      avaliacao.imovelId ?? "",

    titulo: avaliacao.titulo,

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
      avaliacao.metodoAvaliacao ?? "",

    grauFundamentacao:
      avaliacao.grauFundamentacao ?? "",

    grauPrecisao:
      avaliacao.grauPrecisao ?? "",

    responsavelTecnico:
      avaliacao.responsavelTecnico ?? "",

    registroProfissional:
      avaliacao.registroProfissional ?? "",

    observacoes:
      avaliacao.observacoes ?? "",

    status: avaliacao.status,
  };

  return (
    <AppLayout
      title="Editar Avaliação"
      subtitle={`${avaliacao.codigo} — ${avaliacao.titulo}`}
      activeItem="Avaliações"
    >
      <div className="mb-6">
        <Link
          href={`/avaliacoes/${avaliacao.id}`}
          className="text-sm font-medium text-blue-600 hover:underline"
        >
          ← Voltar para a avaliação
        </Link>
      </div>

      <NovaAvaliacaoForm
        clientes={clientes}
        imoveis={imoveis}
        modo="editar"
        initialData={initialData}
      />
    </AppLayout>
  );
}