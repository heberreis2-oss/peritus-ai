import AppLayout from "@/components/AppLayout";
import NovaAvaliacaoForm from "@/components/NovaAvaliacaoForm";

export default function NovaAvaliacaoPage() {
  return (
    <AppLayout
      title="Nova Avaliação"
      subtitle="Cadastre uma nova avaliação imobiliária"
      activeItem="Nova Avaliação"
    >
      <NovaAvaliacaoForm />
    </AppLayout>
  );
}
