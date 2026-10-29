import { exigirSessaoPagina } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";

import AppLayout from "@/components/AppLayout";
import { prisma } from "@/lib/prisma";

import GerenciadorFotos from "./GerenciadorFotos";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export default async function FotosImovelPage({
  params,
}: Props) {
  await exigirSessaoPagina();

  const { id } = await params;

  const imovel = await prisma.imovel.findUnique({
    where: {
      id,
    },
    select: {
      id: true,
      codigo: true,
      titulo: true,
      fotos: {
        orderBy: [
          {
            ordem: "asc",
          },
          {
            criadoEm: "asc",
          },
        ],
        select: {
          id: true,
          nomeArquivo: true,
          arquivo: true,
          legenda: true,
          ordem: true,
          tipoMime: true,
          tamanho: true,
          criadoEm: true,
        },
      },
    },
  });

  if (!imovel) {
    notFound();
  }

  const fotos = imovel.fotos.map((foto) => ({
    id: foto.id,
    nomeArquivo: foto.nomeArquivo,
    arquivo: foto.arquivo,
    legenda: foto.legenda,
    ordem: foto.ordem,
    tipoMime: foto.tipoMime,
    tamanho: foto.tamanho,
    criadoEm: foto.criadoEm.toISOString(),
  }));

  const apiBaseUrl =
    `/api/imoveis/${imovel.id}/fotos`;

  return (
    <AppLayout
      title="Registro Fotográfico"
      subtitle={`${imovel.titulo} • Código: ${imovel.codigo}`}
      activeItem="Imóveis"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href={`/imoveis/${imovel.id}`}
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            ← Voltar para o imóvel
          </Link>
        </div>

        <GerenciadorFotos
          fotos={fotos}
          apiBaseUrl={apiBaseUrl}
          tituloGaleria="Fotos do imóvel"
          descricaoGaleria="Use os botões Subir e Descer para definir a ordem das fotos. Essa mesma sequência poderá ser usada nos laudos."
          descricaoEstadoVazio="Selecione as imagens acima para iniciar o registro fotográfico deste imóvel."
        />
      </div>
    </AppLayout>
  );
}