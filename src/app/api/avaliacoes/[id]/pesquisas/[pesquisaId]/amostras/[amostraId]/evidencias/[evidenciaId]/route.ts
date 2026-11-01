import { obterUsuarioSessao } from "@/lib/auth";
import { removerDocumento } from "@/lib/arquivos/storage";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

type Parametros = { id: string; pesquisaId: string; amostraId: string; evidenciaId: string };

function voltar(request: Request, parametros: Parametros, resultado: string) {
  const caminho = `/avaliacoes/${parametros.id}/pesquisas/${parametros.pesquisaId}/amostras/${parametros.amostraId}/editar`;
  return Response.redirect(new URL(`${caminho}?evidencia=${encodeURIComponent(resultado)}#evidencias-fonte`, request.url), 303);
}

export async function POST(request: Request, context: { params: Promise<Parametros> }) {
  if (!(await obterUsuarioSessao())) return new Response(null, { status: 401 });
  const parametros = await context.params;
  const evidencia = await prisma.evidenciaFonteAmostra.findFirst({
    where: {
      id: parametros.evidenciaId,
      amostraId: parametros.amostraId,
      amostra: { pesquisaId: parametros.pesquisaId, pesquisa: { avaliacaoId: parametros.id } },
    },
  });
  if (!evidencia) return new Response(null, { status: 404 });
  const formData = await request.formData();
  const acao = String(formData.get("acao") ?? "");

  if (acao === "alternar") {
    await prisma.evidenciaFonteAmostra.update({ where: { id: evidencia.id }, data: { incluirNoLaudo: !evidencia.incluirNoLaudo } });
    return voltar(request, parametros, "atualizada");
  }
  if (acao === "remover") {
    await removerDocumento(evidencia.arquivo);
    await prisma.evidenciaFonteAmostra.delete({ where: { id: evidencia.id } });
    return voltar(request, parametros, "removida");
  }
  return voltar(request, parametros, "erro:Ação inválida.");
}
