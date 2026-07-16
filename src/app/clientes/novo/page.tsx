import AppLayout from "@/components/AppLayout";
import NovoClienteForm from "@/components/NovoClienteForm";

export default function NovoClientePage() {
  return (
    <AppLayout
      title="Novo Cliente"
      subtitle="Cadastre um novo cliente no sistema"
      activeItem="Clientes"
    >
      <NovoClienteForm />
    </AppLayout>
  );
}
