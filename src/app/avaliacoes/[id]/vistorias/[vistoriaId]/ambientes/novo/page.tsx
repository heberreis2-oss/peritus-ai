import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import NovoAmbienteForm from "@/components/vistorias/NovoAmbienteForm";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

interface NovoAmbientePageProps {
  params: Promise<{
    id: string;
    vistoriaId: string;
  }>;
}

export default async function NovoAmbientePage({
  params,
}: NovoAmbientePageProps) {
  await exigirSessaoPagina();

  const { id: avaliacaoId, vistoriaId } =
    await params;

  const vistoria = await prisma.vistoria.findFirst({
    where: {
      id: vistoriaId,
      avaliacaoId,
    },
    select: {
      codigo: true,
      titulo: true,
    },
  });

  if (!vistoria) {
    notFound();
  }

  return (
    <AppLayout
      title="Novo Ambiente"
      subtitle={`${vistoria.codigo} — ${vistoria.titulo}`}
      activeItem="Vistorias"
    >
      <NovoAmbienteForm
        avaliacaoId={avaliacaoId}
        vistoriaId={vistoriaId}
      />
    </AppLayout>
  );
}