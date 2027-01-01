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
    relogio, ouvintes, redesenhos: 0,
    Date: class extends Date { constructor(...a) { a.length ? super(...a) : super(relogio.agora); } static now() { return relogio.agora; } },
    DADOS: { maxNoRanqueado: { ate: FIM, brawlers: ['EDGAR'] } },
    meus: new Set(['SHELLY']),
    atual: { parte: 'ranqueado' },
    mudouMeus: () => { p.redesenhos++; },
    conferirVersao: () => {},
    document: { hidden: false, addEventListener: (nome, f) => { ouvintes[nome] = f; } },
    window: { addEventListener: (nome, f) => { ouvintes[nome] = f; } },
    setInterval: (f) => { ouvintes.intervalo = f; },
  };
  vm.createContext(p);
  vm.runInContext(trecho(/^const MAX_NO_RANQUEADO = [\s\S]*?(?=^function carregarMeus)/m)
    + trecho(/^(function conferirPagina[\s\S]*?^\}\n)?document\.addEventListener\('visibilitychange'[\s\S]*?^setInterval\(.*$/m), p);
  p.tenho = (nome) => vm.runInContext(`tenho(${JSON.stringify(nome)})`, p);
  return p;
}

test('durante a temporada, o brawler liberado conta como no máximo, e nada é redesenhado à toa', () => {
  const p = paginaNaTemporada('2027-01-20T04:00:00-03:00');
  assert.equal(p.tenho('EDGAR'), true);
  p.ouvintes.visibilitychange();
  p.ouvintes.intervalo();
  assert.equal(p.tenho('EDGAR'), true);
  assert.equal(p.redesenhos, 0);
});

for (const [quando, dispara] of [
  ['a pessoa volta para a aba', (o) => o.visibilitychange()],
  ['a página volta pelo voltar do celular', (o) => o.pageshow({ persisted: true })],
  ['a aba fica aberta na tela', (o) => o.intervalo()],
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

// O primeiro mapa pode estar esperando os mapas do Troféu: ainda não há o que redesenhar.
test('temporada que acaba antes de o primeiro mapa abrir não tenta redesenhar', () => {
  const p = paginaNaTemporada('2027-01-20T04:00:00-03:00');
  p.atual = null;
  p.relogio.agora = Date.parse(FIM);
  p.ouvintes.visibilitychange();
  assert.equal(p.redesenhos, 0);
  p.atual = { parte: 'ranqueado' };
  assert.equal(p.tenho('EDGAR'), false);
});

// ---------- Link de mapa do Troféu que demora a carregar ----------

const mapa = (parte, nome) => ({ parte, modo: 'gemGrab', mapa: nome });
function paginaComLinks() {
  const nada = () => {};
  const ouvintes = {};
  const hard = mapa('ranqueado', 'Hard Rock Mine');
  const double = mapa('ranqueado', 'Double Swoosh');
  const doTrofeu = [mapa('trofeu', 'Undermine'), mapa('trofeu', 'Crystal Arcade')];
  let chegou;
  const p = {
    hard, double, doTrofeu, TODOS: [hard, double], atual: hard, partida: { mapa: null },
    location: { hash: '' },
    history: { state: null, replaceState: (_e, _t, url) => { p.location.hash = url; } },
    window: { addEventListener: (nome, f) => { ouvintes[nome] = f; } },
    guardar: { gravar: nada },
    carregarTrofeu: () => p.pedido ??= new Promise((r) => { chegou = () => { p.TODOS.push(...doTrofeu); r(); }; }),
    temDraft: () => true, draftAberto: () => false,
  };
  for (const f of ['desligarVoz', 'novaPartida', 'info', 'desenharCapa', 'desenharFicha', 'desenharLista', 'desenharEstudo', 'sairDoDraft', 'desenharDraft', 'fecharFolha']) p[f] = nada;
  vm.createContext(p);
  vm.runInContext([
    /^const slug = .*$/m, /^const chave = .*$/m, /^const doTrofeu = .*$/m,
    /^(let escolha = .*\n)?function selecionar\([\s\S]*?^\}/m,
    /^const porChave = [\s\S]*?;$/m,
    /^window\.addEventListener\('hashchange'[\s\S]*?^\}\);/m,
  ].map(trecho).join('\n'), p);
  return Object.assign(p, {
    abrirLink: (m) => { p.location.hash = '#' + vm.runInContext('chave', p)(m); ouvintes.hashchange(); },
    tocar: (m) => vm.runInContext('selecionar', p)(m),
    trofeuChega: async () => { chegou(); await respira(); },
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
