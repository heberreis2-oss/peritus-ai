import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { gravarArquivo, interpretarReferencia, lerArquivo } from "@/lib/arquivos/storage";

export function validarPdf(bytes: Buffer) {
  if (bytes.length < 5 || bytes.length > 25 * 1024 * 1024 || bytes.subarray(0, 5).toString() !== "%PDF-") {
    throw new Error("O arquivo gerado não é um PDF válido de até 25 MB.");
  }
}

export async function preservarPdf(bytes: Buffer, dados: { laudoId: string; avaliacaoId: string; usuarioId: string; dataEmissao: Date }) {
  validarPdf(bytes);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const pasta = `laudos/${dados.laudoId}/${randomUUID()}`;
  const referencia = await gravarArquivo("laudos", `${pasta}/${sha256}.pdf`, bytes, "application/pdf");
  // Metadados internos: não contêm credenciais e não são servidos pelo endpoint.
  await gravarArquivo("laudos", `${pasta}/registro.json`, Buffer.from(JSON.stringify({
    versao: 1, ...dados, sha256, tamanho: bytes.length,
  })), "application/json");
  return referencia;
}

export async function lerPdfPreservado(referencia: string) {
  const ref = interpretarReferencia(referencia);
  if (!ref || ref.categoria !== "laudos" || !/^laudos\/[a-zA-Z0-9_-]+\/[a-f0-9-]+\/[a-f0-9]{64}\.pdf$/.test(ref.chave)) {
    throw new Error("O laudo ainda não possui um PDF preservado.");
  }
  const { bytes } = await lerArquivo("laudos", ref.chave);
  validarPdf(bytes);
  const esperado = ref.chave.split("/").at(-1)!.slice(0, -4);
  if (createHash("sha256").update(bytes).digest("hex") !== esperado) {
    throw new Error("A integridade do laudo preservado não pôde ser confirmada.");
  }
  return bytes;
}
