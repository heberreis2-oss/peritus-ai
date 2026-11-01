const { test } = require('node:test');
const assert = require('node:assert/strict');
const carregar = require('./helpers/carregar.cjs');
const estatistica = carregar('src/lib/calculos/estatistica.ts');
const saneamento = carregar('src/lib/calculos/saneamento.ts', { '@/lib/calculos/estatistica': estatistica });
const analise = carregar('src/lib/calculos/analiseMercado.ts', {
  '@/lib/calculos/estatistica': estatistica, '@/lib/calculos/saneamento': saneamento,
});
const determinacao = carregar('src/lib/calculos/determinacaoValor.ts');
const conclusao = carregar('src/lib/calculos/conclusaoAvaliacao.ts', {
  '@/lib/calculos/analiseMercado': analise, '@/lib/calculos/determinacaoValor': determinacao,
});
const valores = {
  abaixo: [50, 50, 100, 100, 100, 100, 100, 100, 150, 150],
  limite: [50, 50, 50, 100, 100, 100, 100, 150, 150, 150],
  acima: [50, 50, 50, 50, 100, 100, 150, 150, 150, 150],
};
const amostras = (v) => v.map((valorHomogeneizado, i) => ({ id: `s${i}`, valorHomogeneizado }));
const tratar = (v) => saneamento.sanearAmostrasIntervaloPercentual(v.map((valor, i) => ({ id: `s${i}`, valor })));

test('mantém o intervalo de ±20%, incluindo valores exatamente nos limites', () => {
  const r = tratar([80, 100, 120]);
  assert.equal(r.limiteInferior, 80); assert.equal(r.limiteSuperior, 120);
  assert.equal(r.quantidadeExcluida, 0); assert.equal(r.valorUnitarioAdotado, 100);
});

test('exclusão abaixo de 60% mantém a conclusão disponível', () => {
  const r = tratar(valores.abaixo);
  assert.equal(r.percentualExcluido, 40); assert.equal(r.necessitaNovaColeta, false);
  assert.equal(r.valorUnitarioAdotado, 100); assert.equal(r.motivoBloqueio, null);
});

test('exatamente 60% não aciona a regra de mais de 60%', () => {
  const r = tratar(valores.limite);
  assert.equal(r.percentualExcluido, 60); assert.equal(r.quantidadeFinal, 4);
  assert.equal(r.necessitaNovaColeta, false); assert.equal(r.valorUnitarioAdotado, 100);
});

test('acima de 60% preserva o diagnóstico, mas não adota a média como valor', () => {
  const r = tratar(valores.acima);
  assert.equal(r.percentualExcluido, 80); assert.equal(r.necessitaNovaColeta, true);
  assert.equal(r.mediaFinal, 100); assert.equal(r.estatisticasSaneadas.media, 100);
  assert.equal(r.valorUnitarioAdotado, null); assert.match(r.motivoBloqueio, /nova coleta/);
});

test('não arredonda o percentual antes de decidir o bloqueio', () => {
  const r = tratar([...Array(3000).fill(50), ...Array(4000).fill(100), ...Array(3001).fill(150)]);
  assert.equal(r.quantidadeExcluida, 6001); assert.equal(r.quantidadeInicial, 10001);
  assert.equal(Math.round(r.percentualExcluido * 100) / 100, 60);
  assert.equal(r.necessitaNovaColeta, true);
});

test('amostras vazias não produzem NaN e exclusão total impede adoção', () => {
  const vazio = tratar([]);
  assert.equal(vazio.percentualExcluido, 0); assert.equal(vazio.valorUnitarioAdotado, null);
  const total = tratar([50, 150]);
  assert.equal(total.percentualExcluido, 100); assert.equal(total.necessitaNovaColeta, true);
  assert.equal(total.valorUnitarioAdotado, null);
});

