import "server-only";
import sharp from "sharp";
import { createHash, randomUUID } from "node:crypto";
import { unlink } from "node:fs/promises";
import path from "node:path";
import { gravarArquivo, removerFoto, validarChave } from "./storage";

const FORMATOS = { "image/jpeg": "jpeg", "image/png": "png", "image/webp": "webp" } as const;

export async function gravarFotoPrivada(arquivo: File, pasta: string) {
  if (arquivo.size <= 0 || arquivo.size > 10 * 1024 * 1024 || !(arquivo.type in FORMATOS)) {
    throw new Error("Envie imagens JPG, PNG ou WEBP com até 10 MB.");
  }
  validarChave(pasta);
  const bytes = Buffer.from(await arquivo.arrayBuffer());
  const imagem = sharp(bytes, { limitInputPixels: 40_000_000, animated: false });
  const meta = await imagem.metadata();
  if (meta.format !== FORMATOS[arquivo.type as keyof typeof FORMATOS] || (meta.pages ?? 1) > 1) {
    throw new Error("O conteúdo da imagem não corresponde ao formato informado.");
  }
  // Decodificar para validar, preservando os bytes originais da evidência.
  await imagem.stats();
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const extensao = meta.format === "jpeg" ? "jpg" : meta.format;
  const referencia = await gravarArquivo("fotos", `${pasta}/${randomUUID()}-${sha256}.${extensao}`, bytes, arquivo.type);
  return { referencia, tamanho: bytes.length, tipoMime: arquivo.type };
}

export async function salvarFotoPrivada<T>(arquivo: File, pasta: string, persistir: (referencia: string, info: { tamanho: number; tipoMime: string }) => Promise<T>) {
  const foto = await gravarFotoPrivada(arquivo, pasta);
  try {
    return await persistir(foto.referencia, foto);
  } catch (error) {
    await removerFoto(foto.referencia).catch(() => console.error("Falha ao limpar upload de foto sem registro."));
    throw error;
  }
}

export async function removerArquivoFoto(referencia: string) {
  if (referencia.startsWith("/api/arquivos/fotos/")) return removerFoto(referencia);
  // Compatibilidade com fotos antigas: nunca aceitar URL externa ou path traversal.
  if (!referencia.startsWith("/uploads/")) return;
  const raiz = path.resolve(process.cwd(), "public", "uploads");
  const destino = path.resolve(process.cwd(), "public", referencia.slice(1));
  if (!destino.startsWith(`${raiz}${path.sep}`)) throw new Error("Caminho de foto inválido.");
  try { await unlink(destino); } catch (error) {
    if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
  }
}
