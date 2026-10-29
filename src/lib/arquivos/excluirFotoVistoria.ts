import "server-only";
import { prisma } from "@/lib/prisma";
import { removerArquivoFoto } from "./fotos";

// Chamada somente após a ação validar sessão e vínculo da foto com a vistoria.
export async function excluirFotoVistoriaComArquivo(id: string) {
  const foto = await prisma.fotoVistoria.delete({ where: { id }, select: { arquivo: true } });
  await removerArquivoFoto(foto.arquivo).catch(() => console.error("Falha ao limpar objeto de fotografia excluída."));
}
