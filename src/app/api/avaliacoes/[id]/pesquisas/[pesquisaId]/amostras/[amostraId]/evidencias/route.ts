import { createHash, randomUUID } from "node:crypto";
import { obterUsuarioSessao } from "@/lib/auth";
import { gravarArquivo, removerDocumento } from "@/lib/arquivos/storage";
import { prisma } from "@/lib/prisma";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";

export const runtime = "nodejs";

const TAMANHO_MAXIMO = 4 * 1024 * 1024;
const TIPOS_PERMITIDOS = new Map([
  ["application/pdf", "pdf"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);

type Parametros = { id: string; pesquisaId: string; amostraId: string };

function voltar(request: Request, parametros: Parametros, resultado: string) {
  const caminho = `/avaliacoes/${parametros.id}/pesquisas/${parametros.pesquisaId}/amostras/${parametros.amostraId}/editar`;
  return Response.redirect(new URL(`${caminho}?evidencia=${encodeURIComponent(resultado)}#evidencias-fonte`, request.url), 303);
}

export async function POST(request: Request, context: { params: Promise<Parametros> }) {
  if (!(await obterUsuarioSessao())) return new Response(null, { status: 401 });
  const parametros = await context.params;
  const amostra = await prisma.amostraMercado.findFirst({
    where: { id: parametros.amostraId, pesquisaId: parametros.pesquisaId, pesquisa: { avaliacaoId: parametros.id } },
    select: { id: true },
  });
  if (!amostra) return new Response(null, { status: 404 });

  try {
    const formData = await request.formData();
    const arquivo = formData.get("arquivo");
    const titulo = String(formData.get("titulo") ?? "").trim();
    const descricao = String(formData.get("descricao") ?? "").trim() || null;
    const incluirNoLaudo = formData.get("incluirNoLaudo") === "on";
    if (!(arquivo instanceof File) || arquivo.size === 0) throw new Error("Selecione uma imagem ou um PDF.");
    if (arquivo.size > TAMANHO_MAXIMO) throw new Error("A evidência ultrapassa 4 MB.");
    const extensao = TIPOS_PERMITIDOS.get(arquivo.type);
    if (!extensao) throw new Error("Envie PDF, JPG, PNG ou WebP.");
    if (!titulo || titulo.length > 160) throw new Error("Informe um título com até 160 caracteres.");
    if (descricao && descricao.length > 2000) throw new Error("A descrição deve ter até 2.000 caracteres.");

    const bytes = Buffer.from(await arquivo.arrayBuffer());
    if (arquivo.type === "application/pdf") {
      if (bytes.subarray(0, 5).toString("ascii") !== "%PDF-") throw new Error("O arquivo não contém um PDF válido.");
      const pdf = await PDFDocument.load(bytes).catch(() => null);
      if (!pdf || pdf.getPageCount() < 1) throw new Error("O PDF está vazio, protegido ou danificado.");
    } else {
      const metadados = await sharp(bytes, { failOn: "error" }).metadata().catch(() => null);
      const formatoEsperado = extensao === "jpg" ? "jpeg" : extensao;
      if (!metadados?.width || !metadados.height || metadados.format !== formatoEsperado) {
        throw new Error("A imagem está vazia, danificada ou não corresponde ao formato informado.");
      }
    }

    const hashSha256 = createHash("sha256").update(bytes).digest("hex");
    const chave = `fontes/${amostra.id}/${randomUUID()}-${hashSha256}.${extensao}`;
    const referencia = await gravarArquivo("documentos", chave, bytes, arquivo.type);
    try {
      await prisma.evidenciaFonteAmostra.create({
        data: {
          amostraId: amostra.id,
          titulo,
          descricao,
          nomeArquivo: arquivo.name.slice(0, 255),
          arquivo: referencia,
          tipoMime: arquivo.type,
          tamanho: arquivo.size,
          hashSha256,
          incluirNoLaudo,
        },
      });
    } catch (error) {
      await removerDocumento(referencia).catch(() => undefined);
      throw error;
    }
    return voltar(request, parametros, "adicionada");
  } catch (error) {
    const mensagem = error instanceof Error ? error.message : "Não foi possível adicionar a evidência.";
    return voltar(request, parametros, `erro:${mensagem}`);
  }
}
