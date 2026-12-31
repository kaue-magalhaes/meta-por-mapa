import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarApiBtn, enderecoDe } from './api-btn.mjs';

// Uma API de mentira: cada pedido recebe a próxima resposta da fila (a última se repete), e
// o relógio só anda quando alguém espera.
function montar(respostas, opcoes = {}) {
  let agora = Date.parse('2026-12-31T22:00:00Z');
  const pedidos = [];
  const esperas = [];
  const avisos = [];
  const api = criarApiBtn({
    lerToken: async () => 'segredo',
    agente: 'teste',
    intervalo: 10_000,
    esperar: async (ms) => { if (ms) esperas.push(ms); agora += ms; },
    relogio: () => agora,
    avisar: (t) => avisos.push(t),
    buscar: async (url, { headers, signal }) => {
      pedidos.push({ url: new URL(url), headers, signal, em: agora });
      const r = typeof respostas === 'function' ? respostas(new URL(url)) : respostas[Math.min(pedidos.length, respostas.length) - 1];
      if (r instanceof Error) throw r;
      return r;
    },
    ...opcoes,
  });
  return { api, pedidos, esperas, avisos, passar: (ms) => { agora += ms; } };
}
const certo = (data, extra = {}) => Response.json({ attribution: 'BTN', truncated: false, data, ...extra }, { headers: { 'X-RateLimit-Limit': '3000', 'X-RateLimit-Remaining': '2984' } });
const falha = (status, corpo = '<html>erro</html>', headers = {}) => new Response(typeof corpo === 'string' ? corpo : JSON.stringify(corpo), { status, headers });

test('enderecoDe repete o parâmetro da lista e deixa o undefined de fora', () => {
  const url = new URL(enderecoDe('allies', { groupBy: ['mode', 'map'], map: ["Belle's Rock"], until: undefined, rankedRankMin: 16 }));
  assert.equal(url.origin + url.pathname, 'https://api.brawltime.ninja/v1/stats/allies');
  assert.deepEqual(url.searchParams.getAll('groupBy'), ['mode', 'map']);
  assert.deepEqual(url.searchParams.getAll('map'), ["Belle's Rock"]);
  assert.equal(url.searchParams.get('rankedRankMin'), '16');
  assert.equal(url.searchParams.has('until'), false);
});

test('consultar manda o token, o nome do app, o limite e um prazo, e espaça os pedidos', async () => {
  const { api, pedidos } = montar(() => certo([{ brawler: 'COLT', picks: 1 }]));
  await api.consultar('brawlers', { metric: ['picks'] });
  await api.consultar('brawlers', { metric: ['picks'] });
  assert.equal(pedidos[0].headers.Authorization, 'Bearer segredo');
  assert.equal(pedidos[0].headers['User-Agent'], 'teste');
  assert.equal(pedidos[0].url.searchParams.get('limit'), '20000');
  assert.ok(pedidos[0].signal instanceof AbortSignal);
  assert.equal(pedidos[1].em - pedidos[0].em, 10_000);
  assert.deepEqual(api.uso, { pedidos: 2, cota: 3000, resta: 2984 });
});

test('consultar troca lastBattleTime por timestamp e tira a linha sem vitória', async () => {
  const linhas = [{ brawler: 'COLT', picks: 9, winRate: 0.5, lastBattleTime: '2026-12-31T10:00:00Z' }, { brawler: 'BEA', picks: 1, winRate: null }];
  const { api } = montar(() => certo(linhas));
  assert.deepEqual(await api.consultar('brawlers', { metric: ['picks', 'winRate'] }), [{ brawler: 'COLT', picks: 9, winRate: 0.5, timestamp: '2026-12-31T10:00:00Z' }]);
  // Sem pedir a vitória, a falta dela não tira ninguém.
  assert.equal((await api.consultar('brawlers', { metric: ['picks'] })).length, 2);
});

test('rede caída, 5xx em HTML e 429 de ritmo tentam de novo, até 3 vezes', async () => {
  for (const ruim of [() => new TypeError('fetch failed'), () => falha(503), () => falha(429, 'too many')]) {
    const { api, pedidos, esperas, avisos } = montar([ruim(), ruim(), certo([{ a: 1 }])]);
    assert.equal((await api.consultar('brawlers', {})).length, 1);
    assert.equal(pedidos.length, 3);
    assert.deepEqual(esperas, [60_000, 120_000]);
    assert.equal(avisos.length, 2);
    const desiste = montar(ruim);
    await assert.rejects(desiste.api.consultar('brawlers', {}), /^Error: brawlers: /);
    assert.equal(desiste.pedidos.length, 3);
  }
});

