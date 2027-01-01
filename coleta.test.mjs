import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inicioDosPares, buscarMapasDoRanqueado, buscarRanqueado, buscarLigas, buscarMapasDoTrofeu, buscarTrofeu, buscarEspeciais } from './coleta.mjs';
import { criarApiBtn } from './api-btn.mjs';
import { montarRanqueado, montarLigas, montarTrofeu } from './montagem.mjs';

const AGORA = Date.parse('2026-12-30T22:00:00Z');
const NOMES = ['SHELLY', 'COLT', 'BULL', 'PIPER'];
const TAXAS = { SHELLY: 0.54, COLT: 0.47, BULL: 0.5, PIPER: 0.52 };

// Uma API v1 de mentira por trás do criarApiBtn de verdade: devolve uma linha por combinação
// do groupBy, só com as medidas pedidas (e o eventId, que vem com o mapa), respeita os
// filtros e recusa o que a de verdade recusa. vazia: os pedidos que voltam sem linha.
function apiFalsa({ nomes = NOMES, semDupla = [], vazia = () => false } = {}) {
  const pedidos = [];
  const buscar = async (endereco) => {
    const url = new URL(endereco);
    const p = { tabela: url.pathname.split('/').at(-1), todos: (k) => url.searchParams.getAll(k), um: (k) => url.searchParams.get(k) };
    pedidos.push(p);
    const grupos = p.todos('groupBy');
    if (grupos.includes('map') && !grupos.includes('mode')) return Response.json({ code: 'invalid', detail: 'map precisa de mode' }, { status: 400 });
    let linhas = [{}];
    const valores = {
      brawler: p.todos('brawler').length ? p.todos('brawler') : nomes, ally: nomes, enemy: nomes,
      mode: p.todos('mode').length ? p.todos('mode') : ['gemGrab', 'soloShowdown'], map: p.todos('map').length ? p.todos('map') : ['A'],
    };
    for (const g of grupos) linhas = linhas.flatMap((l) => valores[g].map((v) => ({ ...l, [g]: v })));
    if (p.tabela === 'allies') linhas = linhas.filter((l) => !semDupla.includes(l.mode));
    if (vazia(p)) linhas = [];
    // Nos counters o soloShowdown destoa, para a mistura de modos aparecer na conta.
    const vitoria = (l) => (l.enemy && l.mode === 'soloShowdown' ? 0.9 : TAXAS[l.brawler] ?? 0.5);
    const medidas = (l) => ({ picks: 3000, winRate: vitoria(l), trophyChange: null, rank: null, lastBattleTime: '2026-12-30T21:00:00Z' });
    const pedidas = (l) => Object.fromEntries(p.todos('metric').map((m) => [m, medidas(l)[m]]));
    return Response.json({ truncated: false, data: linhas.map((l) => ({ ...l, ...pedidas(l), ...(grupos.includes('map') && { eventId: 1 }) })) });
  };
  return { api: criarApiBtn({ lerToken: () => 't', agente: 'teste', intervalo: 0, buscar, esperar: async () => {}, relogio: () => AGORA }), pedidos };
}
const periodos = (pedidos) => pedidos.map((p) => [p.um('since'), p.um('until')]);
const QUATRO_BLOCOS = [['2026-11-09', '2026-11-22'], ['2026-11-23', '2026-12-06'], ['2026-12-07', '2026-12-20'], ['2026-12-21', '2026-12-30']];

test('inicioDosPares conta os blocos do mais novo para trás, conforme o --blocos', () => {
  assert.deepEqual([1, 2, 3].map((n) => inicioDosPares(n, AGORA).rotulo), ['2027-01-04', '2026-12-21', '2026-12-07']);
  assert.equal(inicioDosPares(2, AGORA).de, '2026-12-07');
});