test('valores inválidos e IDs duplicados não diluem a proporção excluída', () => {
  const base = amostras(valores.acima);
  const r = analise.analisarPesquisaMercado([...base, ...base, { id: 'nulo', valorHomogeneizado: null }, { id: 'zero', valorHomogeneizado: 0 }]);
  assert.equal(r.quantidadeInicial, 10); assert.equal(r.quantidadeExcluida, 8);
  assert.equal(r.percentualExcluido, 80); assert.equal(r.necessitaNovaColeta, true);
});

test('as duas entradas de análise compartilham o mesmo bloqueio', () => {
  const compat = carregar('src/lib/avaliacoes/comparativo/analiseMercado.ts', { '@/lib/calculos/analiseMercado': analise });
  assert.equal(compat.analisarPesquisaMercado, analise.analisarPesquisaMercado);
  assert.equal(compat.analisarPesquisaMercado(amostras(valores.acima)).valorUnitarioAdotado, null);
});

test('valor pretendido não permite concluir uma amostragem bloqueada', () => {
  const r = conclusao.concluirAvaliacao({ areaAvalianda: 100, amostras: amostras(valores.acima), valorPretendido: 10000 });
  assert.equal(r.determinacao.calculado, false); assert.equal(r.valorFinal, null);
  assert.match(r.conclusaoTextual, /nova coleta/);
  assert.equal(conclusao.concluirAvaliacao({ areaAvalianda: 100, amostras: amostras(valores.limite) }).valorFinal, 10000);
});

test('engine comparativo apresenta alerta crítico e nenhum valor adotável', () => {
  const engine = carregar('src/lib/avaliacoes/comparativo/engineComparativo.ts', { './analiseMercado': analise });
  const r = engine.executarEngineComparativo(amostras(valores.acima));
  assert.equal(r.valorUnitarioCalculado, null);
  assert.ok(r.alertas.some((a) => a.codigo === 'NOVA_COLETA_NECESSARIA' && a.severidade === 'critico'));
});

function dadosAvaliacao(metodo = 'Comparativo', finalidade = 'VENDA') {
  return {
    id: 'a1', finalidade, metodoAvaliacao: metodo, naturezaTrabalho: 'EXTRAJUDICIAL',
    valorAvaliado: 999999, responsavelTecnico: 'Perito', registroProfissional: 'registro-teste',
    cliente: { nome: 'Solicitante' },
    imovel: { tipo: 'TERRENO', logradouro: 'Rua Um', numero: '10', bairro: 'Centro', cidade: 'Cidade', estado: 'SC', matricula: '1.234', cartorioRegistro: 'Registro de Imóveis', titularDocumental: 'Titular', gravamesInformados: 'Sem gravames informados', descricao: 'Terreno urbano', areaTerreno: 100, areaConstruida: null, areaPrivativa: null },
    vistorias: [{ id: 'v1', dataRealizada: new Date(), infraestrutura: 'Infraestrutura urbana disponível', caracteristicasObservadas: 'Terreno plano', fotos: [{ id: 'f1', origemImagem: 'ORIGINAL' }], patologias: [] }],
    calculoValorLocativo: { pesquisaMercadoId: 'p1', areaAdotada: 100, valorUnitarioReferencia: 999, valorLocativoCalculado: 99900, valorAdotado: 99900 },
    calculoEvolutivo: { pesquisaMercadoId: 'p1', valorCalculado: 999999, valorAdotado: 999999 },
    calculoInvolutivo: { pesquisaMercadoId: 'p1', areaComercializavel: 100, valorUnitarioReferencia: 999, receitaGeralVendas: 99900, valorCalculado: 99999, valorAdotado: 99999 },
    calculoQuantificacaoCusto: { areaConstruida: 100, custoUnitario: 1000, custoReproducao: 100000, fatorDepreciacao: 1, valorCalculado: 100000, valorAdotado: 100000 },
  };
}
function validarEmissao(avaliacao, v = valores.acima) {
  const pesquisa = { id: 'p1', amostras: amostras(v).map((item, indice) => ({
    ...item, fonte: `Imobiliária ${indice + 1}`, situacaoFonte: 'OFERTA_ATIVA', dataVerificacaoFonte: new Date(), dataColeta: new Date(), endereco: `Rua ${indice + 1}`,
    cidade: 'Cidade', estado: 'SC', link: `https://imobiliaria.invalid/${indice + 1}`,
  })) };
  return carregar('src/lib/laudos/validarEmissaoLaudo.ts', {
    '@/lib/auth': { exigirSessaoPagina: async () => ({ id: 'u1' }) },
    '@/actions/pesquisaMercado': { obterPesquisaPrincipal: async () => pesquisa },
    '@/lib/avaliacoes/comparativo': analise, '@/lib/calculos/conclusaoAvaliacao': conclusao,
    '@/lib/prisma': { prisma: { avaliacao: { findUnique: async () => avaliacao }, pesquisaMercado: { findFirst: async () => pesquisa } } },
  });
}

