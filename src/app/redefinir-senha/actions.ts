"use server";

import { createHash } from "node:crypto";
import { gerarHashSenha } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export type RedefinirState = { success: boolean; message: string };

export async function redefinirSenha(_estado: RedefinirState, formData: FormData): Promise<RedefinirState> {
  const token = String(formData.get("token") ?? "");
  const senha = String(formData.get("senha") ?? "");
  const confirmacao = String(formData.get("confirmacao") ?? "");
  if (!/^[a-f0-9]{64}$/.test(token)) return { success: false, message: "Link inválido ou expirado." };
  if (senha.length < 8) return { success: false, message: "A nova senha deve ter pelo menos 8 caracteres." };
  if (senha !== confirmacao) return { success: false, message: "As senhas não coincidem." };

  const tokenHash = createHash("sha256").update(token).digest("hex");
  const novaSenhaHash = await gerarHashSenha(senha);
  const agora = new Date();
  const alterada = await prisma.$transaction(async (tx) => {
    const recuperacao = await tx.recuperacaoSenha.findUnique({ where: { tokenHash }, select: { id: true, usuarioId: true, expiraEm: true, usadoEm: true } });
    if (!recuperacao || recuperacao.usadoEm || recuperacao.expiraEm <= agora) return false;
    const reserva = await tx.recuperacaoSenha.updateMany({ where: { id: recuperacao.id, usadoEm: null, expiraEm: { gt: agora } }, data: { usadoEm: agora } });
    if (reserva.count !== 1) return false;
    await tx.usuario.update({ where: { id: recuperacao.usuarioId }, data: { senhaHash: novaSenhaHash } });
    await tx.sessao.deleteMany({ where: { usuarioId: recuperacao.usuarioId } });
    await tx.recuperacaoSenha.updateMany({ where: { usuarioId: recuperacao.usuarioId, usadoEm: null }, data: { usadoEm: agora } });
    return true;
  });
  return alterada ? { success: true, message: "Senha alterada. Você já pode entrar no Peritus." } : { success: false, message: "Link inválido, expirado ou já utilizado." };
}
