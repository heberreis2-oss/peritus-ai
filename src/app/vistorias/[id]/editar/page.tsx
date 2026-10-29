import { exigirSessaoPagina } from "@/lib/auth";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";

import FormVistoria from "../../components/FormVistoria";
import { atualizarVistoria } from "../../actions";
import {
  formatarDataParaInput,
  vistoriaInitialState,
} from "../../schema";

type Props = {
  params: Promise<{
    id: string;
  }>;
};

export default async function EditarVistoriaPage({
  params,
}: Props) {
  await exigirSessaoPagina();

  const { id } = await params;

  const [vistoria, imoveis, avaliacoes] = await Promise.all([
    prisma.vistoria.findUnique({
      where: { id },
    }),
    prisma.imovel.findMany({
      orderBy: { titulo: "asc" },
      select: {
        id: true,
        codigo: true,
        titulo: true,
      },
    }),
    prisma.avaliacao.findMany({
      where: {
        excluidoEm: null,
      },
      orderBy: { criadoEm: "desc" },
      select: {
        id: true,
        codigo: true,
        titulo: true,
        imovelId: true,
      },
    }),
  ]);

  if (!vistoria) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">
          Editar Vistoria
        </h1>
        <p className="mt-2 text-slate-600">
          Atualize as informações da vistoria.
        </p>
      </div>

      <FormVistoria
        action={atualizarVistoria.bind(null, vistoria.id)}
        initialState={{
          ...vistoriaInitialState,
          values: {
            titulo: vistoria.titulo,
            imovelId: vistoria.imovelId,
            avaliacaoId: vistoria.avaliacaoId ?? "",
            dataAgendada: formatarDataParaInput(vistoria.dataAgendada),
            dataRealizada: formatarDataParaInput(vistoria.dataRealizada),
            responsavelTecnico: vistoria.responsavelTecnico ?? "",
            registroProfissional: vistoria.registroProfissional ?? "",
            acompanhante: vistoria.acompanhante ?? "",
            telefoneAcompanhante: vistoria.telefoneAcompanhante ?? "",
            condicoesAcesso: vistoria.condicoesAcesso ?? "",
            estadoConservacao: vistoria.estadoConservacao ?? "",
            infraestrutura: vistoria.infraestrutura ?? "",
            caracteristicasObservadas:
              vistoria.caracteristicasObservadas ?? "",
            anotacoesTecnicas: vistoria.anotacoesTecnicas ?? "",
            observacoes: vistoria.observacoes ?? "",
            status: vistoria.status,
          },
        }}
        imoveis={imoveis.map((i) => ({
          id: i.id,
          label: `${i.codigo} - ${i.titulo}`,
        }))}
        avaliacoes={avaliacoes.map((a) => ({
          id: a.id,
          imovelId: a.imovelId ?? "",
          label: `${a.codigo} - ${a.titulo}`,
        }))}
        cancelHref={`/vistorias/${vistoria.id}`}
        submitLabel="Salvar alterações"
      />
    </main>
  );
}
