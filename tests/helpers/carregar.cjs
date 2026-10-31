const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const root = path.resolve(__dirname, '../..');
module.exports = function carregar(file, deps = {}, env = {}) {
  const source = fs.readFileSync(path.join(root, file), 'utf8');
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true }, fileName: file,
  });
  const modulo = { exports: {} };
  const importar = (nome) => {
    if (Object.hasOwn(deps, nome)) return deps[nome];
    if (nome === 'server-only') return {};
    if (nome.startsWith('node:')) return require(nome);
    throw new Error(`Dependência não simulada: ${nome}`);
  };
  vm.runInNewContext(outputText, { module: modulo, exports: modulo.exports, require: importar,
    Response, Request, Headers, Buffer, URL, Uint8Array, AbortSignal, Date, console,
    fetch: deps.fetch || (() => { throw new Error('Rede não permitida nos testes'); }),
    process: { env },
  }, { filename: file });
  return modulo.exports;
};
