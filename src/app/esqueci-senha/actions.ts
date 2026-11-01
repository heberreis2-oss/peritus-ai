"use server";

import { createHash, randomBytes } from "node:crypto";
import { enviarEmailRecuperacao } from "@/lib/email";
import { prisma } from "@/lib/prisma";

export type RecuperacaoState = { success: boolean; message: string };
const RESPOSTA = "Se existir uma conta ativa para esse e-mail, enviaremos um link de recuperação.";

export async function solicitarRecuperacao(_estado: RecuperacaoState, formData: FormData): Promise<RecuperacaoState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email)) return { success: false, message: "Informe um e-mail válido." };

  const usuario = await prisma.usuario.findUnique({
    where: { email },
    select: { id: true, nome: true, email: true, ativo: true, recuperacoesSenha: {
      where: { usadoEm: null }, orderBy: { criadoEm: "desc" }, take: 1, select: { criadoEm: true },
    } },
  });
  if (!usuario?.ativo) return { success: true, message: RESPOSTA };
  const ultima = usuario.recuperacoesSenha[0]?.criadoEm.getTime() ?? 0;
  if (Date.now() - ultima < 60_000) return { success: true, message: RESPOSTA };

  const token = randomBytes(32).toString("hex");
  const tokenHash = createHash("sha256").update(token).digest("hex");
  const origem = process.env.APP_URL?.trim().replace(/\/$/, "");
  if (!origem) throw new Error("APP_URL não configurada.");
  const registro = await prisma.recuperacaoSenha.create({
    data: { usuarioId: usuario.id, tokenHash, expiraEm: new Date(Date.now() + 30 * 60_000) },
    select: { id: true },
  });
  try {
    await enviarEmailRecuperacao(usuario.email, usuario.nome, `${origem}/redefinir-senha?token=${token}`);
  } catch (erro) {
    await prisma.recuperacaoSenha.delete({ where: { id: registro.id } }).catch(() => undefined);
    console.error("Falha ao enviar recuperação de senha", erro instanceof Error ? erro.message : "erro desconhecido");
  }
  return { success: true, message: RESPOSTA };
}
