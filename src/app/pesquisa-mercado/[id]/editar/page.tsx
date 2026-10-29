import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import NovaPesquisaMercadoForm, {
  type PesquisaMercadoInitialData,
} from "@/components/NovaPesquisaMercadoForm";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

type EditarPesquisaMercadoPageProps = {
  params: Promise<{
    id: string;
  }>;
};

function formatarDataFormulario(
  data: Date | null,
) {
  if (!data) {
    return "";
  }

  return data
    .toISOString()
    .slice(0, 10);
}

function formatarDecimalFormulario(
  valor:
    | {
        toString(): string;
      }
    | null,
) {
  if (!valor) {
    return "";
  }

  return valor
    .toString()
    .replace(".", ",");
}

export default async function EditarPesquisaMercadoPage({
  params,
}: EditarPesquisaMercadoPageProps) {
  await exigirSessaoPagina();

  const { id } = await params;

  const [pesquisa, avaliacoes] =
    await Promise.all([
      prisma.pesquisaMercado.findUnique({
        where: {
          id,
        },
        select: {
          id: true,
          codigo: true,
          avaliacaoId: true,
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
        },
      }),
      prisma.avaliacao.findMany({
        where: {
          excluidoEm: null,
        },
        select: {
          id: true,
          codigo: true,
          titulo: true,
        },
        orderBy: {
          codigo: "asc",
        },
      }),
    ]);

  if (!pesquisa) {
    notFound();
  }

  const initialData: PesquisaMercadoInitialData = {
    id: pesquisa.id,
    avaliacaoId:
      pesquisa.avaliacaoId ?? "",
    titulo: pesquisa.titulo,
    finalidade:
      pesquisa.finalidade ?? "",
    cidade: pesquisa.cidade ?? "",
    estado: pesquisa.estado ?? "",
    bairroRegiao:
      pesquisa.bairroRegiao ?? "",
    tipologia:
      pesquisa.tipologia ?? "",
    areaMinima:
      formatarDecimalFormulario(
        pesquisa.areaMinima,
      ),
    areaMaxima:
      formatarDecimalFormulario(
        pesquisa.areaMaxima,
      ),
    valorMinimo:
      formatarDecimalFormulario(
        pesquisa.valorMinimo,
      ),
    valorMaximo:
      formatarDecimalFormulario(
        pesquisa.valorMaximo,
      ),
    dataPesquisa:
      formatarDataFormulario(
        pesquisa.dataPesquisa,
      ),
    observacoes:
      pesquisa.observacoes ?? "",
    status: pesquisa.status,
  };

  return (
    <AppLayout
      title="Editar Pesquisa de Mercado"
      subtitle={`${pesquisa.codigo} — ${pesquisa.titulo}`}
      activeItem="Pesquisa de Mercado"
    >
      <NovaPesquisaMercadoForm
        avaliacoes={avaliacoes}
        modo="editar"
        initialData={initialData}
      />
    </AppLayout>
  );
}
