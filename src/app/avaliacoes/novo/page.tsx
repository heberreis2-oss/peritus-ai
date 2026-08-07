import AppLayout from "@/components/AppLayout";
import NovaAvaliacaoForm from "@/components/NovaAvaliacaoForm";
import { prisma } from "@/lib/prisma";

export default async function NovaAvaliacaoPage() {
  const [clientes, imoveis] = await Promise.all([
    prisma.cliente.findMany({
      where: {
        status: "ATIVO",
      },
      select: {
        id: true,
        codigo: true,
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
        codigo: true,
        titulo: true,
        tipo: true,
        logradouro: true,
        numero: true,
        bairro: true,
        cidade: true,
        clienteId: true,
      },
      orderBy: {
        titulo: "asc",
      },
    }),
  ]);

  return (
    <AppLayout
      title="Nova Avaliação"
      subtitle="Cadastre uma nova avaliação imobiliária"
      activeItem="Nova Avaliação"
    >
      <NovaAvaliacaoForm
        clientes={clientes}
        imoveis={imoveis}
      />
    </AppLayout>
  );
}