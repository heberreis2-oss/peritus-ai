import AppLayout from "@/components/AppLayout";
import { FinalidadeAvaliacao } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function gerarCodigoLaudo() {
  const agora = new Date();
  const ano = agora.getFullYear();
  const timestamp = agora.getTime().toString().slice(-6);
  const aleatorio = Math.floor(Math.random() * 900 + 100);

  return `LAU-${ano}-${timestamp}${aleatorio}`;
}

function formatarNomeEnum(valor: string) {
  return valor
    .toLowerCase()
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letra) => letra.toUpperCase());
}

function converterValorMonetario(valor: FormDataEntryValue | null) {
  if (!valor || typeof valor !== "string") {
    return null;
  }

  const texto = valor.trim();

  if (!texto) {
    return null;
  }

  const somenteNumeros = texto.replace(/[^\d,.-]/g, "");
  let normalizado = somenteNumeros;

  if (somenteNumeros.includes(",")) {
    normalizado = somenteNumeros.replace(/\./g, "").replace(",", ".");
  }

  const numero = Number(normalizado);

  if (!Number.isFinite(numero) || numero < 0) {
    return null;
  }

  return numero.toFixed(2);
}

async function criarLaudo(formData: FormData) {
  "use server";

  const titulo = String(formData.get("titulo") ?? "").trim();
  const tipo = String(formData.get("tipo") ?? "").trim();
  const clienteId = String(formData.get("clienteId") ?? "").trim();
  const imovelId = String(formData.get("imovelId") ?? "").trim();
  const avaliacaoId = String(formData.get("avaliacaoId") ?? "").trim();
  const finalidadeInformada = String(
    formData.get("finalidade") ?? "",
  ).trim();
  const dataEmissaoInformada = String(
    formData.get("dataEmissao") ?? "",
  ).trim();
  const responsavelTecnico = String(
    formData.get("responsavelTecnico") ?? "",
  ).trim();
  const registroProfissional = String(
    formData.get("registroProfissional") ?? "",
  ).trim();
  const metodoAvaliacao = String(
    formData.get("metodoAvaliacao") ?? "",
  ).trim();
  const grauFundamentacao = String(
    formData.get("grauFundamentacao") ?? "",
  ).trim();
  const descricaoImovel = String(
    formData.get("descricaoImovel") ?? "",
  ).trim();
  const conclusao = String(formData.get("conclusao") ?? "").trim();
  const observacoes = String(
    formData.get("observacoes") ?? "",
  ).trim();

  if (!titulo) {
    throw new Error("Informe o título do laudo.");
  }

  if (!tipo) {
    throw new Error("Informe o tipo do laudo.");
  }

  const finalidadesValidas = Object.values(
    FinalidadeAvaliacao,
  ) as FinalidadeAvaliacao[];

  const finalidade =
    finalidadeInformada &&
    finalidadesValidas.includes(
      finalidadeInformada as FinalidadeAvaliacao,
    )
      ? (finalidadeInformada as FinalidadeAvaliacao)
      : null;

  const dataEmissao = dataEmissaoInformada
    ? new Date(`${dataEmissaoInformada}T12:00:00.000Z`)
    : null;

  if (dataEmissao && Number.isNaN(dataEmissao.getTime())) {
    throw new Error("A data de emissão informada é inválida.");
  }

  const valorAvaliado = converterValorMonetario(
    formData.get("valorAvaliado"),
  );

  let codigo = gerarCodigoLaudo();

  while (
    await prisma.laudo.findUnique({
      where: {
        codigo,
      },
      select: {
        id: true,
      },
    })
  ) {
    codigo = gerarCodigoLaudo();
  }

  await prisma.laudo.create({
    data: {
      codigo,
      titulo,
      tipo,
      clienteId: clienteId || null,
      imovelId: imovelId || null,
      avaliacaoId: avaliacaoId || null,
      finalidade,
      dataEmissao,
      valorAvaliado,
      metodoAvaliacao: metodoAvaliacao || null,
      grauFundamentacao: grauFundamentacao || null,
      responsavelTecnico: responsavelTecnico || null,
      registroProfissional: registroProfissional || null,
      descricaoImovel: descricaoImovel || null,
      conclusao: conclusao || null,
      observacoes: observacoes || null,
    },
  });

  revalidatePath("/laudos");
  redirect("/laudos");
}

