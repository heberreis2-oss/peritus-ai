import { createHash } from "node:crypto";
import { prisma } from "../../src/lib/prisma";
import { pesquisarAmostrasIa } from "../../src/lib/ia/pesquisaAmostras/servico";
import type { ContextoPesquisaAmostrasIa, ImovelReferenciaPesquisaIa } from "../../src/lib/ia/pesquisaAmostras/tipos";

const processarPesquisaAmostras = async (request: Request) => {
  const { jobId, token } = (await request.json()) as { jobId?: string; token?: string };
  if (!jobId || !token) return;
  const job = await prisma.jobPesquisaAmostrasIa.findUnique({ where: { id: jobId } });
  const tokenHash = createHash("sha256").update(token).digest("hex");
  if (!job || job.tokenHash !== tokenHash || job.status !== "PENDENTE") return;
  await prisma.jobPesquisaAmostrasIa.update({ where: { id: jobId }, data: { status: "PROCESSANDO", iniciadoEm: new Date() } });
  try {
    const entrada = job.entrada as unknown as { imovel: ImovelReferenciaPesquisaIa; contexto: ContextoPesquisaAmostrasIa };
    const resultado = await pesquisarAmostrasIa(entrada.imovel, entrada.contexto);
    await prisma.jobPesquisaAmostrasIa.update({ where: { id: jobId }, data: { status: resultado.sucesso ? "CONCLUIDO" : "ERRO", resultado: JSON.parse(JSON.stringify(resultado)), mensagem: resultado.mensagem, concluidoEm: new Date() } });
  } catch (error) {
    console.error("Erro no job de pesquisa de amostras:", error);
    await prisma.jobPesquisaAmostrasIa.update({ where: { id: jobId }, data: { status: "ERRO", mensagem: "Não foi possível concluir a pesquisa neste momento.", concluidoEm: new Date() } });
  }
};

export default processarPesquisaAmostras;

export const config = { background: true };
