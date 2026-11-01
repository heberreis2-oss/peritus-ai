// Executar apenas no servidor com as variáveis seguras configuradas.
const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
const key = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error('Configure SUPABASE_URL e SUPABASE_SECRET_KEY no ambiente seguro.');
const parsed = new URL(url);
if (parsed.protocol !== 'https:' || parsed.pathname !== '/' || parsed.username || parsed.password) throw new Error('URL inválida.');
const headers = { apikey: key, 'Content-Type': 'application/json' };
if (key.startsWith('eyJ')) headers.Authorization = `Bearer ${key}`;
const buckets = [
  { id: 'peritus-fotos', name: 'peritus-fotos', public: false, file_size_limit: 10 * 1024 * 1024, allowed_mime_types: ['image/jpeg', 'image/png', 'image/webp'] },
  { id: 'peritus-laudos', name: 'peritus-laudos', public: false, file_size_limit: 25 * 1024 * 1024, allowed_mime_types: ['application/pdf', 'application/json'] },
];
async function bucketAusente(response) {
  if (response.status === 404) return true;
  if (response.status !== 400) return false;
  try {
    const erro = await response.clone().json();
    return erro?.code === 'NoSuchBucket' ||
      [erro?.error, erro?.message].some((valor) => String(valor).toLowerCase() === 'bucket not found');
  } catch {
    return false;
  }
}
const create = process.argv.includes('--create');
if (process.argv.slice(2).some((arg) => !['--create', '--check'].includes(arg))) throw new Error('Use --check ou --create.');
for (const bucket of buckets) {
  let response = await fetch(`${url}/storage/v1/bucket/${bucket.id}`, { headers, redirect: 'error', signal: AbortSignal.timeout(20000) });
  if (!response.ok && create && await bucketAusente(response)) {
    response = await fetch(`${url}/storage/v1/bucket`, { method: 'POST', headers, body: JSON.stringify(bucket), redirect: 'error', signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`Falha ao criar ${bucket.id}: HTTP ${response.status}`);
    response = await fetch(`${url}/storage/v1/bucket/${bucket.id}`, { headers, redirect: 'error', signal: AbortSignal.timeout(20000) });
  }
  if (!response.ok) throw new Error(`${bucket.id}: HTTP ${response.status}. Para criar um bucket ausente, use --create.`);
  const atual = await response.json();
  if (atual.public !== false || Number(atual.file_size_limit) !== bucket.file_size_limit ||
      JSON.stringify([...(atual.allowed_mime_types || [])].sort()) !== JSON.stringify([...bucket.allowed_mime_types].sort())) {
    throw new Error(`${bucket.id}: configuração divergente. Nenhuma configuração existente foi sobrescrita.`);
  }
  console.log(`${bucket.id}: privado, limites e tipos verificados.`);
}
