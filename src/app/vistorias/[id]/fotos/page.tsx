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

export default async function FotosVistoriaPage({
  params,
}: Props) {
  await exigirSessaoPagina();

  const { id } = await params;

  const vistoria = await prisma.vistoria.findUnique({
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
          ambiente: true,
          ordem: true,
          tipoMime: true,
          tamanho: true,
          origemImagem: true,
          criadoEm: true,
        },
      },
    },
  });

  if (!vistoria) {
    notFound();
  }

  const fotos = vistoria.fotos.map((foto) => ({
    id: foto.id,
    nomeArquivo: foto.nomeArquivo,
    arquivo: foto.arquivo,
    legenda: foto.legenda,
    ambiente: foto.ambiente,
    ordem: foto.ordem,
    tipoMime: foto.tipoMime,
    tamanho: foto.tamanho,
    origemImagem: foto.origemImagem,
    criadoEm: foto.criadoEm.toISOString(),
  }));

  return (
    <AppLayout
      title="Registro Fotográfico"
      subtitle={`${vistoria.titulo} • Código: ${vistoria.codigo}`}
      activeItem="Vistorias"
    >
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href={`/vistorias/${vistoria.id}`}
            className="text-sm font-medium text-blue-600 hover:underline"
          >
            ← Voltar para a vistoria
          </Link>
        </div>

        <GerenciadorFotos
          vistoriaId={vistoria.id}
          fotos={fotos}
        />
      </div>
    </AppLayout>
  );
}
