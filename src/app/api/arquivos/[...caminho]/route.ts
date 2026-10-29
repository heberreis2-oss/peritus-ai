import { createHash } from "node:crypto";
import { obterUsuarioSessao } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { lerArquivo, referenciaArquivo, validarChave, type CategoriaArquivo } from "@/lib/arquivos/storage";
import { lerPdfPreservado } from "@/lib/laudos/arquivoPreservado";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ caminho: string[] }> }) {
  if (!(await obterUsuarioSessao())) return new Response(null, { status: 401, headers: { "Cache-Control": "no-store" } });
  try {
    const { caminho } = await context.params;
    const [categoria, ...partes] = caminho;
    if (categoria !== "fotos" && categoria !== "laudos") return new Response(null, { status: 404 });
    const chave = validarChave(partes.join("/"));
    const referencia = referenciaArquivo(categoria as CategoriaArquivo, chave);
    // Só servir arquivos vinculados a registros do escritório, nunca uploads órfãos.
    const permitido = categoria === "fotos"
      ? (await prisma.fotoImovel.count({ where: { arquivo: referencia } })) +
        (await prisma.fotoVistoria.count({ where: { arquivo: referencia } })) > 0
      : (await prisma.laudo.count({ where: { arquivoUrl: referencia, status: { in: ["CONCLUIDO", "CANCELADO"] } } })) > 0;
    if (!permitido) return new Response(null, { status: 404 });
    const bytes = categoria === "laudos" ? await lerPdfPreservado(referencia) : (await lerArquivo("fotos", chave)).bytes;
    const foto = categoria === "fotos" ? /-([a-f0-9]{64})\.(jpg|png|webp)$/.exec(chave) : null;
    if (categoria === "fotos" && (!foto || createHash("sha256").update(bytes).digest("hex") !== foto[1])) {
      throw new Error("Não foi possível confirmar a integridade da foto original.");
    }
    const tipoFoto = foto?.[2] === "jpg" ? "image/jpeg" : foto?.[2] === "png" ? "image/png" : "image/webp";
    return new Response(new Uint8Array(bytes), { headers: {
      "Content-Type": categoria === "laudos" ? "application/pdf" : tipoFoto,
      "Content-Disposition": categoria === "laudos" ? 'attachment; filename="laudo-preservado.pdf"' : "inline",
      "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff",
    } });
  } catch {
    return Response.json({ erro: "Não foi possível acessar o arquivo privado." }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
