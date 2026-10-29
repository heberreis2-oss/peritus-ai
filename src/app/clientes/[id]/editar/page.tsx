import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import EditarClienteForm from "@/components/EditarClienteForm";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

type EditarClientePageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditarClientePage({
  params,
}: EditarClientePageProps) {
  await exigirSessaoPagina();

  const { id } = await params;

  const cliente = await prisma.cliente.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      codigo: true,
      nome: true,
      cpfCnpj: true,
      rg: true,
      telefone: true,
      celular: true,
      email: true,
      cep: true,
      logradouro: true,
      numero: true,
      complemento: true,
      bairro: true,
      cidade: true,
      estado: true,
      observacoes: true,
    },
  });

  if (!cliente) {
    notFound();
  }

  const clienteParaEdicao = {
    id: cliente.id,
    nome: cliente.nome,
    cpfCnpj: cliente.cpfCnpj ?? "",
    rg: cliente.rg ?? "",
    telefone: cliente.telefone ?? "",
    whatsapp: cliente.celular ?? "",
    email: cliente.email ?? "",
    cep: cliente.cep ?? "",
    rua: cliente.logradouro ?? "",
    numero: cliente.numero ?? "",
    complemento: cliente.complemento ?? "",
    bairro: cliente.bairro ?? "",
    cidade: cliente.cidade ?? "",
    estado: cliente.estado ?? "",
    observacoes: cliente.observacoes ?? "",
  };

  return (
    <AppLayout
      title="Editar Cliente"
      subtitle={`Altere os dados do cliente ${cliente.codigo}`}
      activeItem="Clientes"
    >
      <EditarClienteForm cliente={clienteParaEdicao} />
    </AppLayout>
  );
}