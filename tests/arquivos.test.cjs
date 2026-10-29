const { test } = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const carregar = require('./helpers/carregar.cjs');
const sharp = require('sharp');
const env = { SUPABASE_URL: 'https://projeto.supabase.co', SUPABASE_SECRET_KEY: 'sb_secret_simulada' };

function storage(fetch, ambiente = env) {
  return carregar('src/lib/arquivos/storage.ts', { fetch }, ambiente);
}

test('referências rejeitam caminhos ambíguos e URLs externas', () => {
  const s = storage();
  for (const chave of ['../arquivo', 'a/../b', 'a//b', '/a', 'a/', 'a\\b', 'a/%2e%2e/b', '', 'https://externo/arquivo']) {
    assert.throws(() => s.validarChave(chave));
  }
  assert.equal(s.interpretarReferencia('https://externo/arquivo'), null);
  assert.equal(s.referenciaArquivo('fotos', 'vistorias/v1/foto.webp'), '/api/arquivos/fotos/vistorias/v1/foto.webp');
});

test('sem configuração de servidor, upload falha sem acessar rede', async () => {
  let chamadas = 0;
  const s = storage(async () => { chamadas++; }, {});
  await assert.rejects(s.gravarArquivo('fotos', 'a.webp', Buffer.from('foto'), 'image/webp'), /não configurado/);
  assert.equal(chamadas, 0);
});

test('upload usa objeto privado sem sobrescrita; chave secreta não vira JWT', async () => {
  const requests = [];
  const s = storage(async (url, init) => { requests.push({ url, init }); return new Response('{}'); });
  await s.gravarArquivo('laudos', 'laudos/l1/hash.pdf', Buffer.from('%PDF-fake'), 'application/pdf');
  assert.match(requests[0].url, /\/object\/peritus-laudos\/laudos\/l1\/hash.pdf$/);
  assert.equal(requests[0].init.headers['x-upsert'], 'false');
  assert.equal(requests[0].init.headers.apikey, env.SUPABASE_SECRET_KEY);
  assert.equal(requests[0].init.headers.Authorization, undefined);
  assert.equal(requests[0].init.redirect, 'error');
});

