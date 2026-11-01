import { createHash, randomUUID } from "node:crypto";
import { obterUsuarioSessao } from "@/lib/auth";
import { gravarArquivo, removerDocumento } from "@/lib/arquivos/storage";
import { TIPOS_DOCUMENTO_IMOVEL } from "@/lib/documentos/tipos";
import { prisma } from "@/lib/prisma";
import { PDFDocument } from "pdf-lib";

export const runtime = "nodejs";

const TAMANHO_MAXIMO = 4 * 1024 * 1024;
function redirecionar(request: Request, imovelId: string, resultado: string) {
  return Response.redirect(
    new URL(`/imoveis/${imovelId}/documentos?resultado=${encodeURIComponent(resultado)}`, request.url),
    303,
  );
}

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  if (!(await obterUsuarioSessao())) return new Response(null, { status: 401 });

  const { id: imovelId } = await context.params;
  const tiposPermitidos = new Set<string>(TIPOS_DOCUMENTO_IMOVEL.map((item) => item.valor));
  const imovel = await prisma.imovel.findUnique({ where: { id: imovelId }, select: { id: true } });
  if (!imovel) return new Response(null, { status: 404 });

  try {
    const formData = await request.formData();
    const arquivo = formData.get("arquivo");
    const tipo = String(formData.get("tipo") ?? "").trim();
    const titulo = String(formData.get("titulo") ?? "").trim();
    const descricao = String(formData.get("descricao") ?? "").trim() || null;
    const analise = String(formData.get("analise") ?? "").trim() || null;
    const dataInformada = String(formData.get("dataDocumento") ?? "").trim();
    const incluirNoLaudo = formData.get("incluirNoLaudo") === "on";

    if (!(arquivo instanceof File) || arquivo.size === 0) throw new Error("Selecione um PDF.");
    if (arquivo.size > TAMANHO_MAXIMO) throw new Error("O PDF ultrapassa 4 MB.");
    if (arquivo.type !== "application/pdf") throw new Error("Envie somente arquivos PDF.");
    if (!tiposPermitidos.has(tipo)) throw new Error("Classificação documental inválida.");
    if (!titulo || titulo.length > 160) throw new Error("Informe um título com até 160 caracteres.");
    if (descricao && descricao.length > 1000) throw new Error("A descrição deve ter até 1.000 caracteres.");
    if (analise && analise.length > 4000) throw new Error("A análise deve ter até 4.000 caracteres.");

    const bytes = Buffer.from(await arquivo.arrayBuffer());
    if (bytes.subarray(0, 5).toString("ascii") !== "%PDF-") throw new Error("O arquivo não contém um PDF válido.");
    try {
      const pdf = await PDFDocument.load(bytes);
      if (pdf.getPageCount() < 1) throw new Error();
    } catch {
      throw new Error("O PDF está danificado, vazio, protegido por senha ou não pode ser anexado ao PTAM.");
    }

    const hashSha256 = createHash("sha256").update(bytes).digest("hex");
    const chave = `documentos/${imovelId}/${randomUUID()}-${hashSha256}.pdf`;
    const referencia = await gravarArquivo("documentos", chave, bytes, "application/pdf");

    try {
      await prisma.documentoImovel.create({
        data: {
          imovelId,
          tipo,
          titulo,
          descricao,
          analise,
          dataDocumento: dataInformada ? new Date(`${dataInformada}T00:00:00.000Z`) : null,
          nomeArquivo: arquivo.name.slice(0, 255),
          arquivo: referencia,
          tamanho: arquivo.size,
          hashSha256,
          incluirNoLaudo,
        },
      });
    } catch (error) {
      await removerDocumento(referencia).catch(() => undefined);
      throw error;
    }

    return redirecionar(request, imovelId, "adicionado");
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Não foi possível adicionar o documento.";
    return redirecionar(request, imovelId, `erro:${mensagem}`);
  }
}
