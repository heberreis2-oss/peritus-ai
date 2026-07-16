import AppLayout from "@/components/AppLayout";
import ClientesList from "@/components/ClientesList";

export default function ClientesPage() {
  return (
    <AppLayout
      title="Clientes"
      subtitle="Gerencie todos os clientes cadastrados"
      activeItem="Clientes"
    >
      <ClientesList />
    </AppLayout>
  );
}
