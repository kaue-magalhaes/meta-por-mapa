// O que acontece com a página aberta por muito tempo ou no meio de um carregamento. O
// modelo.html não roda fora do navegador: estes testes tiram dele os trechos que importam
// e trocam por dublês só o que desenha na tela.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const PAGINA = readFileSync(new URL('modelo.html', import.meta.url), 'utf8');
function trecho(re) {
  const m = PAGINA.match(re);
  assert.ok(m, `trecho não achado no modelo.html: ${re}`);
  return m[0];
}
// Deixa rodar o que espera uma Promise.
const respira = () => new Promise((r) => setImmediate(r));

// ---------- Fim da temporada com a página aberta ----------

const FIM = '2027-01-20T05:00:00-03:00';
function paginaNaTemporada(agora) {
  const relogio = { agora: Date.parse(agora) };
  const ouvintes = {};
  const p = {
    relogio, ouvintes, redesenhos: 0, conferencias: [],
    Date: class extends Date { constructor(...a) { a.length ? super(...a) : super(relogio.agora); } static now() { return relogio.agora; } },
    DADOS: { maxNoRanqueado: { ate: FIM, brawlers: ['EDGAR'] } },
    meus: new Set(['SHELLY']),
    atual: { parte: 'ranqueado' },
    mudouMeus: () => { p.redesenhos++; },
    conferirVersao: (podeRecarregar) => { p.conferencias.push(podeRecarregar); },
    document: { hidden: false, addEventListener: (nome, f) => { ouvintes[nome] = f; } },
    window: { addEventListener: (nome, f) => { ouvintes[nome] = f; } },
    setInterval: (f, ms) => { ouvintes[`a cada ${ms / 60e3} min`] = f; },
  };
  vm.createContext(p);
  vm.runInContext(trecho(/^const MAX_NO_RANQUEADO = [\s\S]*?(?=^function carregarMeus)/m)
    + trecho(/^function voltouPraPagina[\s\S]*?^setInterval\(conferirTemporada.*$/m), p);
  p.tenho = (nome) => vm.runInContext(`tenho(${JSON.stringify(nome)})`, p);
  return p;
}

test('durante a temporada, o brawler liberado conta como no máximo, e nada é redesenhado à toa', () => {
  const p = paginaNaTemporada('2027-01-20T04:00:00-03:00');
  assert.equal(p.tenho('EDGAR'), true);
  p.ouvintes.visibilitychange();
  p.ouvintes['a cada 1 min']();
  assert.equal(p.tenho('EDGAR'), true);
  assert.equal(p.redesenhos, 0);
});

for (const [quando, dispara] of [
  ['a pessoa volta para a aba', (o) => o.visibilitychange()],
  ['a página volta pelo voltar do celular', (o) => o.pageshow({ persisted: true })],
  ['a aba fica aberta na tela', (o) => o['a cada 1 min']()],
]) {
  test(`temporada que acaba com a página aberta: o MAX sai quando ${quando}, com um redesenho só`, () => {
    const p = paginaNaTemporada('2027-01-20T04:00:00-03:00');
    p.relogio.agora = Date.parse('2027-01-20T05:00:00-03:00');
    dispara(p.ouvintes);
    assert.equal(p.tenho('EDGAR'), false);
    assert.equal(p.tenho('SHELLY'), true, 'o que é da pessoa continua');
    dispara(p.ouvintes);
    assert.equal(p.redesenhos, 1);
  });
}

test('página aberta depois do fim da temporada não marca ninguém', () => {
  assert.equal(paginaNaTemporada('2027-01-21T00:00:00-03:00').tenho('EDGAR'), false);
});

test('no Troféu, o brawler liberado no Ranqueado não conta como no máximo', () => {
  const p = paginaNaTemporada('2027-01-20T04:00:00-03:00');
  p.atual = { parte: 'trofeu' };
  assert.equal(p.tenho('EDGAR'), false);
});

// Só quem acabou de voltar pode ser recarregado sozinho; com a aba na tela, sai o aviso.
test('a versão nova é conferida na volta para a aba e a cada 10 minutos', () => {
  const p = paginaNaTemporada('2027-01-20T04:00:00-03:00');
  p.ouvintes.visibilitychange();
  p.ouvintes.pageshow({ persisted: true });
  p.ouvintes['a cada 10 min']();
  assert.deepEqual(p.conferencias, [true, true, false]);
  p.ouvintes.pageshow({ persisted: false });
  p.document.hidden = true;
  p.ouvintes.visibilitychange();
  p.ouvintes['a cada 10 min']();
  assert.equal(p.conferencias.length, 3, 'aba escondida ou página recém-aberta não confere');
});

// ---------- Link de mapa do Troféu que demora a carregar ----------

const mapa = (parte, nome) => ({ parte, modo: 'gemGrab', mapa: nome });
// O histórico do navegador: link novo põe uma entrada sem estado e dispara popstate e depois
// hashchange, nesta ordem (visto no Chrome em 01/01/2027); o voltar faz o mesmo, mais tarde.
function navegador(...entradas) {
  const ouvintes = {};
  let i = entradas.length - 1;
  const vaiPara = (n) => {
    const antes = entradas[i].hash;
    i = n;
    ouvintes.popstate?.();
    if (entradas[i].hash !== antes) ouvintes.hashchange?.();
  };
  return {
    entradas,
    window: { addEventListener: (nome, f) => { ouvintes[nome] = f; } },
    location: { get hash() { return entradas[i].hash; } },
    history: {
      get state() { return entradas[i].state; },
      replaceState: (state, _t, url) => { entradas[i] = { hash: url || entradas[i].hash, state }; },
      pushState: (state, _t, url) => { entradas.splice(++i, Infinity, { hash: url || entradas[i - 1].hash, state }); },
      back: () => setImmediate(() => vaiPara(i - 1)),
      forward: () => setImmediate(() => vaiPara(i + 1)),
    },
    link: (h) => { entradas.splice(i + 1, Infinity, { hash: h, state: null }); vaiPara(i + 1); },
  };
}
function paginaComLinks({ hash = '#ranqueado-gemgrab-hard-rock-mine', lembrado = null, entradas = [{ hash, state: null }], draftLembrado = false } = {}) {
  const nada = () => {};
  const hard = mapa('ranqueado', 'Hard Rock Mine');
  const double = mapa('ranqueado', 'Double Swoosh');
  const doTrofeu = [mapa('trofeu', 'Undermine'), mapa('trofeu', 'Crystal Arcade')];
  const nav = navegador(...entradas);
  const elemento = { focus: nada, classList: { add: nada, remove: nada } };
  let chegou;
  const p = {
    hard, double, doTrofeu, TODOS: [hard, double], atual: hard, partida: { mapa: null },
    DADOS: { partes: { ranqueado: {} } }, primeiroDa: () => hard,
    window: nav.window, location: nav.location, history: nav.history, entradas: nav.entradas,
    guardar: { gravar: nada, ler: (k, padrao) => (k === 'mapa' ? lembrado : null) ?? padrao },
    carregarTrofeu: () => p.pedido ??= new Promise((r) => { chegou = () => { p.TODOS.push(...doTrofeu); r(); }; }),
    temDraft: (m) => m.parte === 'ranqueado', modoDraft: { hidden: true }, draftAberto: () => !p.modoDraft.hidden,
    fecharDraft: () => { p.modoDraft.hidden = true; },
    // A liga guardada é a do topo, que já vem no dados.js.
    TOPO: 'lendario', carregarLigaGuardada: async () => {},
    lembrarModo: nada, modoLembrado: () => draftLembrado, antesDoDraft: null, scrollY: 0, scrollTo: nada, telaLarga: { matches: true }, caixaDraft: elemento,
    document: { activeElement: null, body: elemento, documentElement: elemento, getElementById: () => elemento },
  };
  for (const f of ['desligarVoz', 'novaPartida', 'info', 'desenharCapa', 'desenharFicha', 'desenharLista', 'desenharEstudo', 'desenharDraft', 'fecharFolha', 'fecharBalao', 'andarVez', 'mudouPartida', 'ajustarPartidaALiga']) p[f] = nada;
  vm.createContext(p);
  vm.runInContext([
    /^const slug = .*$/m, /^const chave = .*$/m, /^const doTrofeu = .*$/m,
    /^const naEntradaDoDraft = [\s\S]*?^function abrirDraft\([\s\S]*?^\}/m,
    /^function sairDoDraft\([\s\S]*?^\}/m,
    /^let escolha = .*\nfunction selecionar\([\s\S]*?^\}/m,
    /^const porChave = [\s\S]*?^function abrirPrimeiro\([\s\S]*?^\}/m,
  ].map(trecho).join('\n') + `\nfunction abertura() { ${trecho(/^const hashInicial = [\s\S]*?^  : guardar\.ler\('liga'.*$/m)} }`, p);
  // Pegas antes do Object.assign, que troca algumas delas por atalhos de mesmo nome.
  const { chave, selecionar, sairDoDraft } = vm.runInContext('({ chave, selecionar, sairDoDraft })', p);
  return Object.assign(p, {
    abrirLink: (m) => nav.link('#' + (typeof m === 'string' ? m : chave(m))),
    tocar: (m) => selecionar(m),
    abrirSozinha: (m) => selecionar(m, false),
    sairDoDraft: async () => { sairDoDraft(); await respira(); },
    voltar: async () => { nav.history.back(); await respira(); },
    avancar: async () => { nav.history.forward(); await respira(); },
    trofeuChega: async () => { chegou(); await respira(); },
    endereco: (m) => '#' + chave(m),
  });
}

test('link do Troféu abre o mapa quando os dados chegam', async () => {
  const p = paginaComLinks();
  p.abrirLink(p.doTrofeu[0]);
  await p.trofeuChega();
  assert.equal(p.atual, p.doTrofeu[0]);
});

test('link do Ranqueado aberto enquanto o Troféu carrega continua valendo', async () => {
  const p = paginaComLinks();
  p.abrirLink(p.doTrofeu[0]);
  p.abrirLink(p.double);
  await p.trofeuChega();
  assert.equal(p.atual, p.double);
});

test('mapa tocado na tela enquanto o Troféu carrega continua valendo', async () => {
  const p = paginaComLinks();
  p.abrirLink(p.doTrofeu[0]);
  p.tocar(p.double);
  await p.trofeuChega();
  assert.equal(p.atual, p.double);
});

test('voltar ao link do mapa que já está na tela também cancela o Troféu', async () => {
  const p = paginaComLinks();
  p.abrirLink(p.doTrofeu[0]);
  p.abrirLink(p.hard);
  await p.trofeuChega();
  assert.equal(p.atual, p.hard);
});

test('dois links do Troféu seguidos: abre o segundo, sem passar pelo primeiro', async () => {
  const p = paginaComLinks();
  const abertos = [];
  p.desenharCapa = (m) => abertos.push(m.mapa);
  p.abrirLink(p.doTrofeu[0]);
  p.abrirLink(p.doTrofeu[1]);
  await p.trofeuChega();
  assert.deepEqual(abertos, ['Crystal Arcade']);
});

// A página também abre mapa por conta própria: o lembrado, na abertura. Não é escolha da
// pessoa, então não cancela o link que ela abriu.
test('mapa que a página abre sozinha não cancela o link do Troféu', async () => {
  const p = paginaComLinks();
  p.abrirLink(p.doTrofeu[0]);
  p.abrirSozinha(p.hard);
  await p.trofeuChega();
  assert.equal(p.atual, p.doTrofeu[0]);
});

test('link com letra codificada abre o mapa certo, na abertura da página e depois', () => {
  const p = paginaComLinks({ hash: '#ranqueado-gemgrab-double%2Dswoosh' });
  p.abrirPrimeiro();
  assert.equal(p.atual, p.double);
  p.abrirLink('ranqueado-gemgrab-hard%2Drock-mine');
  assert.equal(p.atual, p.hard);
});

test('link quebrado não dá erro: abre no mapa lembrado, e depois não troca o mapa', () => {
  const p = paginaComLinks({ hash: '#%', lembrado: 'ranqueado-gemgrab-double-swoosh' });
  p.abrirPrimeiro();
  assert.equal(p.atual, p.double);
  p.abrirLink('%E0%A4%A');
  assert.equal(p.atual, p.double);
});

// ---------- Links com o modo Draft ----------

test('link aberto com o Draft ligado fecha o modo e abre o mapa do link', () => {
  const p = paginaComLinks();
  p.abrirDraft();
  p.abrirLink(p.double);
  assert.equal(p.draftAberto(), false);
  assert.equal(p.atual, p.double);
  assert.equal(p.location.hash, p.endereco(p.double));
});

test('o voltar do celular fecha o Draft e fica no mapa da tela, mesmo trocado dentro do modo', async () => {
  const p = paginaComLinks();
  p.abrirDraft();
  p.tocar(p.double);
  assert.equal(p.draftAberto(), true);
  await p.voltar();
  assert.equal(p.draftAberto(), false);
  assert.equal(p.atual, p.double);
  assert.equal(p.location.hash, p.endereco(p.double));
});

test('sair do Draft pelo botão também fica no mapa da tela, e dá para abrir o modo de novo', async () => {
  const p = paginaComLinks();
  for (let i = 0; i < 2; i++) {
    p.abrirDraft();
    p.tocar(p.double);
    await p.sairDoDraft();
    assert.equal(p.atual, p.double);
    assert.equal(p.location.hash, p.endereco(p.double));
  }
  assert.equal(p.entradas.length, 2, 'o histórico não acumula uma entrada por abertura');
});

test('entrar no Draft cancela o link do Troféu que ainda carrega, e o endereço volta ao mapa da tela', async () => {
  const p = paginaComLinks();
  p.abrirLink(p.doTrofeu[0]);
  p.abrirDraft();
  await p.trofeuChega();
  assert.equal(p.draftAberto(), true);
  assert.equal(p.atual, p.hard);
  assert.equal(p.location.hash, p.endereco(p.hard));
  await p.voltar();
  assert.equal(p.atual, p.hard);
});

// Achado das revisões do Claude e do Astra em 01/01/2027: a partida marcada se perdia.
test('voltar, avançar e reabrir o Draft: o voltar seguinte ainda fica no mapa da tela', async () => {
  const p = paginaComLinks();
  p.abrirDraft();
  p.tocar(p.double);
  await p.voltar();
  await p.avancar();
  p.abrirDraft();
  p.tocar(p.hard);
  await p.voltar();
  assert.equal(p.draftAberto(), false);
  assert.equal(p.atual, p.hard);
});

test('F5 no meio do Draft reabre o modo sem entrada nova, e o voltar fica no mapa da tela', async () => {
  const [antes, noDraft] = ['#ranqueado-gemgrab-hard-rock-mine', '#ranqueado-gemgrab-double-swoosh'];
  const p = paginaComLinks({ draftLembrado: true, entradas: [{ hash: antes, state: { antesDoDraft: true } }, { hash: noDraft, state: { draft: true } }] });
  p.abertura();
  assert.equal(p.draftAberto(), true);
  assert.equal(p.entradas.length, 2);
  await p.voltar();
  assert.equal(p.draftAberto(), false);
  assert.equal(p.atual, p.double);
});

test('link aberto depois de sair do Draft e entrar de novo não se perde', async () => {
  const p = paginaComLinks();
  p.abrirDraft();
  await p.sairDoDraft();
  p.abrirDraft();
  p.abrirLink(p.double);
  assert.equal(p.atual, p.double);
});

test('página aberta num link codificado do Troféu espera os mapas e abre o certo', async () => {
  const p = paginaComLinks({ hash: '#trofeu%2Dgemgrab-crystal-arcade' });
  p.abertura();
  await p.trofeuChega();
  assert.equal(p.atual, p.doTrofeu[1]);
});

// ---------- Perfil que chega antes do primeiro mapa ----------

test('perfil que chega antes do primeiro mapa atualiza a folha do perfil e o filtro, sem erro', () => {
  const feitos = [];
  const filtro = { hidden: true };
  const p = { atual: null, temLista: () => true, document: { getElementById: () => filtro } };
  for (const f of ['info', 'desenharFicha', 'desenharLista', 'desenharEstudo', 'desenharDraft']) p[f] = () => { p.atual.parte; feitos.push(f); };
  p.desenharPerfil = () => feitos.push('desenharPerfil');
  vm.createContext(p);
  vm.runInContext(trecho(/^function mudouMeus\(\) \{[\s\S]*?^\}/m), p);
  p.mudouMeus();
  assert.deepEqual(feitos, ['desenharPerfil']);
  assert.equal(filtro.hidden, false);
  p.atual = { parte: 'ranqueado' };
  p.mudouMeus();
  assert.deepEqual(feitos.slice(1).sort(), ['desenharDraft', 'desenharEstudo', 'desenharFicha', 'desenharLista', 'desenharPerfil', 'info']);
});
