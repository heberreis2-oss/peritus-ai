import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import NovoClienteForm from "@/components/NovoClienteForm";

type NovoClientePageProps = {
  searchParams: Promise<{
    returnTo?: string;
  }>;
};

function obterDestinoSeguro(
  returnTo?: string,
) {
  if (
    returnTo &&
    returnTo.startsWith("/") &&
    !returnTo.startsWith("//")
  ) {
    return returnTo;
  }

  return "";
}

export default async function NovoClientePage({
  searchParams,
}: NovoClientePageProps) {
  await exigirSessaoPagina();

  const parametros = await searchParams;

  const returnTo = obterDestinoSeguro(
    parametros.returnTo,
  );

  return (
    <AppLayout
      title="Novo Cliente"
      subtitle="Cadastre um novo cliente no sistema"
      activeItem="Clientes"
    >
      <NovoClienteForm
        returnTo={returnTo}
      />
    </AppLayout>
  );
}