import AppLayout from "@/components/AppLayout";
import { FinalidadeAvaliacao } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";

type EditarLaudoPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const statusOptions = [
  { value: "RASCUNHO", label: "Rascunho" },
  { value: "EM_ELABORACAO", label: "Em elaboração" },
  { value: "REVISAO", label: "Em revisão" },
  { value: "CONCLUIDO", label: "Concluído" },
  { value: "CANCELADO", label: "Cancelado" },
];

function texto(formData: FormData, campo: string) {
  const valor = formData.get(campo);

  if (typeof valor !== "string") {
    return "";
  }

  return valor.trim();
}

function textoOpcional(formData: FormData, campo: string) {
  const valor = texto(formData, campo);
  return valor || null;
}

function dataOpcional(formData: FormData, campo: string) {
  const valor = texto(formData, campo);

  if (!valor) {
    return null;
  }

  const data = new Date(`${valor}T12:00:00.000Z`);

  if (Number.isNaN(data.getTime())) {
    return null;
  }

  return data;
}

function numeroOpcional(formData: FormData, campo: string) {
  const valor = texto(formData, campo);

  if (!valor) {
    return null;
  }

  const normalizado = valor
    .replace(/\./g, "")
    .replace(",", ".");

  const numero = Number(normalizado);

  return Number.isFinite(numero) ? numero : null;
}

function dataParaInput(data: Date | null) {
  if (!data) {
    return "";
  }

  return data.toISOString().slice(0, 10);
}

function decimalParaInput(valor: unknown) {
  if (valor === null || valor === undefined) {
    return "";
  }

  const numero = Number(valor);

  if (!Number.isFinite(numero)) {
    return "";
  }

  return numero.toFixed(2);
}

async function atualizarLaudo(id: string, formData: FormData) {
  "use server";

  const codigo = texto(formData, "codigo");
  const titulo = texto(formData, "titulo");
  const tipo = texto(formData, "tipo");
  const finalidade = texto(formData, "finalidade");
  const clienteId = texto(formData, "clienteId");
  const imovelId = texto(formData, "imovelId");
  const avaliacaoId = textoOpcional(formData, "avaliacaoId");
  const status = texto(formData, "status");

  if (
    !codigo ||
    !titulo ||
    !tipo ||
    !finalidade ||
    !clienteId ||
    !imovelId ||
    !status
  ) {
    throw new Error("Preencha todos os campos obrigatórios.");
  }

  await prisma.laudo.update({
    where: {
      id,
    },
    data: {
      codigo,
      titulo,
      tipo,
      finalidade: finalidade as FinalidadeAvaliacao,
      clienteId,
      imovelId,
      avaliacaoId,
      dataEmissao: dataOpcional(formData, "dataEmissao"),
      valorAvaliado: numeroOpcional(formData, "valorAvaliado"),
      metodoAvaliacao: textoOpcional(formData, "metodoAvaliacao"),
      grauFundamentacao: textoOpcional(formData, "grauFundamentacao"),
      responsavelTecnico: textoOpcional(formData, "responsavelTecnico"),
      registroProfissional: textoOpcional(
        formData,
        "registroProfissional",
      ),
      descricaoImovel: textoOpcional(formData, "descricaoImovel"),
      conclusao: textoOpcional(formData, "conclusao"),
      observacoes: textoOpcional(formData, "observacoes"),
      arquivoUrl: textoOpcional(formData, "arquivoUrl"),
      status: status as never,
    },
  });

  revalidatePath("/laudos");
  revalidatePath(`/laudos/${id}`);
  revalidatePath(`/laudos/${id}/editar`);

  redirect(`/laudos/${id}`);
}

