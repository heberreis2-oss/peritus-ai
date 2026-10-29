import { exigirSessaoPagina } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { criarVistoria } from "../actions";
import {
  vistoriaInitialState,
  vistoriaInitialValues,
} from "../schema";
import FormVistoria from "../components/FormVistoria";

export default async function NovaVistoriaPage() {
  await exigirSessaoPagina();

  const [imoveis, avaliacoes] = await Promise.all([
    prisma.imovel.findMany({
      orderBy: [
        { titulo: "asc" },
      ],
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
      orderBy: [
        { criadoEm: "desc" },
      ],
      select: {
        id: true,
        codigo: true,
        titulo: true,
        imovelId: true,
      },
    }),
  ]);

  return (
    <main className="mx-auto max-w-7xl space-y-6 p-6">
      <div>
        <h1 className="text-3xl font-bold">
          Nova Vistoria
        </h1>
        <p className="mt-2 text-slate-600">
          Cadastre uma nova vistoria.
        </p>
      </div>

      <FormVistoria
        action={criarVistoria}
        initialState={{
          ...vistoriaInitialState,
          values: vistoriaInitialValues,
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
        cancelHref="/vistorias"
        submitLabel="Cadastrar vistoria"
      />
    </main>
  );
}
