import AmostraForm from "@/components/pesquisas/AmostraForm";

type NovaAmostraFormProps = {
  avaliacaoId: string;
  pesquisaId: string;
};

export default function NovaAmostraForm({
  avaliacaoId,
  pesquisaId,
}: NovaAmostraFormProps) {
  return (
    <AmostraForm
      avaliacaoId={avaliacaoId}
      pesquisaId={pesquisaId}
      modo="criar"
    />
  );
}