export default async function EditarLaudoPage({
  params,
}: EditarLaudoPageProps) {
  const { id } = await params;

  const [laudo, clientes, imoveis, avaliacoes] = await Promise.all([
    prisma.laudo.findUnique({
      where: {
        id,
      },
    }),

    prisma.cliente.findMany({
      orderBy: {
        nome: "asc",
      },
      select: {
        id: true,
        codigo: true,
        nome: true,
        cpfCnpj: true,
      },
    }),

    prisma.imovel.findMany({
      orderBy: {
        titulo: "asc",
      },
      select: {
        id: true,
        codigo: true,
        titulo: true,
        logradouro: true,
        numero: true,
        bairro: true,
        cidade: true,
        estado: true,
      },
    }),

    prisma.avaliacao.findMany({
      orderBy: {
        criadoEm: "desc",
      },
      select: {
        id: true,
        codigo: true,
        titulo: true,
        status: true,
      },
    }),
  ]);

  if (!laudo) {
    notFound();
  }

  const finalidades =
    Object.values(FinalidadeAvaliacao) as FinalidadeAvaliacao[];

  const atualizarLaudoComId = atualizarLaudo.bind(null, laudo.id);

  return (
    <AppLayout
      title="Editar Laudo"
      subtitle={`Atualize as informações do laudo ${laudo.codigo}`}
      activeItem="Laudos"
    >
      <form action={atualizarLaudoComId} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-6">
            <h2 className="text-lg font-semibold text-slate-900">
              Identificação do laudo
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Os campos marcados com * são obrigatórios.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="codigo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Código *
              </label>
              <input
                id="codigo"
                name="codigo"
                type="text"
                required
                defaultValue={laudo.codigo}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="status"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Status *
              </label>
              <select
                id="status"
                name="status"
                required
                defaultValue={laudo.status}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                {statusOptions.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="titulo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Título *
              </label>
              <input
                id="titulo"
                name="titulo"
                type="text"
                required
                defaultValue={laudo.titulo}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="tipo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Tipo de laudo *
              </label>
              <input
                id="tipo"
                name="tipo"
                type="text"
                required
                defaultValue={laudo.tipo}
                placeholder="Ex.: Laudo de avaliação imobiliária"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="finalidade"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Finalidade *
              </label>
              <select
                id="finalidade"
                name="finalidade"
                required
                defaultValue={laudo.finalidade ?? ""}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                {finalidades.map((finalidade) => (
                  <option key={finalidade} value={finalidade}>
                    {finalidade
                      .toLowerCase()
                      .replaceAll("_", " ")
                      .replace(/\b\w/g, (letra) => letra.toUpperCase())}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="dataEmissao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Data de emissão
              </label>
              <input
                id="dataEmissao"
                name="dataEmissao"
                type="date"
                defaultValue={dataParaInput(laudo.dataEmissao)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="valorAvaliado"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Valor avaliado
              </label>
              <input
                id="valorAvaliado"
                name="valorAvaliado"
                type="number"
                min="0"
                step="0.01"
                defaultValue={decimalParaInput(laudo.valorAvaliado)}
                placeholder="0,00"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-6 text-lg font-semibold text-slate-900">
            Vínculos
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="clienteId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Cliente *
              </label>
              <select
                id="clienteId"
                name="clienteId"
                required
                defaultValue={laudo.clienteId ?? ""}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Selecione o cliente</option>
                {clientes.map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.codigo} - {cliente.nome}
                    {cliente.cpfCnpj ? ` - ${cliente.cpfCnpj}` : ""}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="imovelId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Imóvel *
              </label>
              <select
                id="imovelId"
                name="imovelId"
                required
                defaultValue={laudo.imovelId ?? ""}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Selecione o imóvel</option>
                {imoveis.map((imovel) => {
                  const localizacao = [
                    imovel.logradouro,
                    imovel.numero,
                    imovel.bairro,
                    imovel.cidade,
                    imovel.estado,
                  ]
                    .filter(Boolean)
                    .join(" - ");

                  return (
                    <option key={imovel.id} value={imovel.id}>
                      {imovel.codigo} - {imovel.titulo}
                      {localizacao ? ` - ${localizacao}` : ""}
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="avaliacaoId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Avaliação vinculada
              </label>
              <select
                id="avaliacaoId"
                name="avaliacaoId"
                defaultValue={laudo.avaliacaoId ?? ""}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Nenhuma avaliação vinculada</option>
                {avaliacoes.map((avaliacao) => (
                  <option key={avaliacao.id} value={avaliacao.id}>
                    {avaliacao.codigo} - {avaliacao.titulo} -{" "}
                    {avaliacao.status
                      .toLowerCase()
                      .replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-6 text-lg font-semibold text-slate-900">
            Informações técnicas
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="metodoAvaliacao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Método de avaliação
              </label>
              <input
                id="metodoAvaliacao"
                name="metodoAvaliacao"
                type="text"
                defaultValue={laudo.metodoAvaliacao ?? ""}
                placeholder="Ex.: Método comparativo direto de dados de mercado"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="grauFundamentacao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Grau de fundamentação
              </label>
              <input
                id="grauFundamentacao"
                name="grauFundamentacao"
                type="text"
                defaultValue={laudo.grauFundamentacao ?? ""}
                placeholder="Ex.: Grau II"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="responsavelTecnico"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Responsável técnico
              </label>
              <input
                id="responsavelTecnico"
                name="responsavelTecnico"
                type="text"
                defaultValue={laudo.responsavelTecnico ?? ""}
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="registroProfissional"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Registro profissional
              </label>
              <input
                id="registroProfissional"
                name="registroProfissional"
                type="text"
                defaultValue={laudo.registroProfissional ?? ""}
                placeholder="Ex.: CREA, CAU ou CNAI"
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="arquivoUrl"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                URL do arquivo
              </label>
              <input
                id="arquivoUrl"
                name="arquivoUrl"
                type="url"
                defaultValue={laudo.arquivoUrl ?? ""}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-6 text-lg font-semibold text-slate-900">
            Conteúdo do laudo
          </h2>

          <div className="space-y-5">
            <div>
              <label
                htmlFor="descricaoImovel"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Descrição do imóvel
              </label>
              <textarea
                id="descricaoImovel"
                name="descricaoImovel"
                rows={6}
                defaultValue={laudo.descricaoImovel ?? ""}
                className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="conclusao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Conclusão
              </label>
              <textarea
                id="conclusao"
                name="conclusao"
                rows={6}
                defaultValue={laudo.conclusao ?? ""}
                className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="observacoes"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Observações
              </label>
              <textarea
                id="observacoes"
                name="observacoes"
                rows={4}
                defaultValue={laudo.observacoes ?? ""}
                className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:justify-end">
          <Link
            href={`/laudos/${laudo.id}`}
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancelar
          </Link>

          <button
            type="submit"
            className="inline-flex items-center justify-center rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
          >
            Salvar alterações
          </button>
        </div>
      </form>
    </AppLayout>
  );
}