export default async function NovoLaudoPage() {
  const [clientes, imoveis, avaliacoes] = await Promise.all([
    prisma.cliente.findMany({
      select: {
        id: true,
        nome: true,
      },
      orderBy: {
        nome: "asc",
      },
    }),
    prisma.imovel.findMany({
      select: {
        id: true,
        titulo: true,
      },
      orderBy: {
        titulo: "asc",
      },
    }),
    prisma.avaliacao.findMany({
      select: {
        id: true,
        codigo: true,
        titulo: true,
        status: true,
      },
      orderBy: {
        atualizadoEm: "desc",
      },
    }),
  ]);

  const finalidades = Object.values(
    FinalidadeAvaliacao,
  ) as FinalidadeAvaliacao[];

  return (
    <AppLayout
      title="Novo Laudo"
      subtitle="Cadastre as informações para emissão de um novo laudo"
      activeItem="Laudos"
    >
      <form action={criarLaudo} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Dados do Laudo
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div className="md:col-span-2">
              <label
                htmlFor="titulo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Título do laudo *
              </label>

              <input
                id="titulo"
                name="titulo"
                type="text"
                required
                placeholder="Ex.: Laudo de avaliação do imóvel residencial"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="clienteId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Cliente
              </label>

              <select
                id="clienteId"
                name="clienteId"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Selecione o cliente</option>

                {clientes.map((cliente) => (
                  <option key={cliente.id} value={cliente.id}>
                    {cliente.nome}
                  </option>
                ))}
              </select>

              {clientes.length === 0 && (
                <p className="mt-2 text-xs text-amber-700">
                  Nenhum cliente cadastrado.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="imovelId"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Imóvel
              </label>

              <select
                id="imovelId"
                name="imovelId"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Selecione o imóvel</option>

                {imoveis.map((imovel) => (
                  <option key={imovel.id} value={imovel.id}>
                    {imovel.titulo}
                  </option>
                ))}
              </select>

              {imoveis.length === 0 && (
                <p className="mt-2 text-xs text-amber-700">
                  Nenhum imóvel cadastrado.
                </p>
              )}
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
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Selecione a avaliação</option>

                {avaliacoes.map((avaliacao) => (
                  <option key={avaliacao.id} value={avaliacao.id}>
                    {avaliacao.codigo} — {avaliacao.titulo} (
                    {formatarNomeEnum(avaliacao.status)})
                  </option>
                ))}
              </select>

              {avaliacoes.length === 0 && (
                <p className="mt-2 text-xs text-amber-700">
                  Nenhuma avaliação cadastrada.
                </p>
              )}

              <p className="mt-2 text-xs text-slate-500">
                Vincule uma avaliação para habilitar a geração do PDF.
              </p>
            </div>

            <div>
              <label
                htmlFor="tipo"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Tipo de laudo *
              </label>

              <select
                id="tipo"
                name="tipo"
                required
                defaultValue=""
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="" disabled>
                  Selecione o tipo
                </option>
                <option value="Avaliação Residencial">
                  Avaliação Residencial
                </option>
                <option value="Avaliação Comercial">
                  Avaliação Comercial
                </option>
                <option value="Perícia Judicial">
                  Perícia Judicial
                </option>
                <option value="Garantia Bancária">
                  Garantia Bancária
                </option>
                <option value="Inventário">Inventário</option>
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
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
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
                placeholder="Nome do responsável técnico"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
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
                placeholder="Ex.: CREA 123456"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Informações da Avaliação
          </h2>

          <div className="grid gap-5 md:grid-cols-2">
            <div>
              <label
                htmlFor="finalidade"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Finalidade
              </label>

              <select
                id="finalidade"
                name="finalidade"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Selecione a finalidade</option>

                {finalidades.map((finalidade) => (
                  <option key={finalidade} value={finalidade}>
                    {formatarNomeEnum(finalidade)}
                  </option>
                ))}
              </select>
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
                type="text"
                inputMode="decimal"
                placeholder="Ex.: 450.000,00"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="metodoAvaliacao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Método de avaliação
              </label>

              <select
                id="metodoAvaliacao"
                name="metodoAvaliacao"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Selecione o método</option>
                <option value="Método Comparativo Direto de Dados de Mercado">
                  Método Comparativo Direto de Dados de Mercado
                </option>
                <option value="Método Evolutivo">
                  Método Evolutivo
                </option>
                <option value="Método Involutivo">
                  Método Involutivo
                </option>
                <option value="Capitalização da Renda">
                  Capitalização da Renda
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor="grauFundamentacao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Grau de fundamentação
              </label>

              <select
                id="grauFundamentacao"
                name="grauFundamentacao"
                className="w-full rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              >
                <option value="">Selecione</option>
                <option value="Grau I">Grau I</option>
                <option value="Grau II">Grau II</option>
                <option value="Grau III">Grau III</option>
              </select>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold text-slate-900">
            Descrição e conclusão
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
                rows={5}
                placeholder="Descreva as características do imóvel..."
                className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="conclusao"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Conclusão do laudo
              </label>

              <textarea
                id="conclusao"
                name="conclusao"
                rows={5}
                placeholder="Digite a conclusão da avaliação..."
                className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="observacoes"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Observações adicionais
              </label>

              <textarea
                id="observacoes"
                name="observacoes"
                rows={4}
                placeholder="Digite informações adicionais..."
                className="w-full resize-none rounded-lg border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>
        </section>

        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Link
            href="/laudos"
            className="inline-flex items-center justify-center rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-100"
          >
            Cancelar
          </Link>

          <button
            type="submit"
            className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            Salvar Laudo
          </button>
        </div>
      </form>
    </AppLayout>
  );
}