test('download usa endpoint autenticado; erro do provedor não divulga corpo', async () => {
  let destino;
  const s = storage(async (url) => { destino = url; return new Response('foto', { headers: { 'Content-Type': 'image/webp' } }); });
  assert.equal((await s.lerArquivo('fotos', 'v1/foto.webp')).bytes.toString(), 'foto');
  assert.match(destino, /object\/authenticated\/peritus-fotos\//);
  const falha = storage(async () => new Response('segredo-que-nao-pode-vazar', { status: 403 }));
  await assert.rejects(falha.lerArquivo('fotos', 'v1/foto.webp'), (e) => /HTTP 403/.test(e.message) && !e.message.includes('segredo-que'));
});

test('limpeza de fotos nunca remove PDFs preservados', async () => {
  let chamadas = 0;
  const s = storage(async () => { chamadas++; return new Response('{}'); });
  await s.removerFoto('/api/arquivos/laudos/laudos/l1/hash.pdf');
  assert.equal(chamadas, 0);
  await s.removerFoto('/api/arquivos/fotos/vistorias/v1/foto.webp');
  assert.equal(chamadas, 1);
});

test('fotos preservam bytes originais e são limpas se a gravação no banco falhar', async () => {
  const eventos = [];
  const fotos = carregar('src/lib/arquivos/fotos.ts', {
    sharp,
    './storage': {
      validarChave: storage().validarChave,
      gravarArquivo: async (categoria, chave, bytes, tipo) => {
        assert.equal(categoria, 'fotos'); assert.equal(tipo, 'image/png');
        assert.equal((await sharp(bytes).metadata()).format, 'png');
        assert.match(chave, /-[a-f0-9]{64}\.png$/);
        assert.equal(createHash('sha256').update(bytes).digest('hex'), chave.match(/-([a-f0-9]{64})\.png$/)[1]);
        eventos.push('upload'); return '/api/arquivos/fotos/vistorias/v1/foto.webp';
      },
      removerFoto: async () => eventos.push('limpeza'),
    },
  });
  const bytes = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#f00' } }).png().toBuffer();
  const arquivo = new File([bytes], 'foto.png', { type: 'image/png' });
  await assert.rejects(fotos.salvarFotoPrivada(arquivo, 'vistorias/v1', async () => { eventos.push('banco'); throw new Error('banco indisponível'); }), /banco indisponível/);
  assert.equal(eventos.join(','), 'upload,banco,limpeza');
  await assert.rejects(fotos.gravarFotoPrivada(new File(['conteúdo falso'], 'foto.jpg', { type: 'image/jpeg' }), 'vistorias/v1'));
  assert.equal(eventos.length, 3);
});

test('arquivo preservado inclui SHA-256 e metadados de emissão; adulteração é recusada', async () => {
  const gravados = [];
  const pdf = Buffer.from('%PDF-1.7\nconteudo-original');
  const hash = createHash('sha256').update(pdf).digest('hex');
  const s = storage();
  let adulterado = false;
  const arquivo = carregar('src/lib/laudos/arquivoPreservado.ts', {
    '@/lib/arquivos/storage': {
      interpretarReferencia: s.interpretarReferencia,
      gravarArquivo: async (categoria, chave, bytes, tipo) => { gravados.push({ categoria, chave, bytes, tipo }); return s.referenciaArquivo(categoria, chave); },
      lerArquivo: async () => ({ bytes: adulterado ? Buffer.from('%PDF-1.7\nadulterado') : pdf }),
    },
  });
  const ref = await arquivo.preservarPdf(pdf, { laudoId: 'l1', avaliacaoId: 'a1', usuarioId: 'u1', dataEmissao: new Date() });
  assert.ok(ref.endsWith(`${hash}.pdf`));
  assert.equal(gravados.length, 2);
  assert.equal(JSON.parse(gravados[1].bytes.toString()).sha256, hash);
  assert.equal((await arquivo.lerPdfPreservado(ref)).toString(), pdf.toString());
  adulterado = true;
  await assert.rejects(arquivo.lerPdfPreservado(ref), /integridade/);
});

function emissao({ falhaUpload = false, status = 'RASCUNHO', arquivoUrl = null, atualizado = 1 } = {}) {
  const eventos = [];
  const registro = { id: 'l1', avaliacaoId: 'a1', status, arquivoUrl, atualizadoEm: new Date(), dataEmissao: null };
  const servico = carregar('src/lib/laudos/emitirLaudoPreservado.ts', {
    '@/lib/arquivos/origemServidor': { obterOrigemServidor: () => 'https://peritus-ai.netlify.app' },
    'next/headers': { cookies: async () => ({ get: () => ({ value: 'a'.repeat(64) }) }) },
    '@/lib/prisma': { prisma: {
      laudo: { findUnique: async () => registro },
      $transaction: async (callback) => callback({
        $queryRaw: async () => [],
        laudo: { updateMany: async ({ where, data }) => {
          assert.equal(where.status, 'RASCUNHO'); assert.equal(data.status, 'CONCLUIDO');
          eventos.push('concluir'); return { count: atualizado };
        } },
        avaliacao: { update: async () => eventos.push('avaliacao') },
      }),
    } },
    './validarEmissaoLaudo': { obterPendenciasEmissaoLaudo: async () => [] },
    '@/lib/pdf/gerarLaudoPdf': { gerarLaudoPdf: async (params) => {
      assert.equal(params.laudoId, 'l1'); assert.equal(params.modo, 'final'); eventos.push('pdf'); return Buffer.from('%PDF-original');
    } },
    './arquivoPreservado': { preservarPdf: async () => {
      eventos.push('preservar'); if (falhaUpload) throw new Error('storage indisponível'); return '/api/arquivos/laudos/laudos/l1/hash.pdf';
    } },
  }, { APP_URL: 'https://peritus-ai.netlify.app', NODE_ENV: 'production' });
  return { servico, eventos };
}

test('emissão só conclui após preservar PDF; falha de upload mantém rascunho', async () => {
  const ok = emissao();
  await ok.servico.emitirLaudoPreservado('l1', 'u1');
  assert.equal(ok.eventos.join(','), 'pdf,preservar,concluir,avaliacao');
  const falha = emissao({ falhaUpload: true });
  await assert.rejects(falha.servico.emitirLaudoPreservado('l1', 'u1'), /storage indisponível/);
  assert.equal(falha.eventos.join(','), 'pdf,preservar');
});

test('emissão repetida não sobrescreve PDF; emissão legada exige nova versão', async () => {
  const ok = emissao({ status: 'CONCLUIDO', arquivoUrl: '/api/arquivos/laudos/laudos/l1/hash.pdf' });
  await ok.servico.emitirLaudoPreservado('l1', 'u1'); assert.equal(ok.eventos.length, 0);
  const legado = emissao({ status: 'CONCLUIDO' });
  await assert.rejects(legado.servico.emitirLaudoPreservado('l1', 'u1'), /nova versão/);
  assert.equal(legado.eventos.length, 0);
});

test('alteração concorrente impede concluir a avaliação com PDF de outra versão', async () => {
  const caso = emissao({ atualizado: 0 });
  await assert.rejects(caso.servico.emitirLaudoPreservado('l1', 'u1'), /alterado durante/);
  assert.equal(caso.eventos.includes('avaliacao'), false);
});

test('download final usa somente o arquivo preservado, sem gerar novamente', async () => {
  let geracoes = 0;
  const route = carregar('src/app/api/laudo/[id]/pdf/route.ts', {
    '@/lib/arquivos/origemServidor': { obterOrigemServidor: () => { throw new Error('download final não usa origem'); } },
    '@/lib/auth': { obterUsuarioSessao: async () => ({ id: 'u1' }) },
    '@/lib/prisma': { prisma: { avaliacao: { findUnique: async () => ({ id: 'a1', codigo: 'AVL1', laudos: [{ id: 'l1', status: 'CONCLUIDO', arquivoUrl: '/api/arquivos/laudos/laudos/l1/hash.pdf' }] }) } } },
    '@/lib/pdf/gerarLaudoPdf': { gerarLaudoPdf: async () => { geracoes++; throw new Error('não deve regenerar'); } },
    '@/lib/laudos/arquivoPreservado': { lerPdfPreservado: async () => Buffer.from('%PDF-original') },
  });
  const response = await route.GET({ nextUrl: new URL('https://peritus-ai.netlify.app/api/laudo/a1/pdf?modo=final') }, { params: Promise.resolve({ id: 'a1' }) });
  assert.equal(response.status, 200); assert.equal(await response.text(), '%PDF-original'); assert.equal(geracoes, 0);
});

test('arquivo privado exige vínculo no banco e recusa fotografia adulterada', async () => {
  const bytes = Buffer.from('bytes-da-foto-original');
  const sha = createHash('sha256').update(bytes).digest('hex');
  const chave = `vistorias/v1/uuid-${sha}.png`;
  let vinculado = false, adulterado = false, downloads = 0;
  const s = storage();
  const route = carregar('src/app/api/arquivos/[...caminho]/route.ts', {
    '@/lib/auth': { obterUsuarioSessao: async () => ({ id: 'u1' }) },
    '@/lib/prisma': { prisma: { fotoImovel: { count: async () => 0 }, fotoVistoria: { count: async () => vinculado ? 1 : 0 } } },
    '@/lib/arquivos/storage': {
      validarChave: s.validarChave, referenciaArquivo: s.referenciaArquivo,
      lerArquivo: async () => { downloads++; return { bytes: adulterado ? Buffer.from('modificada') : bytes }; },
    },
    '@/lib/laudos/arquivoPreservado': {},
  });
  const context = { params: Promise.resolve({ caminho: ['fotos', ...chave.split('/')] }) };
  assert.equal((await route.GET(new Request('https://peritus-ai.netlify.app'), context)).status, 404);
  assert.equal(downloads, 0);
  vinculado = true;
  const ok = await route.GET(new Request('https://peritus-ai.netlify.app'), context);
  assert.equal(ok.status, 200); assert.equal(ok.headers.get('content-type'), 'image/png');
  assert.equal(ok.headers.get('cache-control'), 'private, no-store');
  adulterado = true;
  assert.equal((await route.GET(new Request('https://peritus-ai.netlify.app'), context)).status, 500);
});

test('retenção pula laudos emitidos e exclusão definitiva os preserva', async () => {
  let filtro, exclusoes = 0, bloqueios = 0;
  const servico = carregar('src/lib/retencao/servico.ts', {
    '@/lib/retencao/config': { calcularExclusaoDefinitiva: () => new Date() },
    '@/lib/arquivos/fotos': { removerArquivoFoto: async () => assert.fail('não deve apagar fotos de acervo') },
    '@/lib/prisma': { prisma: {
      avaliacao: { updateMany: async ({ where }) => { filtro = where; return { count: 0 }; } },
      $transaction: async (callback) => callback({
        $queryRaw: async () => { bloqueios++; },
        avaliacao: { findUnique: async () => ({ id: 'a1', vistorias: [] }), delete: async () => { exclusoes++; } },
        laudo: { count: async () => 1, deleteMany: async () => { exclusoes++; } },
      }),
    } },
  });
  await servico.enviarExpiradosParaLixeira();
  assert.equal(filtro.status.not, 'CONCLUIDA');
  assert.equal(filtro.laudos.none.OR[0].status, 'CONCLUIDO');
  await assert.rejects(servico.excluirAvaliacaoDefinitivamente('a1'), /preservado no acervo/);
  assert.equal(exclusoes, 0); assert.equal(bloqueios, 1);
});

test('a origem do PDF é configuração do servidor, nunca um host informado pelo visitante', () => {
  const semConfig = carregar('src/lib/arquivos/origemServidor.ts');
  assert.throws(() => semConfig.obterOrigemServidor(), /Configure APP_URL/);
  const invalida = carregar('src/lib/arquivos/origemServidor.ts', {}, { APP_URL: 'http://site-externo.test', NODE_ENV: 'production' });
  assert.throws(() => invalida.obterOrigemServidor(), /origem confiável/);
  const valida = carregar('src/lib/arquivos/origemServidor.ts', {}, { APP_URL: 'https://peritus-ai.netlify.app' });
  assert.equal(valida.obterOrigemServidor(), 'https://peritus-ai.netlify.app');
});
