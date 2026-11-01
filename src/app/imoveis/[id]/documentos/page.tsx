import AppLayout from "@/components/AppLayout";
import { exigirSessaoPagina } from "@/lib/auth";
import { labelTipoDocumento, TIPOS_DOCUMENTO_IMOVEL } from "@/lib/documentos/tipos";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

type Props = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ resultado?: string }>;
};

function formatarTamanho(bytes: number) {
  return `${(bytes / 1024 / 1024).toLocaleString("pt-BR", { maximumFractionDigits: 2 })} MB`;
}

export default async function DocumentosImovelPage({ params, searchParams }: Props) {
  await exigirSessaoPagina();
  const { id } = await params;
  const { resultado } = await searchParams;
  const imovel = await prisma.imovel.findUnique({
    where: { id },
    include: { documentos: { orderBy: [{ ordem: "asc" }, { criadoEm: "asc" }] } },
  });
  if (!imovel) notFound();

  const erro = resultado?.startsWith("erro:") ? resultado.slice(5) : null;

  return (
    <AppLayout title="Documentos do imóvel" subtitle={`${imovel.codigo} — ${imovel.titulo}`} activeItem="Imóveis">
      <div className="space-y-6">
        <Link href={`/imoveis/${imovel.id}`} className="text-sm font-semibold text-blue-700 hover:underline">
          ← Voltar ao imóvel
        </Link>

        {resultado ? (
          <div className={`rounded-xl border px-4 py-3 text-sm font-semibold ${erro ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
            {erro ?? "Documento atualizado com sucesso."}
          </div>
        ) : null}

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Adicionar documento ao dossiê</h2>
          <p className="mt-1 text-sm text-slate-600">
            Envie o PDF original, registre o que foi conferido e escolha se a cópia deve integrar os anexos do PTAM.
          </p>

          <form action={`/api/imoveis/${imovel.id}/documentos`} method="post" encType="multipart/form-data" className="mt-6 grid gap-5 lg:grid-cols-2">
            <label className="text-sm font-semibold text-slate-700">
              Classificação
              <select name="tipo" required className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal">
                {TIPOS_DOCUMENTO_IMOVEL.map((tipo) => <option key={tipo.valor} value={tipo.valor}>{tipo.label}</option>)}
              </select>
            </label>

            <label className="text-sm font-semibold text-slate-700">
              Título
              <input name="titulo" required maxLength={160} placeholder="Ex.: Matrícula atualizada nº 1.383" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal" />
            </label>

            <label className="text-sm font-semibold text-slate-700">
              Data do documento
              <input name="dataDocumento" type="date" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal" />
            </label>

            <label className="text-sm font-semibold text-slate-700">
              Arquivo PDF (até 4 MB)
              <input
                name="arquivo"
                type="file"
                accept="application/pdf,.pdf"
                required
                className="mt-2 block w-full cursor-pointer rounded-lg border border-slate-300 bg-white text-sm font-normal text-slate-600 file:mr-4 file:cursor-pointer file:rounded-md file:border-0 file:bg-blue-700 file:px-4 file:py-2.5 file:font-bold file:text-white hover:file:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
              />
            </label>

            <label className="text-sm font-semibold text-slate-700 lg:col-span-2">
              Identificação e dados verificados
              <textarea name="descricao" maxLength={1000} rows={3} placeholder="Ex.: área do terreno, área construída, titular, lote, quadra e cadastro identificados no documento." className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal" />
            </label>

            <label className="text-sm font-semibold text-slate-700 lg:col-span-2">
              Análise, coincidências, divergências e limitações
              <textarea name="analise" maxLength={4000} rows={4} placeholder="Ex.: a área da matrícula coincide com o IPTU. A cópia não substitui certidão atual de ônus." className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal" />
            </label>

            <label className="flex items-center gap-3 text-sm font-semibold text-slate-700 lg:col-span-2">
              <input name="incluirNoLaudo" type="checkbox" defaultChecked className="h-4 w-4" />
              Incluir uma cópia deste PDF nos anexos do PTAM
            </label>

            <div className="lg:col-span-2">
              <button className="rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-blue-800">Adicionar ao dossiê</button>
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-slate-900">Documentos cadastrados</h2>
          {imovel.documentos.length === 0 ? (
            <p className="mt-4 text-sm text-slate-600">Nenhum documento foi adicionado.</p>
          ) : (
            <div className="mt-5 space-y-4">
              {imovel.documentos.map((documento) => (
                <article key={documento.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-bold text-slate-900">{documento.titulo}</h3>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">{labelTipoDocumento(documento.tipo)}</span>
                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${documento.incluirNoLaudo ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                          {documento.incluirNoLaudo ? "Incluído no PTAM" : "Somente no dossiê"}
                        </span>
                      </div>
                      <p className="mt-2 text-xs text-slate-500">{documento.nomeArquivo} • {formatarTamanho(documento.tamanho)}</p>
                      {documento.descricao ? <p className="mt-3 text-sm text-slate-700"><strong>Dados verificados:</strong> {documento.descricao}</p> : null}
                      {documento.analise ? <p className="mt-2 text-sm text-slate-700"><strong>Análise:</strong> {documento.analise}</p> : null}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <a href={documento.arquivo} target="_blank" rel="noreferrer" className="rounded-lg border border-blue-200 px-3 py-2 text-xs font-bold text-blue-700">Abrir PDF</a>
                      <form action={`/api/imoveis/${imovel.id}/documentos/${documento.id}`} method="post">
                        <input type="hidden" name="acao" value="alternar" />
                        <button className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700">{documento.incluirNoLaudo ? "Retirar do PTAM" : "Incluir no PTAM"}</button>
                      </form>
                      <form action={`/api/imoveis/${imovel.id}/documentos/${documento.id}`} method="post">
                        <input type="hidden" name="acao" value="remover" />
                        <button className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700">Remover</button>
                      </form>
                    </div>
                  </div>
                  <details className="mt-4 border-t border-slate-200 pt-4">
                    <summary className="cursor-pointer text-sm font-bold text-blue-700">Editar identificação e análise</summary>
                    <form action={`/api/imoveis/${imovel.id}/documentos/${documento.id}`} method="post" className="mt-4 grid gap-4 lg:grid-cols-2">
                      <input type="hidden" name="acao" value="atualizar" />
                      <label className="text-xs font-bold text-slate-700">Classificação
                        <select name="tipo" defaultValue={documento.tipo} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal">
                          {TIPOS_DOCUMENTO_IMOVEL.map((tipo) => <option key={tipo.valor} value={tipo.valor}>{tipo.label}</option>)}
                        </select>
                      </label>
                      <label className="text-xs font-bold text-slate-700">Título
                        <input name="titulo" defaultValue={documento.titulo} required maxLength={160} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
                      </label>
                      <label className="text-xs font-bold text-slate-700">Data do documento
                        <input name="dataDocumento" type="date" defaultValue={documento.dataDocumento?.toISOString().slice(0, 10)} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
                      </label>
                      <label className="text-xs font-bold text-slate-700 lg:col-span-2">Dados verificados
                        <textarea name="descricao" defaultValue={documento.descricao ?? ""} maxLength={1000} rows={3} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
                      </label>
                      <label className="text-xs font-bold text-slate-700 lg:col-span-2">Análise, divergências e limitações
                        <textarea name="analise" defaultValue={documento.analise ?? ""} maxLength={4000} rows={4} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-normal" />
                      </label>
                      <div className="lg:col-span-2"><button className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-bold text-white">Salvar análise</button></div>
                    </form>
                  </details>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}
