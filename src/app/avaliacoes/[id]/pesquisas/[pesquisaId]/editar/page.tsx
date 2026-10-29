import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import EditarPesquisaForm from "@/components/pesquisas/EditarPesquisaForm";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

type EditarPesquisaPageProps = {
  params: Promise<{
    id: string;
    pesquisaId: string;
  }>;
};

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

function formatarDecimalInput(
  valor:
    | {
        toString(): string;
      }
    | null,
) {
  if (valor === null) {
    return "";
  }

  const numero = Number(
    valor.toString(),
  );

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

export default async function EditarPesquisaPage({
  params,
}: EditarPesquisaPageProps) {
  await exigirSessaoPagina();

  const {
    id: avaliacaoId,
    pesquisaId,
  } = await params;

  const pesquisa =
    await prisma.pesquisaMercado.findFirst({
      where: {
        id: pesquisaId,
        avaliacaoId,
      },

      select: {
        id: true,
        avaliacaoId: true,
        codigo: true,
        titulo: true,
        finalidade: true,
        cidade: true,
        estado: true,
        bairroRegiao: true,
        tipologia: true,
        areaMinima: true,
        areaMaxima: true,
        valorMinimo: true,
        valorMaximo: true,
        dataPesquisa: true,
        observacoes: true,
        status: true,

        avaliacao: {
          select: {
            codigo: true,
            titulo: true,
          },
        },
      },
    });

  if (
    !pesquisa ||
    !pesquisa.avaliacaoId ||
    !pesquisa.avaliacao
  ) {
    notFound();
  }

  const initialData = {
    id: pesquisa.id,
    avaliacaoId:
      pesquisa.avaliacaoId,
    titulo: pesquisa.titulo,
    finalidade:
      pesquisa.finalidade ?? "",
    cidade:
      pesquisa.cidade ?? "",
    estado:
      pesquisa.estado ?? "",
    bairroRegiao:
      pesquisa.bairroRegiao ?? "",
    tipologia:
      pesquisa.tipologia ?? "",
    areaMinima:
      formatarDecimalInput(
        pesquisa.areaMinima,
      ),
    areaMaxima:
      formatarDecimalInput(
        pesquisa.areaMaxima,
      ),
    valorMinimo:
      formatarDecimalInput(
        pesquisa.valorMinimo,
      ),
    valorMaximo:
      formatarDecimalInput(
        pesquisa.valorMaximo,
      ),
    dataPesquisa:
      formatarDataInput(
        pesquisa.dataPesquisa,
      ),
    observacoes:
      pesquisa.observacoes ?? "",
    status: pesquisa.status,
  };

  const pesquisaUrl =
    `/avaliacoes/${avaliacaoId}` +
    `/pesquisas/${pesquisaId}`;

  return (
    <AppLayout
      title="Editar Pesquisa de Mercado"
      subtitle={`${pesquisa.codigo} — ${pesquisa.titulo}`}
      activeItem="Avaliações"
    >
      <div className="mx-auto w-full max-w-5xl">
        <div className="mb-6">
          <Link
            href={pesquisaUrl}
            className="text-sm font-semibold text-blue-700 transition hover:text-blue-800"
          >
            ← Voltar para a pesquisa
          </Link>

          <div className="mt-4">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">
              Editar pesquisa
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {pesquisa.avaliacao.codigo}
              {" — "}
              {pesquisa.avaliacao.titulo}
            </p>
          </div>
        </div>

        <EditarPesquisaForm
          initialData={initialData}
        />
      </div>
    </AppLayout>
  );
}