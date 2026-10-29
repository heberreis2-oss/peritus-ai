import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import ClientesList, {
  type ClienteListItem,
} from "@/components/ClientesList";
import { prisma } from "@/lib/prisma";

import { excluirCliente } from "./actions";

export const dynamic = "force-dynamic";

export default async function ClientesPage() {
  await exigirSessaoPagina();

  const clientesDoBanco =
    await prisma.cliente.findMany({
      where: {
        status: "ATIVO",
      },
      orderBy: {
        criadoEm: "desc",
      },
      select: {
        id: true,
        nome: true,
        cpfCnpj: true,
        telefone: true,
        celular: true,
        cidade: true,
        tipoPessoa: true,
      },
    });

  const clientes: ClienteListItem[] =
    clientesDoBanco.map((cliente) => ({
      id: cliente.id,
      nome: cliente.nome,
      cpfCnpj: cliente.cpfCnpj ?? "",
      telefone:
        cliente.telefone ??
        cliente.celular ??
        "",
      cidade: cliente.cidade ?? "",
      tipo:
        cliente.tipoPessoa === "JURIDICA"
          ? "Pessoa Jurídica"
          : "Pessoa Física",
    }));

  return (
    <AppLayout
      title="Clientes"
      subtitle="Gerencie todos os clientes cadastrados"
      activeItem="Clientes"
    >
      <ClientesList
        clientes={clientes}
        excluirClienteAction={excluirCliente}
      />
    </AppLayout>
  );
}