test('buscarRanqueado pede seis semanas por bloco e os pares num período só, e a parte sai montada', async () => {
  const { api, pedidos } = apiFalsa();
  const lista = [{ modo: 'gemGrab', mapa: 'A', id: 1 }, { modo: 'gemGrab', mapa: 'B', id: 2 }];
  const brutos = await buscarRanqueado(api, { lista, rank: 16, inicio: '2026-12-07', agora: AGORA });
  const brawlers = pedidos.filter((p) => p.tabela === 'brawlers');
  assert.deepEqual(periodos(brawlers), [...QUATRO_BLOCOS, ...QUATRO_BLOCOS, ...QUATRO_BLOCOS]);
  assert.deepEqual(brawlers.map((p) => p.um('rankedRankMin')), [...Array(4).fill('16'), ...Array(4).fill('13'), ...Array(4).fill('16')]);
  assert.deepEqual(brawlers.map((p) => p.todos('map')), [...Array(8).fill([]), ...Array(4).fill(['A', 'B'])]);
  for (const p of pedidos) assert.deepEqual(p.todos('metric'), ['picks', 'winRate']);
  assert.deepEqual([...new Set(brutos.doModo.map((r) => r.season))], ['2026-11-23', '2026-12-07', '2026-12-21', '2027-01-04']);
  const dosPares = pedidos.filter((p) => p.tabela !== 'brawlers');
  assert.deepEqual(dosPares.map((p) => p.tabela), ['allies', 'enemies']);
  for (const p of dosPares) {
    assert.deepEqual([p.um('since'), p.um('until'), p.um('rankedRankMin')], ['2026-12-07', null, '16']);
    assert.deepEqual([p.todos('map'), p.todos('brawler')], [['A', 'B'], NOMES]);
  }
  const montar = (linhas) => montarRanqueado({ lista, ...linhas }, { agora: AGORA, patches: [], desde: '2026-12-21', rank: 16 });
  const { parte } = montar(brutos);
  // O mapa A também veio no soloShowdown: as partidas de lá não entram no de gemGrab.
  const soGemGrab = (linhas) => linhas.filter((r) => r.mode === 'gemGrab');
  assert.ok(brutos.aliados.length > soGemGrab(brutos.aliados).length);
  assert.deepEqual(parte, montar({ ...brutos, aliados: soGemGrab(brutos.aliados), confrontos: soGemGrab(brutos.confrontos) }).parte);
  assert.equal(parte.mapas[0].brawlers.length, 4);
  assert.ok(parte.mapas[0].melhoresDuplas.length > 0);
});

test('buscarLigas pede só o que falta de cada faixa, nos mesmos blocos, e as ligas saem montadas', async () => {
  const { api, pedidos } = apiFalsa();
  const lista = [{ modo: 'gemGrab', mapa: 'A', id: 1 }, { modo: 'brawlBall', mapa: 'A', id: 2 }, { modo: 'gemGrab', mapa: 'B', id: 3 }];
  const { doModo, comAbaixo, doMapa } = await buscarRanqueado(api, { lista, rank: 16, inicio: '2026-12-07', agora: AGORA });
  pedidos.length = 0;
  const faixas = await buscarLigas(api, { lista, jaBuscadas: new Map([[13, { doModo: comAbaixo }], [16, { doModo, doMapa }]]), agora: AGORA });
  assert.deepEqual(pedidos.map((p) => `${p.um('rankedRankMin')} ${p.todos('map').join('+')}`.trim()),
    ['1', '1 A+B', '7', '7 A+B', '10', '10 A+B', '13 A+B'].flatMap((x) => Array(4).fill(x)));
  assert.deepEqual(periodos(pedidos), Array(7).fill(QUATRO_BLOCOS).flat());
  for (const p of pedidos) assert.deepEqual([p.tabela, p.todos('metric')], ['brawlers', ['picks', 'winRate']]);
  assert.deepEqual([...faixas.keys()], [1, 7, 10, 13, 16]);
  assert.equal(faixas.get(13).doModo, comAbaixo);
  assert.equal(faixas.get(16).doMapa, doMapa);
  const ligas = montarLigas({ lista, faixas }, { agora: AGORA, patches: [] });
  assert.deepEqual(ligas.map((l) => [l.id, l.mapas.length]), [['bronze-prata', 3], ['ouro', 3], ['diamante', 3], ['mitico', 3]]);
});

test('buscarTrofeu: modo sem dupla e Showdown sem counter não derrubam a montagem', async () => {
  const { api, pedidos } = apiFalsa({ semDupla: ['soloShowdown'] });
  const lista = [{ modo: 'gemGrab', mapa: 'A', id: 1, rotacao: false }, { modo: 'soloShowdown', mapa: 'S', id: 2, rotacao: false }];
  const modos = ['gemGrab', 'soloShowdown'];
  const brutos = await buscarTrofeu(api, { lista, modos, inicio: '2026-12-07', agora: AGORA });
  assert.ok(pedidos.every((p) => p.um('trophiesMin') === '1000' && !p.um('rankedRankMin')));
  assert.deepEqual(periodos(pedidos.filter((p) => p.tabela === 'brawlers')), [...QUATRO_BLOCOS, ...QUATRO_BLOCOS]);
  const [porModo, doMapa] = [pedidos.slice(0, 4), pedidos.slice(4, 8)];
  for (const p of porModo) assert.deepEqual([p.todos('map'), p.todos('metric')], [[], ['picks', 'winRate']]);
  for (const p of doMapa) assert.deepEqual([p.todos('map'), p.todos('metric')], [['A', 'S'], ['picks', 'winRate', 'trophyChange', 'rank']]);
  for (const p of pedidos.slice(8)) assert.deepEqual([p.todos('brawler'), p.todos('metric')], [NOMES, ['picks', 'winRate']]);
  assert.deepEqual(pedidos.find((p) => p.tabela === 'enemies').todos('mode'), ['gemGrab']);
  assert.deepEqual(brutos.aliados.get('soloShowdown'), []);
  assert.equal(brutos.confrontos.get('soloShowdown'), null);
  const { parte } = montarTrofeu({ lista, modos, ...brutos }, { agora: AGORA, patches: [], desde: '2026-12-21' });
  assert.deepEqual(parte.mapas.map((m) => m.melhoresDuplas.length > 0), [true, false]);
  assert.equal(parte.mapas[1].confrontos, null);
  // Sem variação de troféu, o brawler sai sem o campo, nunca com zero.
  assert.ok(!('trofeus' in parte.mapas[0].brawlers[0]));
});

