const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { PDFDocument } = require('pdf-lib');
const carregar = require('./helpers/carregar.cjs');

const root = path.resolve(__dirname, '..');

test('registro automático de coleta gera PDF válido mesmo com texto externo incomum', async () => {
  const modulo = carregar('src/lib/ia/pesquisaAmostras/registroColetaPdf.ts', {
    'pdf-lib': require('pdf-lib'),
  });
  const bytes = await modulo.gerarRegistroColetaPdf({
    titulo: 'Casa com piscina 🏠',
    fonte: 'Portal de imóveis',
    url: 'https://example.test/anuncio/123',
    dataColeta: '01/11/2026',
    areaConstruida: 120,
    valorOferta: 850000,
  });
  assert.equal(Buffer.from(bytes).subarray(0, 5).toString('ascii'), '%PDF-');
  const pdf = await PDFDocument.load(bytes);
  assert.ok(pdf.getPageCount() >= 1);
});

test('importação da IA vincula evidência, hash e áreas à amostra criada', () => {
  const action = fs.readFileSync(path.join(root, 'src/actions/amostraMercado.ts'), 'utf8');
  const client = fs.readFileSync(path.join(root, 'src/app/avaliacoes/[id]/pesquisas/[pesquisaId]/amostras/ia/ResultadosAmostrasIa.tsx'), 'utf8');

  assert.match(action, /new URL\(amostra\.link/);
  assert.match(action, /evidenciasFonte:\s*\{\s*create:/);
  assert.match(action, /hashSha256/);
  assert.match(action, /areaTerreno: amostra\.areaTerreno/);
  assert.match(action, /areaConstruida: amostra\.areaConstruida/);
  assert.match(action, /normalizarTipoImovelIa/);
  assert.match(client, /titulo: amostra\.titulo/);
  assert.match(client, /observacoesFonte: amostra\.observacoesFonte/);
});