test('emissão oficial exige os elementos mínimos do PTAM disponíveis no cadastro', async () => {
  const avaliacao = dadosAvaliacao();
  avaliacao.cliente = null;
  avaliacao.imovel = { ...avaliacao.imovel, numero: null, descricao: null };
  avaliacao.vistorias[0] = { ...avaliacao.vistorias[0], infraestrutura: null, caracteristicasObservadas: null, fotos: [] };
  const r = await validarEmissao(avaliacao, valores.limite).obterPendenciasEmissaoLaudo('a1');
  assert.ok(r.some((p) => /Solicitante/.test(p)));
  assert.ok(r.some((p) => /Endereço completo/.test(p)));
  assert.ok(r.some((p) => /Descrição detalhada/.test(p)));
  assert.ok(r.some((p) => /fotografia/.test(p)));
  assert.ok(r.some((p) => /Infraestrutura urbana/.test(p)));
  assert.ok(r.some((p) => /Características observadas/.test(p)));
});

test('emissão oficial bloqueia amostras sem rastreabilidade ou com marcador de teste', async () => {
  const modulo = validarEmissao(dadosAvaliacao(), valores.limite);
  const original = await modulo.obterPendenciasEmissaoLaudo('a1');
  assert.equal(original.some((p) => /sem fonte/.test(p)), false);
  assert.equal(original.some((p) => /dados de teste/.test(p)), false);

  function validarPesquisa(amostrasPesquisa) {
    const pesquisa = { id: 'p1', amostras: amostrasPesquisa };
    return carregar('src/lib/laudos/validarEmissaoLaudo.ts', {
      '@/lib/auth': { exigirSessaoPagina: async () => ({ id: 'u1' }) },
      '@/actions/pesquisaMercado': { obterPesquisaPrincipal: async () => pesquisa },
      '@/lib/avaliacoes/comparativo': analise, '@/lib/calculos/conclusaoAvaliacao': conclusao,
      '@/lib/prisma': { prisma: { avaliacao: { findUnique: async () => dadosAvaliacao() }, pesquisaMercado: { findFirst: async () => pesquisa } } },
    });
  }

  const incompleta = amostras(valores.limite).map((item) => ({ ...item, fonte: null, situacaoFonte: null, dataVerificacaoFonte: null, dataColeta: null, endereco: null, cidade: null, estado: null, link: null }));
  const pendenciasIncompleta = await validarPesquisa(incompleta).obterPendenciasEmissaoLaudo('a1');
  assert.ok(pendenciasIncompleta.some((p) => /sem fonte/.test(p)));

  const teste = incompleta.map((item, indice) => ({ ...item, fonte: `Fonte ${indice}`, situacaoFonte: 'OFERTA_ATIVA', dataVerificacaoFonte: new Date(), dataColeta: new Date(), endereco: indice === 0 ? 'Imóvel de homologação' : `Rua ${indice}`, cidade: 'Cidade', estado: 'SC' }));
  const pendenciasTeste = await validarPesquisa(teste).obterPendenciasEmissaoLaudo('a1');
  assert.ok(pendenciasTeste.some((p) => /dados de teste/.test(p)));
});