test('buscarTrofeu só com Showdown não pede counters', async () => {
  const { api, pedidos } = apiFalsa();
  await buscarTrofeu(api, { lista: [{ modo: 'soloShowdown', mapa: 'S' }], modos: ['soloShowdown'], inicio: '2026-12-07', agora: AGORA });
  assert.ok(!pedidos.some((p) => p.tabela === 'enemies'));
});

test('bloco fechado ou pares sem nenhuma linha param a coleta; o bloco em andamento pode vir vazio', async () => {
  const lista = [{ modo: 'gemGrab', mapa: 'A', id: 1 }];
  const ranqueado = (vazia) => buscarRanqueado(apiFalsa({ vazia }).api, { lista, rank: 16, inicio: '2026-12-07', agora: AGORA });
  const trofeu = (vazia) => buscarTrofeu(apiFalsa({ vazia }).api, { lista, modos: ['gemGrab'], inicio: '2026-12-07', agora: AGORA });
  const doBloco = (dia, comMapa) => (p) => p.tabela === 'brawlers' && p.um('since') === dia && p.todos('map').length > 0 === comMapa;
  for (const buscar of [ranqueado, trofeu]) {
    for (const comMapa of [false, true]) {
      await assert.rejects(buscar(doBloco('2026-12-07', comMapa)), /nenhuma partida de 2026-12-07 a 2026-12-20/);
      await buscar(doBloco('2026-12-21', comMapa));
    }
    for (const tabela of ['allies', 'enemies']) await assert.rejects(buscar((p) => p.tabela === tabela), new RegExp(`${tabela}: o BTN não devolveu nenhum par`));
  }
});

test('com os números de 30/12 a coleta inteira faz 97 pedidos', async () => {
  // 109 brawlers e 24 mapas no Ranqueado; 111 brawlers, 199 nomes de mapa e 29 modos no
  // Troféu, 4 deles de Showdown (dados.json de 30/12/2026).
  const nomes = (n, prefixo) => Array.from({ length: n }, (_, i) => `${prefixo}${i}`);
  const ranq = apiFalsa({ nomes: nomes(109, 'B') });
  await buscarMapasDoRanqueado(ranq.api, AGORA);
  await buscarRanqueado(ranq.api, { lista: nomes(24, 'M').map((mapa) => ({ modo: 'gemGrab', mapa })), rank: 16, inicio: '2026-12-07', agora: AGORA });
  assert.equal(ranq.pedidos.length, 1 + 12 + 32);
  const trof = apiFalsa({ nomes: nomes(111, 'B') });
  await buscarMapasDoTrofeu(trof.api, AGORA);
  await buscarTrofeu(trof.api, { lista: nomes(199, 'M').map((mapa) => ({ modo: 'gemGrab', mapa })), modos: [...nomes(25, 'modo'), ...nomes(4, 'x').map((x) => `${x}Showdown`)], inicio: '2026-12-07', agora: AGORA });
  assert.equal(trof.pedidos.length, 1 + 4 + 12 + 19 + 16);
});

test('as listas de mapas e a aba Especial pedem o tipo de partida e o período certos', async () => {
  const { api, pedidos } = apiFalsa();
  const linhas = await buscarMapasDoRanqueado(api, AGORA);
  await buscarMapasDoTrofeu(api, AGORA);
  await buscarEspeciais(api, AGORA);
  // Nos dois primeiros dias de um bloco, a aba Especial ainda olha o anterior.
  await buscarEspeciais(api, Date.parse('2027-01-05T12:00:00Z'));
  assert.deepEqual(pedidos.map((p) => [p.um('type'), p.um('trophiesMin'), p.um('since')]), [
    ['soloRanked', null, '2026-12-07'], [null, '1000', '2026-12-07'], ['ranked', null, '2026-12-21'], ['ranked', null, '2026-12-21'],
  ]);
  assert.deepEqual(pedidos.map((p) => p.um('metric') && p.todos('metric').includes('lastBattleTime')), [true, false, true, true]);
  assert.equal(linhas[0].timestamp, '2026-12-30T21:00:00Z');
});
