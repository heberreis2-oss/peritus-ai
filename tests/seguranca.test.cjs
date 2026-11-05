const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');

function caminhoPortavel(file) {
  return file.replace(/\\/g, '/');
}

function arquivos(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((item) =>
    item.isDirectory() ? arquivos(path.join(dir, item.name)) : [caminhoPortavel(path.join(dir, item.name))]);
}

test('seleção de arquivos funciona com caminhos do Windows e do Linux', () => {
  for (const separador of ['/', '\\']) {
    const arquivo = (...partes) => caminhoPortavel(partes.join(separador));
    assert.equal(arquivo('projeto', 'src', 'app', 'login', 'actions.ts').endsWith('/login/actions.ts'), true);
    assert.equal(arquivo('projeto', 'src', 'app', 'login', 'page.tsx').endsWith('/login/page.tsx'), true);
    assert.equal(arquivo('projeto', 'src', 'app', 'api', 'retencao', 'route.ts').includes('/retencao/'), true);
    assert.equal(arquivo('projeto', 'src', 'app', 'api', 'arquivos', 'route.ts').endsWith('/route.ts'), true);
    assert.equal(/\/(page|layout)\.tsx$/.test(arquivo('projeto', 'src', 'app', 'page.tsx')), true);
  }
});

// Executa o código real com dependências simuladas: nenhum banco, rede ou build.
function carregar(file, dependencias = {}, env = {}) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
    fileName: file,
  });
  const modulo = { exports: {} };
  const importar = (nome) => {
    if (Object.hasOwn(dependencias, nome)) return dependencias[nome];
    if (nome.startsWith('node:')) return require(nome);
    // Qualquer uso inesperado de dependência externa falha, sem acessar serviços.
    return new Proxy({}, { get(_, key) {
      if (key === '__esModule') return false;
      throw new Error(`Dependência não simulada: ${nome}.${String(key)}`);
    } });
  };
  vm.runInNewContext(outputText, { module: modulo, exports: modulo.exports, require: importar,
    Response, Buffer, console, process: { env } }, { filename: file });
  return modulo.exports;
}

function sessaoSimulada(token, sessao) {
  const consultas = [];
  const auth = carregar('src/lib/auth.ts', {
    'next/headers': { cookies: async () => ({
      get: () => token === undefined ? undefined : { value: token },
      delete: () => assert.fail('Leitura de sessão não deve apagar cookies'),
      set: () => assert.fail('Leitura de sessão não deve gravar cookies'),
    }) },
    'next/navigation': { redirect: (destino) => { throw new Error(`REDIRECT:${destino}`); } },
    '@/lib/prisma': { prisma: { sessao: {
      findUnique: async (query) => { consultas.push(query); return sessao; },
      delete: () => assert.fail('Leitura não deve excluir sessão'),
      deleteMany: () => assert.fail('Leitura não deve excluir sessões'),
    } } },
  });
  return { auth, consultas };
}
const tokenValido = 'a'.repeat(64);
const usuario = { id: 'u1', nome: 'Perito', email: 'perito@example.test', ativo: true };
const sessaoValida = { id: 's1', expiraEm: new Date(Date.now() + 60000), usuario };

test('cookie ausente ou malformado não consulta o banco', async () => {
  for (const token of [undefined, '', 'qualquer-cookie', 'a'.repeat(63), 'g'.repeat(64)]) {
    const { auth, consultas } = sessaoSimulada(token, sessaoValida);
    assert.equal(await auth.obterUsuarioSessao(), null);
    assert.equal(consultas.length, 0);
  }
});

test('sessão inexistente, expirada ou de usuário desativado é recusada sem mutações', async () => {
  for (const sessao of [null, { ...sessaoValida, expiraEm: new Date(0) },
    { ...sessaoValida, usuario: { ...usuario, ativo: false } }]) {
    const { auth } = sessaoSimulada(tokenValido, sessao);
    assert.equal(await auth.obterUsuarioSessao(), null);
    await assert.rejects(auth.exigirSessaoPagina(), /REDIRECT:\/login/);
  }
});

