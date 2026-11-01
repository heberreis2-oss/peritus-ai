const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../scripts/configurar-storage.mjs'), 'utf8');
const fotos = { id: 'peritus-fotos', name: 'peritus-fotos', public: false, file_size_limit: 10485760, allowed_mime_types: ['image/jpeg', 'image/png', 'image/webp'] };
const laudos = { id: 'peritus-laudos', name: 'peritus-laudos', public: false, file_size_limit: 26214400, allowed_mime_types: ['application/pdf', 'application/json'] };
function executar(args, fetch, env = { SUPABASE_URL: 'https://projeto.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_simulada' }) {
  return vm.runInNewContext(`(async () => { ${source}\n})()`, {
    process: { argv: ['node', 'script', ...args], env }, fetch, URL, AbortSignal,
    console: { log() {} },
  });
}

test('configuração ausente interrompe antes de qualquer requisição', async () => {
  await assert.rejects(executar(['--create'], () => assert.fail('rede inesperada'), {}), /Configure SUPABASE_URL/);
});

test('conferência é somente leitura e aceita apenas os dois buckets privados esperados', async () => {
  let chamadas = 0;
  await executar(['--check'], async (url, init) => {
    assert.equal(init.method, undefined); chamadas++;
    return Response.json(url.endsWith('peritus-fotos') ? fotos : laudos);
  });
  assert.equal(chamadas, 2);
});

test('criação prepara somente buckets ausentes e verifica sua configuração após criar', async () => {
  const existentes = new Map(), requests = [];
  await executar(['--create'], async (url, init) => {
    requests.push(init.method || 'GET');
    if (init.method === 'POST') {
      const bucket = JSON.parse(init.body);
      assert.equal(bucket.public, false); existentes.set(bucket.id, bucket);
      return Response.json({ name: bucket.id });
    }
    const id = url.split('/').at(-1);
    return existentes.has(id) ? Response.json(existentes.get(id)) : new Response('', { status: 404 });
  });
  assert.equal(requests.join(','), 'GET,POST,GET,GET,POST,GET');
});

test('criação reconhece resposta legada 400 para bucket ausente', async () => {
  const existentes = new Map(), requests = [];
  await executar(['--create'], async (url, init) => {
    requests.push(init.method || 'GET');
    if (init.method === 'POST') {
      const bucket = JSON.parse(init.body);
      existentes.set(bucket.id, bucket);
      return Response.json({ name: bucket.id });
    }
    const id = url.split('/').at(-1);
    return existentes.has(id)
      ? Response.json(existentes.get(id))
      : Response.json({ statusCode: '404', error: 'Bucket not found', message: 'Bucket not found' }, { status: 400 });
  });
  assert.equal(requests.join(','), 'GET,POST,GET,GET,POST,GET');
});

test('bucket existente público ou divergente não é alterado silenciosamente', async () => {
  const metodos = [];
  await assert.rejects(executar(['--create'], async (_, init) => {
    metodos.push(init.method || 'GET'); return Response.json({ ...fotos, public: true });
  }), /divergente/);
  assert.equal(metodos.join(','), 'GET');
});