test('o Retry-After manda na espera, em segundos ou em data, e acima de 5 minutos desiste', async () => {
  const segundos = montar([falha(503, 'x', { 'Retry-After': '30' }), certo([])]);
  await segundos.api.consultar('brawlers', {});
  assert.deepEqual(segundos.esperas, [30_000]);
  const data = montar([falha(503, 'x', { 'Retry-After': 'Thu, 31 Dec 2026 22:00:45 GMT' }), certo([])]);
  await data.api.consultar('brawlers', {});
  assert.deepEqual(data.esperas, [45_000]);
  const longo = montar([falha(503, 'x', { 'Retry-After': '301' }), certo([])]);
  await assert.rejects(longo.api.consultar('brawlers', {}), /HTTP 503/);
  // A consulta seguinte respeita a mesma espera; passada ela, volta a pedir.
  await assert.rejects(longo.api.consultar('enemies', {}), /pedido não enviado, a API pediu para esperar até 2026-12-31T22:05:01/);
  assert.equal(longo.pedidos.length, 1);
  longo.passar(301_000);
  await longo.api.consultar('enemies', {});
  assert.equal(longo.pedidos.length, 2);
});

test('campo pedido que não vem em alguma linha é erro; null é resposta normal', async () => {
  const pedir = (linha, parametros) => montar(() => certo([linha])).api.consultar('brawlers', parametros);
  await assert.rejects(pedir({ picks: 1, win_rate: 0.5 }, { metric: ['picks', 'winRate'] }), /sem o campo winRate: a API mudou o formato/);
  await assert.rejects(pedir({ mode: 'gemGrab', map: 'A', picks: 1 }, { groupBy: ['mode', 'map'], metric: ['picks'] }), /sem o campo eventId/);
  assert.equal((await pedir({ picks: 1, rank: null }, { metric: ['picks', 'rank'] })).length, 1);
});

test('erro do nosso lado para no primeiro pedido, com o status e o código', async () => {
  for (const status of [400, 401, 403, 404]) {
    const { api, pedidos } = montar(() => falha(status, { code: 'invalid_key', detail: 'chave recusada' }));
    await assert.rejects(api.consultar('enemies', {}), new RegExp(`enemies: HTTP ${status} invalid_key chave recusada`));
    assert.equal(pedidos.length, 1);
  }
  const html = montar(() => falha(403, '<html>Just a moment...</html>'));
  await assert.rejects(html.api.consultar('brawlers', {}), /HTTP 403 .*Just a moment/);
});

test('cota do dia esgotada: nenhum outro pedido sai na rodada', async () => {
  const { api, pedidos } = montar(() => falha(429, { code: 'daily_limit', detail: 'cota' }, { 'Retry-After': '60' }));
  await assert.rejects(api.consultar('brawlers', {}), /daily_limit/);
  await assert.rejects(api.consultar('enemies', {}), /a cota do dia/);
  assert.equal(pedidos.length, 1);
});

test('resposta cortada ou sem a lista de linhas é erro, nunca dado', async () => {
  await assert.rejects(montar(() => certo([{ a: 1 }], { truncated: true })).api.consultar('allies', {}), /cortada/);
  await assert.rejects(montar(() => Response.json({ rows: [] })).api.consultar('allies', {}), /mudou o formato/);
  await assert.rejects(montar(() => new Response('<html>')).api.consultar('allies', {}), /mudou o formato/);
});

test('consultarEmGrupos divide os valores e parte ao meio o grupo cortado, sem perder nem repetir', async () => {
  const { api, pedidos } = montar((url) => {
    const nomes = url.searchParams.getAll('brawler');
    return nomes.length > 2 ? certo([{ brawler: 'cortado' }], { truncated: true }) : certo(nomes.map((brawler) => ({ brawler, picks: 1 })));
  });
  const linhas = await api.consultarEmGrupos('enemies', 'brawler', ['A', 'B', 'C', 'D', 'E'], 4, { metric: ['picks'] });
  assert.deepEqual(linhas.map((r) => r.brawler), ['A', 'B', 'C', 'D', 'E']);
  // ABCD cortado, AB, CD, E.
  assert.equal(pedidos.length, 4);
});

test('consultarEmGrupos: um valor só que não cabe é erro, e outro erro não divide', async () => {
  const cortada = montar(() => certo([], { truncated: true }));
  await assert.rejects(cortada.api.consultarEmGrupos('enemies', 'map', ['A', 'B'], 2, {}), /cortada/);
  assert.equal(cortada.pedidos.length, 2);
  const recusa = montar(() => falha(400, { code: 'invalid' }));
  await assert.rejects(recusa.api.consultarEmGrupos('enemies', 'map', ['A', 'B'], 2, {}), /400/);
  assert.equal(recusa.pedidos.length, 1);
});