test('sessão válida usa hash do token e retorna somente identificação pública', async () => {
  const { auth, consultas } = sessaoSimulada(tokenValido, sessaoValida);
  const resultado = await auth.exigirSessaoPagina();
  assert.equal(JSON.stringify(resultado), JSON.stringify({ id: usuario.id, nome: usuario.nome, email: usuario.email }));
  assert.equal(consultas[0].where.tokenHash, createHash('sha256').update(tokenValido).digest('hex'));
});

test('operações antes desprotegidas recusam acesso antes de usar dados do formulário ou banco', async () => {
  for (const [file, nomes] of [
    ['src/actions/cliente.ts', ['criarCliente', 'editarCliente']],
    ['src/actions/imovel.ts', ['criarImovel', 'atualizarImovel']],
    ['src/app/clientes/actions.ts', ['excluirCliente']],
  ]) {
    const actions = carregar(file, {
      '@/lib/auth': { obterUsuarioSessao: async () => null },
      '@/lib/prisma': {}, '@/lib/validations/cliente': {}, '@/lib/validations/imovel': {},
      '@/generated/prisma/client': { TipoImovel: { CASA: 'CASA' } },
      'next/cache': {}, 'next/navigation': {}, 'zod': require('zod'),
    });
    for (const nome of nomes) await assert.rejects(actions[nome](), /Usuário não autenticado/);
  }
});

test('todos os endpoints de usuário retornam 401 sem consultar dados ou serviços', async () => {
  const files = arquivos(path.join(root, 'src/app')).filter((p) => p.endsWith('/route.ts') && !p.includes('/retencao/'));
  assert.ok(files.length > 0, 'Nenhum endpoint foi encontrado para testar');
  for (const file of files) {
    const route = carregar(path.relative(root, file), {
      '@/lib/auth': { obterUsuarioSessao: async () => null },
      '@/lib/prisma': {}, '@/lib/pdf/gerarLaudoPdf': {},
      'next/server': { NextResponse: Response },
      'crypto': require('node:crypto'), 'fs/promises': {}, 'path': path, 'sharp': {},
    });
    for (const method of ['GET', 'POST', 'PATCH', 'DELETE']) if (route[method]) {
      const result = await route[method](undefined, { params: Promise.resolve({}) });
      assert.equal(result.status, 401, `${file}:${method}`);
    }
  }
});

test('todas as páginas privadas e ações inline exigem sessão antes do trabalho', () => {
  const paginasPublicas = ['/login/page.tsx', '/esqueci-senha/page.tsx', '/redefinir-senha/page.tsx'];
  const files = arquivos(path.join(root, 'src/app')).filter((p) =>
    p.endsWith('/page.tsx') && !paginasPublicas.some((pagina) => p.endsWith(pagina)));
  assert.ok(files.length > 0, 'Nenhuma página privada foi encontrada para testar');
  for (const file of files) {
    const ast = ts.createSourceFile(file, fs.readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    function visitar(node) {
      if (ts.isFunctionDeclaration(node) && node.modifiers?.some((m) => m.kind === ts.SyntaxKind.DefaultKeyword)) {
        assert.match(node.body.statements[0].getText(ast), /^await exigirSessaoPagina\(\)/, file);
      }
      if (ts.isBlock(node) && node.statements[0]?.getText(ast) === '"use server";') {
        assert.match(node.statements[1].getText(ast), /^await exigirSessaoPagina\(\)/, `Ação inline: ${file}`);
      }
      ts.forEachChild(node, visitar);
    }
    visitar(ast);
  }
});

test('renderização não importa rotinas de retenção destrutivas', () => {
  for (const file of arquivos(path.join(root, 'src/app')).filter((p) => /\/(page|layout)\.tsx$/.test(p))) {
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /processarRetencao|enviarExpiradosParaLixeira|removerLixeiraExpirada/, file);
  }
});