test('emissão oficial não aceita anúncio indisponível como comparável atual', async () => {
  const pesquisa = { id: 'p1', amostras: amostras(valores.limite).map((item, indice) => ({
    ...item, fonte: `Fonte ${indice}`, situacaoFonte: indice === 0 ? 'INDISPONIVEL' : 'OFERTA_ATIVA',
    dataVerificacaoFonte: new Date(), dataColeta: new Date(), endereco: `Rua ${indice}`,
    cidade: 'Cidade', estado: 'SC', link: `https://fonte.invalid/${indice}`,
  })) };
  const modulo = carregar('src/lib/laudos/validarEmissaoLaudo.ts', {
    '@/lib/auth': { exigirSessaoPagina: async () => ({ id: 'u1' }) },
    '@/actions/pesquisaMercado': { obterPesquisaPrincipal: async () => pesquisa },
    '@/lib/avaliacoes/comparativo': analise, '@/lib/calculos/conclusaoAvaliacao': conclusao,
    '@/lib/prisma': { prisma: { avaliacao: { findUnique: async () => dadosAvaliacao() }, pesquisaMercado: { findFirst: async () => pesquisa } } },
  });
  const pendencias = await modulo.obterPendenciasEmissaoLaudo('a1');
  assert.ok(pendencias.some((p) => /indisponíveis/.test(p)));
});

test('imagem tratada exige ao menos um original preservado', async () => {
  const avaliacao = dadosAvaliacao();
  avaliacao.vistorias[0].fotos = [{ id: 'f1', origemImagem: 'TRATADA_IA' }];
  const pendencias = await validarEmissao(avaliacao, valores.limite).obterPendenciasEmissaoLaudo('a1');
  assert.ok(pendencias.some((p) => /nenhum registro original/.test(p)));
});

test('valor positivo já salvo não libera emissão pelo comparativo', async () => {
  const r = await validarEmissao(dadosAvaliacao()).obterPendenciasEmissaoLaudo('a1');
  assert.ok(r.some((p) => /nova coleta/.test(p)));
  const limite = await validarEmissao(dadosAvaliacao(), valores.limite).obterPendenciasEmissaoLaudo('a1');
  assert.equal(limite.some((p) => /nova coleta/.test(p)), false);
});

test('valor locativo salvo não contorna o bloqueio da pesquisa', async () => {
  const r = await validarEmissao(dadosAvaliacao('Comparativo', 'LOCACAO')).obterPendenciasEmissaoLaudo('a1');
  assert.ok(r.some((p) => /nova coleta/.test(p)));
});

test('pesquisas vinculadas aos métodos evolutivo e involutivo são reavaliadas', async () => {
  for (const metodo of ['Evolutivo', 'Involutivo']) {
    const r = await validarEmissao(dadosAvaliacao(metodo)).obterPendenciasEmissaoLaudo('a1');
    assert.ok(r.some((p) => /nova coleta/.test(p)), metodo);
  }
  const custo = await validarEmissao(dadosAvaliacao('Quantificacao do custo')).obterPendenciasEmissaoLaudo('a1');
  assert.equal(custo.some((p) => /nova coleta/.test(p)), false);
});

test('salvar resultado legado recusa a conclusão antes de gravar no banco', async () => {
  let gravacoes = 0;
  const action = carregar('src/actions/resultadoAvaliacao.ts', {
    '@/lib/auth': { obterUsuarioSessao: async () => ({ id: 'u1' }) },
    '@/lib/calculos/conclusaoAvaliacao': conclusao,
    '@/lib/prisma': { prisma: { avaliacao: { findUnique: async () => ({ ...dadosAvaliacao(), pesquisas: [{ amostras: amostras(valores.acima) }] }), update: async () => { gravacoes++; } } } },
    'next/cache': { revalidatePath: () => assert.fail('não deve revalidar após bloqueio') },
  });
  const r = await action.salvarResultadoAvaliacao('a1');
  assert.equal(r.sucesso, false); assert.match(r.mensagem, /nova coleta/); assert.equal(gravacoes, 0);
});

