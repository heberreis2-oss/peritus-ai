import { obterOrigemServidor } from "@/lib/arquivos/origemServidor";
import "server-only";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { obterPendenciasEmissaoLaudo } from "./validarEmissaoLaudo";
import { gerarLaudoPdf } from "@/lib/pdf/gerarLaudoPdf";
import { preservarPdf } from "./arquivoPreservado";

export async function emitirLaudoPreservado(id: string, usuarioId: string) {
  if (!id.trim()) throw new Error("Identificador do laudo não informado.");
  const laudo = await prisma.laudo.findUnique({ where: { id }, select: {
    id: true, avaliacaoId: true, status: true, dataEmissao: true, arquivoUrl: true, atualizadoEm: true,
  } });
  if (!laudo?.avaliacaoId) throw new Error("Laudo não encontrado ou sem avaliação vinculada.");
  if (laudo.status === "CANCELADO") throw new Error("Não é possível emitir um laudo cancelado.");
  if (laudo.status === "CONCLUIDO") {
    if (laudo.arquivoUrl?.startsWith("/api/arquivos/laudos/")) return laudo.avaliacaoId;
    throw new Error("Este laudo foi emitido antes da preservação de PDFs. Crie uma nova versão; o original não será regenerado silenciosamente.");
  }
  if (laudo.arquivoUrl?.startsWith("/api/arquivos/laudos/")) throw new Error("O PDF desta versão já foi preservado.");
  const pendencias = await obterPendenciasEmissaoLaudo(laudo.avaliacaoId);
  if (pendencias.length) throw new Error(["O laudo possui pendências e não pode ser emitido.", ...pendencias].join("\n"));

  // Origem confiável de configuração: nunca encaminhar cookies para Host/Origin recebidos do cliente.
  const origem = obterOrigemServidor();
  const token = (await cookies()).get("peritus_session")?.value;
  if (!token) throw new Error("Sessão não encontrada.");
  const dataEmissao = new Date();
  const pdf = await gerarLaudoPdf({
    avaliacaoId: laudo.avaliacaoId, laudoId: id, dataEmissao,
    baseUrl: origem, cookie: `peritus_session=${token}`, modo: "final",
  });
  const arquivoUrl = await preservarPdf(pdf, {
    laudoId: id, avaliacaoId: laudo.avaliacaoId, usuarioId, dataEmissao,
  });
  // Só concluir após preservar o PDF e os metadados. Impedir sobrescrita concorrente.
  await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT id FROM "Avaliacao" WHERE id = ${laudo.avaliacaoId} FOR UPDATE`;
    const resultado = await tx.laudo.updateMany({
      where: { id, status: laudo.status, atualizadoEm: laudo.atualizadoEm, arquivoUrl: laudo.arquivoUrl },
      data: { status: "CONCLUIDO", dataEmissao, arquivoUrl },
    });
    if (resultado.count !== 1) throw new Error("O laudo foi alterado durante a emissão. Reabra a versão atual antes de continuar.");
    await tx.avaliacao.update({ where: { id: laudo.avaliacaoId! }, data: { status: "CONCLUIDA" } });
  });
  return laudo.avaliacaoId;
}