test('funções exportadas de módulos use server exigem sessão antes de qualquer consulta', () => {
  const acoesPublicas = ['/login/actions.ts', '/esqueci-senha/actions.ts', '/redefinir-senha/actions.ts'];
  for (const file of arquivos(path.join(root, 'src')).filter((p) =>
    p.endsWith('.ts') && !acoesPublicas.some((acao) => p.endsWith(acao)))) {
    const source = fs.readFileSync(file, 'utf8');
    if (!source.startsWith('"use server";')) continue;
    const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
    for (const node of ast.statements) {
      if (ts.isFunctionDeclaration(node) && node.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
        assert.match(node.body.statements[0].getText(ast), /^(?:const usuario = )?await exigir(UsuarioAutenticado|SessaoPagina)\(\)/, `${file}:${node.name.text}`);
      }
    }
  }
});

test('recuperação de senha usa token aleatório, hash, expiração e uso único', () => {
  const solicitar = fs.readFileSync(path.join(root, 'src/app/esqueci-senha/actions.ts'), 'utf8');
  const redefinir = fs.readFileSync(path.join(root, 'src/app/redefinir-senha/actions.ts'), 'utf8');
  assert.match(solicitar, /randomBytes\(32\)/);
  assert.match(solicitar, /createHash\("sha256"\)/);
  assert.match(solicitar, /30 \* 60_000/);
  assert.match(redefinir, /usadoEm: null/);
  assert.match(redefinir, /expiraEm: \{ gt: agora \}/);
  assert.match(redefinir, /sessao\.deleteMany/);
});

test('cron continua autenticado por Bearer e não executa com credenciais incorretas', async () => {
  let execucoes = 0;
  const rota = carregar('src/app/api/retencao/route.ts', {
    '@/lib/retencao/servico': { processarRetencao: async () => { execucoes++; } },
  });
  const result = await rota.POST({ headers: new Headers() });
  assert.equal(result.status, 503);
  assert.equal(execucoes, 0);
  const protegida = carregar('src/app/api/retencao/route.ts', {
    '@/lib/retencao/servico': { processarRetencao: async () => { execucoes++; return {}; } },
  }, { RETENCAO_CRON_SECRET: 'segredo-simulado' });
  for (const authorization of ['', 'Bearer incorreto']) {
    assert.equal((await protegida.POST({ headers: new Headers({ authorization }) })).status, 401);
  }
  assert.equal(execucoes, 0);
  assert.equal((await protegida.POST({ headers: new Headers({ authorization: 'Bearer segredo-simulado' }) })).status, 200);
  assert.equal(execucoes, 1);
});

test('função agendada chama somente o endpoint autenticado de retenção', () => {
  const funcao = fs.readFileSync(path.join(root, 'netlify/functions/retencao-agendada.mjs'), 'utf8');
  const config = fs.readFileSync(path.join(root, 'netlify.toml'), 'utf8');
  assert.match(config, /\[functions\."retencao-agendada"\]\s+schedule = "@daily"/);
  assert.match(funcao, /process\.env\.APP_URL/);
  assert.match(funcao, /process\.env\.RETENCAO_CRON_SECRET/);
  assert.match(funcao, /authorization: `Bearer \$\{segredo\}`/);
  assert.match(funcao, /method: "POST"/);
});

test('catálogo público oferece somente métodos com fluxo completo', () => {
  const metodos = fs.readFileSync(path.join(root, 'src/lib/avaliacoes/metodosPermitidos.ts'), 'utf8');
  assert.match(metodos, /metodosComFluxoCompleto/);
  assert.match(metodos, /\.filter\(\(metodo\) =>\s*metodosComFluxoCompleto\.has\(metodo\.value\)/);
});