test('referência locativa digitada manualmente também exige pesquisa representativa', async () => {
  let gravacoes = 0;
  const action = carregar('src/app/avaliacoes/[id]/valor-locativo/actions.ts', {
    '@/lib/calculos/analiseMercado': analise, '@/lib/calculos/valorLocativo': {},
    '@/lib/auth': { obterUsuarioSessao: async () => ({ id: 'u1' }) },
    '@/lib/prisma': { prisma: {
      avaliacao: { findUnique: async () => dadosAvaliacao('Comparativo', 'LOCACAO') },
      pesquisaMercado: { findFirst: async () => ({ id: 'p1', finalidade: 'LOCACAO', status: 'CONCLUIDA', _count: { amostras: 10 }, amostras: amostras(valores.acima) }) },
      $transaction: async () => { gravacoes++; },
    } }, 'next/cache': {}, 'next/navigation': {},
  });
  const form = new FormData();
  for (const [key, value] of Object.entries({ pesquisaMercadoId: 'p1', areaAdotada: '100', valorUnitarioReferencia: '999', valorAdotado: '99900' })) form.set(key, value);
  const r = await action.salvarValorLocativo('a1', {}, form);
  assert.equal(r.sucesso, false); assert.match(r.mensagem, /nova coleta/); assert.equal(gravacoes, 0);
});

test('finalização de pesquisa bloqueia antes de qualquer atualização', async () => {
  let gravacoes = 0;
  const metodos = carregar('src/lib/avaliacoes/metodosPermitidos.ts');
  const imovel = { ...dadosAvaliacao().imovel, quartos: null, suites: null, banheiros: null, vagas: null };
  const elementos = amostras(valores.acima).map((s) => ({ ...s, fonte: 'Fonte de teste', dataColeta: new Date(), tipoImovel: 'TERRENO', cidade: 'Cidade', estado: 'SC', bairro: 'Bairro', area: 100, valorOferta: s.valorHomogeneizado * 100, valorMetroQuadrado: s.valorHomogeneizado, fatoresHomogeneizacao: [], quartos: null, suites: null, banheiros: null, vagas: null }));
  const pesquisa = { id: 'p1', status: 'EM_ANDAMENTO', principal: true, amostras: elementos, avaliacao: { metodoAvaliacao: metodos.METODO_COMPARATIVO, imovel } };
  const action = carregar('src/app/avaliacoes/[id]/pesquisas/actions.ts', {
    '@/lib/avaliacoes/comparativo': { ...analise, justificativaTecnicaValida: () => true },
    '@/lib/avaliacoes/metodosPermitidos': metodos,
    '@/lib/auth': { obterUsuarioSessao: async () => ({ id: 'u1' }) },
    '@/lib/prisma': { prisma: { pesquisaMercado: { findFirst: async () => pesquisa, update: async () => { gravacoes++; } }, $transaction: async () => { gravacoes++; } } },
    '@/lib/avaliacoes/statusAvaliacao': { sincronizarStatusAvaliacao: async () => { gravacoes++; } },
    'next/cache': {}, 'next/navigation': {},
  });
  await assert.rejects(action.finalizarPesquisaMercado('a1', 'p1'), /nova coleta/);
  pesquisa.avaliacao.metodoAvaliacao = metodos.METODO_EVOLUTIVO;
  await assert.rejects(action.finalizarPesquisaMercado('a1', 'p1'), /nova coleta/);
  assert.equal(gravacoes, 0);
});
