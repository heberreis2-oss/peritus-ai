import "server-only";

import nodemailer from "nodemailer";

function escaparHtml(valor: string) {
  return valor.replace(/[&<>"']/g, (caractere) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[caractere] ?? caractere);
}

export async function enviarEmailRecuperacao(destinatario: string, nome: string, link: string) {
  const usuario = process.env.SMTP_USER?.trim();
  const senha = process.env.SMTP_APP_PASSWORD?.replace(/\s/g, "");
  const remetente = process.env.EMAIL_FROM?.trim() || usuario;
  if (!usuario || !senha || !remetente) throw new Error("Envio de e-mail não configurado.");

  const transportador = nodemailer.createTransport({
    service: "gmail",
    auth: { user: usuario, pass: senha },
  });
  await transportador.sendMail({
    from: `PERITUS AI <${remetente}>`,
    to: destinatario,
    subject: "Redefinição de senha — PERITUS AI",
    text: `Olá, ${nome}.\n\nUse o link abaixo para redefinir sua senha. Ele expira em 30 minutos e só pode ser usado uma vez.\n\n${link}\n\nSe você não solicitou esta alteração, ignore este e-mail.`,
    html: `<p>Olá, <strong>${escaparHtml(nome)}</strong>.</p><p>Use o link abaixo para redefinir sua senha. Ele expira em 30 minutos e só pode ser usado uma vez.</p><p><a href="${escaparHtml(link)}">Redefinir minha senha</a></p><p>Se você não solicitou esta alteração, ignore este e-mail.</p>`,
  });
}
