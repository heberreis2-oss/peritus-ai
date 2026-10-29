import "server-only";

export function obterOrigemServidor() {
  const baseUrl = process.env.APP_URL || process.env.NEXT_PUBLIC_APP_URL || process.env.URL;
  if (!baseUrl) throw new Error("Configure APP_URL no servidor antes de gerar PDFs.");
  const origem = new URL(baseUrl);
  if (origem.username || origem.password || (origem.protocol !== "https:" &&
      !(process.env.NODE_ENV !== "production" && origem.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origem.hostname)))) {
    throw new Error("APP_URL deve ser uma origem confiável HTTPS.");
  }
  return origem.origin;
}
