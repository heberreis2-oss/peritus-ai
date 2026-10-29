import { exigirSessaoPagina } from "@/lib/auth";
import AppLayout from "@/components/AppLayout";
import NovaAvaliacaoForm from "@/components/NovaAvaliacaoForm";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function NovaAvaliacaoPage() {
  await exigirSessaoPagina();

  const [
    clientes,
    imoveis,
    profissionais,
  ] = await Promise.all([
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

        areaTerreno: true,
        areaConstruida: true,
        areaPrivativa: true,
      },

      orderBy: {
        titulo: "asc",
      },
    }),

    prisma.profissional.findMany({
      orderBy: {
        nome: "asc",
      },

      select: {
        id: true,
        nome: true,
        titulo: true,
        creci: true,
        cnai: true,
      },
    }),
  ]);

  /*
   * Os campos Decimal do Prisma não devem
   * ser enviados diretamente para um
   * Client Component.
   */
  const imoveisSerializados =
    imoveis.map(
      (imovel) => ({
        ...imovel,

        areaTerreno:
          imovel.areaTerreno !== null
            ? imovel.areaTerreno.toString()
            : null,

        areaConstruida:
          imovel.areaConstruida !== null
            ? imovel.areaConstruida.toString()
            : null,

        areaPrivativa:
          imovel.areaPrivativa !== null
            ? imovel.areaPrivativa.toString()
            : null,
      }),
    );

  return (
    <AppLayout
      title="Nova Avaliação"
      subtitle="Cadastre os dados para iniciar uma nova avaliação"
      activeItem="Avaliações"
    >
      <NovaAvaliacaoForm
        clientes={clientes}
        imoveis={
          imoveisSerializados
        }
        profissionais={
          profissionais
        }
      />
    </AppLayout>
  );
}