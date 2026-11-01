import "server-only";

export const BUCKETS = {
  fotos: "peritus-fotos",
  laudos: "peritus-laudos",
  documentos: "peritus-laudos",
} as const;
export type CategoriaArquivo = keyof typeof BUCKETS;

export function validarChave(chave: string) {
  if (!chave || chave.length > 500 || !/^[a-zA-Z0-9/_.-]+$/.test(chave) ||
      chave.split("/").some((parte) => !parte || parte === "." || parte === "..")) {
    throw new Error("Caminho de arquivo inválido.");
  }
  return chave;
}

export function referenciaArquivo(categoria: CategoriaArquivo, chave: string) {
  return `/api/arquivos/${categoria}/${validarChave(chave)}`;
}

export function interpretarReferencia(referencia: string) {
  const match = /^\/api\/arquivos\/(fotos|laudos|documentos)\/(.+)$/.exec(referencia);
  if (!match) return null;
  return { categoria: match[1] as CategoriaArquivo, chave: validarChave(match[2]) };
}

function configuracaoStorage() {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, "");
  const chave = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave) throw new Error("Armazenamento privado não configurado no servidor.");
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.pathname !== "/" || parsed.username || parsed.password) {
    throw new Error("SUPABASE_URL deve ser a URL HTTPS do projeto.");
  }
  const headers: Record<string, string> = { apikey: chave };
  // Chaves novas são autenticadas pelo gateway via apikey; service_role legado é JWT.
  if (chave.startsWith("eyJ")) headers.Authorization = `Bearer ${chave}`;
  return { url, headers };
}

export async function requisitarStorage(caminho: string, init: RequestInit = {}) {
  const config = configuracaoStorage();
  const response = await fetch(`${config.url}/storage/v1/${caminho}`, {
    ...init,
    headers: { ...config.headers, ...init.headers },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) {
    // Não registrar corpo de erro, headers ou credenciais do provedor.
    throw new Error(`Falha no armazenamento privado (HTTP ${response.status}).`);
  }
  return response;
}

function caminhoObjeto(categoria: CategoriaArquivo, chave: string) {
  return `${BUCKETS[categoria]}/${validarChave(chave).split("/").map(encodeURIComponent).join("/")}`;
}

export async function gravarArquivo(categoria: CategoriaArquivo, chave: string, bytes: Uint8Array, tipo: string) {
  await requisitarStorage(`object/${caminhoObjeto(categoria, chave)}`, {
    method: "POST",
    headers: { "Content-Type": tipo, "x-upsert": "false", "Cache-Control": "no-store" },
    body: new Uint8Array(bytes),
  });
  return referenciaArquivo(categoria, chave);
}

export async function lerArquivo(categoria: CategoriaArquivo, chave: string) {
  const response = await requisitarStorage(`object/authenticated/${caminhoObjeto(categoria, chave)}`);
  return { bytes: Buffer.from(await response.arrayBuffer()), tipo: response.headers.get("content-type") };
}

export async function removerFoto(referencia: string) {
  const ref = interpretarReferencia(referencia);
  if (!ref || ref.categoria !== "fotos") return;
  await requisitarStorage(`object/${BUCKETS.fotos}`, {
    method: "DELETE", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: [ref.chave] }),
  });
}

export async function removerDocumento(referencia: string) {
  const ref = interpretarReferencia(referencia);
  if (!ref || ref.categoria !== "documentos") return;
  await requisitarStorage(`object/${BUCKETS.documentos}`, {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ prefixes: [ref.chave] }),
  });
}
