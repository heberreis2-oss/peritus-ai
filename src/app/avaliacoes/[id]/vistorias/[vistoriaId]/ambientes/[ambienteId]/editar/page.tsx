import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import EditarAmbienteForm from "@/components/vistorias/EditarAmbienteForm";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{
    id: string;
    vistoriaId: string;
    ambienteId: string;
  }>;
};

export default async function EditarAmbientePage({
  params,
}: Props) {
  await exigirSessaoPagina();

  const { id, vistoriaId, ambienteId } = await params;

  const ambiente =
    await prisma.ambienteVistoria.findFirst({
      where: {
        id: ambienteId,
        vistoriaId,
        vistoria: {
          avaliacaoId: id,
        },
      },
      select: {
        id: true,
        nome: true,
        tipo: true,
        descricao: true,
        caracteristicas: true,
        observacoes: true,
      },
    });

  if (!ambiente) {
    notFound();
  }

  return (
    <AppLayout
      title="Editar Ambiente"
      subtitle={ambiente.nome}
      activeItem="Vistorias"
    >
      <EditarAmbienteForm
        avaliacaoId={id}
        vistoriaId={vistoriaId}
        ambiente={ambiente}
      />
    </AppLayout>
  );
}