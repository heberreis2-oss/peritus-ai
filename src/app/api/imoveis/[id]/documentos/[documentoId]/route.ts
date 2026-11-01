import { obterUsuarioSessao } from "@/lib/auth";
import { removerDocumento } from "@/lib/arquivos/storage";
import { prisma } from "@/lib/prisma";
import { TIPOS_DOCUMENTO_IMOVEL } from "@/lib/documentos/tipos";

export const runtime = "nodejs";

function voltar(request: Request, imovelId: string, resultado: string) {
  return Response.redirect(
    new URL(`/imoveis/${imovelId}/documentos?resultado=${encodeURIComponent(resultado)}`, request.url),
    303,
  );
}

export async function POST(request: Request, context: { params: Promise<{ id: string; documentoId: string }> }) {
  if (!(await obterUsuarioSessao())) return new Response(null, { status: 401 });
  const { id: imovelId, documentoId } = await context.params;
  const documento = await prisma.documentoImovel.findFirst({
    where: { id: documentoId, imovelId },
  });
  if (!documento) return new Response(null, { status: 404 });

  const formData = await request.formData();
  const acao = String(formData.get("acao") ?? "");

  if (acao === "remover") {
    await removerDocumento(documento.arquivo);
    await prisma.documentoImovel.delete({ where: { id: documento.id } });
    return voltar(request, imovelId, "removido");
  }

  if (acao === "alternar") {
    await prisma.documentoImovel.update({
      where: { id: documento.id },
      data: { incluirNoLaudo: !documento.incluirNoLaudo },
    });
    return voltar(request, imovelId, "atualizado");
  }

  if (acao === "atualizar") {
    const tipo = String(formData.get("tipo") ?? "").trim();
    const titulo = String(formData.get("titulo") ?? "").trim();
    const descricao = String(formData.get("descricao") ?? "").trim() || null;
    const analise = String(formData.get("analise") ?? "").trim() || null;
    const dataInformada = String(formData.get("dataDocumento") ?? "").trim();
    const tiposPermitidos = new Set<string>(TIPOS_DOCUMENTO_IMOVEL.map((item) => item.valor));
    if (!tiposPermitidos.has(tipo) || !titulo || titulo.length > 160 ||
        (descricao && descricao.length > 1000) || (analise && analise.length > 4000)) {
      return voltar(request, imovelId, "erro:Dados documentais inválidos.");
    }
    await prisma.documentoImovel.update({
      where: { id: documento.id },
      data: {
        tipo,
        titulo,
        descricao,
        analise,
        dataDocumento: dataInformada ? new Date(`${dataInformada}T00:00:00.000Z`) : null,
      },
    });
    return voltar(request, imovelId, "atualizado");
  }

  return voltar(request, imovelId, "erro:Ação inválida.");
}
