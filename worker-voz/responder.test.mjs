// worker-voz/responder.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { responder, limpar } from './responder.mjs';

const ORIGEM = 'https://site.example';
const NOITE = new Date('2026-12-29T23:59:00Z');

// WAV mudo, com o cabeçalho que o navegador monta.
function wav(segundos, { hz = 16000, canais = 1, bits = 16, formato = 1 } = {}) {
  const dados = segundos * 32000, b = Buffer.alloc(44 + dados);
  b.write('RIFF', 0); b.writeUInt32LE(36 + dados, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16);
  b.writeUInt16LE(formato, 20); b.writeUInt16LE(canais, 22); b.writeUInt32LE(hz, 24); b.writeUInt32LE(hz * 2, 28);
  b.writeUInt16LE(2, 32); b.writeUInt16LE(bits, 34); b.write('data', 36); b.writeUInt32LE(dados, 40);
  return b.toString('base64');
}
// Banco em memória, que também lembra a ordem do que foi pedido.
function memoria({ ligada = true, uso = {}, quebra = false } = {}) {
  const lotes = [], feito = [];
  const passo = (nome) => { feito.push(nome); if (quebra) throw new Error('banco fora'); };
  return {
    lotes, uso, feito,
    ligada: async () => { passo('ligada'); return ligada; },
    somar: async (dia, campo, n) => { passo('somar'); const k = `${dia} ${campo}`; return (uso[k] = (uso[k] ?? 0) + n); },
    gravar: async (lote) => { passo('gravar'); lotes.push(lote); },
    apagarAntesDe: async (data) => { passo('apagar'); for (let i = lotes.length; i--;) if (lotes[i].recebidoEm < data) lotes.splice(i, 1); },
  };
}
// Whisper falso: cada chamada usa a próxima resposta da lista.
function whisper(...respostas) {
  const chamadas = [];
  const ia = async (opcoes) => { chamadas.push(opcoes); const r = respostas[chamadas.length - 1] ?? respostas.at(-1); return typeof r === 'function' ? r() : r; };
  return { ia, chamadas };
}
const depois = (ms, texto) => () => new Promise((ok) => setTimeout(() => ok({ text: texto }), ms));
const falha = () => { throw new Error('modelo fora'); };

function chamar(caminho, corpo, { origem = ORIGEM, metodo = corpo == null ? 'GET' : 'POST', banco = memoria(), ia = whisper({ text: 'oi' }).ia, limite, agora = NOITE } = {}) {
  const headers = { 'cf-connecting-ip': '203.0.113.7' };
  if (origem) headers.origin = origem;
  return responder(new Request(`https://w.example${caminho}`, { method: metodo, headers, body: corpo }), { origem: ORIGEM, ia, banco, limite, agora });
}
const som = (segundos, opcoes) => `Bloqueados. Brock Bull\n${wav(segundos, opcoes)}`;
const LOTE = { partida: 'abc', versao: 'b1', mapa: 'Hideout', eventos: [{ tipo: 'fala', texto: 'inimigo pegou block' }] };
const deuErro = async (r, status, erro) => { assert.equal(r.status, status); assert.deepEqual(await r.json(), { erro }); };

test('origem diferente devolve 403 e não toca na IA nem no banco', async () => {
  for (const origem of ['https://outro.example', null]) for (const [caminho, corpo] of [['/ouvir', som(1)], ['/registro', JSON.stringify(LOTE)], ['/estado', undefined]]) {
    const banco = memoria(), { ia, chamadas } = whisper({ text: 'oi' });
    await deuErro(await chamar(caminho, corpo, { origem, banco, ia }), 403, 'origem');
    assert.equal(chamadas.length, 0); assert.deepEqual(banco.feito, []);
  }
});
test('com o dia no começo, pede duas vezes e devolve o texto que chegar primeiro', async () => {
  const { ia, chamadas } = whisper(depois(40, 'lento'), depois(1, 'rápido')), banco = memoria();
  const r = await chamar('/ouvir', som(5), { ia, banco });
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), { texto: 'rápido' });
  assert.equal(chamadas.length, 2); assert.equal(banco.uso['2026-12-29 segundos'], 5);
  assert.deepEqual(chamadas[0], { audio: wav(5), language: 'pt', beam_size: 1, condition_on_previous_text: false, initial_prompt: 'Bloqueados. Brock Bull' });
});
test('o contexto é cortado em 1.500 letras', async () => {
  const { ia, chamadas } = whisper({ text: 'oi' });
  await chamar('/ouvir', `${'a'.repeat(1501)}\n${wav(1)}`, { ia });
  assert.equal(chamadas[0].initial_prompt.length, 1500);
});
test('se um dos dois pedidos falha, vale o outro', async () => {
  const r = await chamar('/ouvir', som(5), { ia: whisper(falha, depois(5, 'chegou')).ia });
  assert.deepEqual(await r.json(), { texto: 'chegou' });
});
test('se os dois pedidos falham, 502', async () => { await deuErro(await chamar('/ouvir', som(5), { ia: whisper(falha).ia }), 502, 'fora'); });
test('a trava do dia: 3.000 s ainda são dois pedidos, depois um, e acima de 9.000 nenhum', async () => {
  for (const [antes, vezes] of [[2995, 2], [2996, 1], [8995, 1], [8996, 0]]) {
    const { ia, chamadas } = whisper({ text: 'oi' }), banco = memoria({ uso: { '2026-12-29 segundos': antes } });
    const r = await chamar('/ouvir', som(5), { ia, banco });
    assert.equal(chamadas.length, vezes, `${antes}`);
    if (vezes) assert.equal(r.status, 200); else await deuErro(r, 429, 'limite');
  }
});
test('fração de segundo conta para cima', async () => {
  const banco = memoria(); await chamar('/ouvir', som(1.5), { banco });
  assert.equal(banco.uso['2026-12-29 segundos'], 2);
});
test('som de 10 s passa e de 11 s devolve 413', async () => {
  assert.equal((await chamar('/ouvir', som(10))).status, 200);
  await deuErro(await chamar('/ouvir', som(11)), 413, 'grande');
});
test('som que não é WAV de 16.000 Hz, 1 canal, 16 bits e sem compressão devolve 400 sem gastar', async () => {
  const banco = memoria();
  for (const corpo of [som(1, { hz: 8000 }), som(1, { canais: 2 }), som(1, { bits: 8 }), som(1, { formato: 17 }), som(0), 'contexto\nabc', 'contexto\n@@@@', 'sem segunda linha', '']) {
    await deuErro(await chamar('/ouvir', corpo, { banco }), 400, 'som');
  }
  assert.deepEqual(banco.uso, {});
});
test('o dia vira à meia-noite UTC', async () => {
  const banco = memoria();
  await chamar('/ouvir', som(5), { banco }); await chamar('/ouvir', som(3), { banco, agora: new Date('2026-12-30T00:01:00Z') });
  assert.deepEqual(banco.uso, { '2026-12-29 segundos': 5, '2026-12-30 segundos': 3 });
});
test('voz desligada recusa o som e o registro, e o estado conta', async () => {
  const banco = memoria({ ligada: false }), { ia, chamadas } = whisper({ text: 'oi' });
  await deuErro(await chamar('/ouvir', som(1), { banco, ia }), 503, 'desligada');
  await deuErro(await chamar('/registro', JSON.stringify(LOTE), { banco }), 503, 'desligada');
  assert.equal(chamadas.length, 0); assert.equal(banco.lotes.length, 0);
  assert.deepEqual(await (await chamar('/estado', undefined, { banco })).json(), { ligada: false });
  assert.deepEqual(await (await chamar('/estado')).json(), { ligada: true });
});
test('lote bom é gravado com a hora em que chegou', async () => {
  const banco = memoria(), corpo = JSON.stringify(LOTE), r = await chamar('/registro', corpo, { banco });
  assert.equal(r.status, 204);
  assert.deepEqual(banco.lotes, [{ ...LOTE, eventos: JSON.stringify(LOTE.eventos), recebidoEm: '2026-12-29T23:59:00.000Z' }]);
  assert.equal(banco.uso['2026-12-29 bytes'], corpo.length);
});
// Letra acentuada ocupa 2 bytes: a conta é em bytes, não em letras.
const loteDe = (bytes) => { const base = JSON.stringify({ ...LOTE, eventos: ['é'] }); return base.replace('é', `é${'a'.repeat(bytes - Buffer.byteLength(base))}`); };
test('lote de 20.000 bytes passa e de 20.001 devolve 413', async () => {
  assert.equal((await chamar('/registro', loteDe(20000))).status, 204);
  await deuErro(await chamar('/registro', loteDe(20001)), 413, 'grande');
});
test('lote que faria o dia passar de 4 MB devolve 429 e não é gravado', async () => {
  const banco = memoria({ uso: { '2026-12-29 bytes': 3_990_000 } });
  await deuErro(await chamar('/registro', loteDe(10001), { banco }), 429, 'limite');
  assert.equal(banco.lotes.length, 0);
});
test('a trava do registro conta o que é gravado, não o que chegou', async () => {
  // 1e20 ocupa 4 letras no pedido e 21 no banco.
  const banco = memoria(), eventos = `[${Array(100).fill('1e20').join()}]`;
  await chamar('/registro', `{"partida":"a","versao":"b","mapa":"c","eventos":${eventos}}`, { banco });
  assert.ok(banco.uso['2026-12-29 bytes'] >= banco.lotes[0].eventos.length);
});
test('lote com campo a mais, campo do tipo errado ou fora de JSON devolve 400', async () => {
  const banco = memoria();
  for (const corpo of [JSON.stringify({ ...LOTE, nome: 'k a u e' }), JSON.stringify({ ...LOTE, eventos: 'x' }), JSON.stringify({ ...LOTE, partida: 1 }),
    JSON.stringify({ ...LOTE, versao: undefined }), JSON.stringify({ ...LOTE, mapa: 'm'.repeat(101) }), '{', 'null', '[]']) {
    await deuErro(await chamar('/registro', corpo, { banco }), 400, 'lote');
  }
  assert.equal(banco.lotes.length, 0);
});
test('erro no banco devolve 502 e nunca chama a IA', async () => {
  const { ia, chamadas } = whisper({ text: 'oi' }), banco = memoria({ quebra: true });
  await deuErro(await chamar('/ouvir', som(1), { banco, ia }), 502, 'fora');
  await deuErro(await chamar('/registro', JSON.stringify(LOTE), { banco }), 502, 'fora');
  await deuErro(await chamar('/estado', undefined, { banco }), 502, 'fora');
  assert.equal(chamadas.length, 0);
  // O ligada() responde, mas a soma falha: sem saber o gasto do dia, o som não vai.
  const meio = { ...memoria(), somar: async () => { throw new Error('banco fora'); } };
  await deuErro(await chamar('/ouvir', som(1), { banco: meio, ia }), 502, 'fora');
  assert.equal(chamadas.length, 0);
});
test('toda resposta leva o CORS da origem do site, inclusive as de erro', async () => {
  const rs = await Promise.all([
    chamar('/estado'), chamar('/estado', undefined, { origem: 'https://outro.example' }), chamar('/ouvir', som(1)), chamar('/ouvir', som(11)), chamar('/ouvir', som(1), { ia: whisper(falha).ia }),
    chamar('/registro', JSON.stringify(LOTE)), chamar('/registro', '{'), chamar('/nada'), chamar('/ouvir'), chamar('/estado', undefined, { banco: memoria({ quebra: true }) }),
    chamar('/ouvir', som(1), { limite: { limit: async () => ({ success: false }) } }),
  ]);
  assert.deepEqual(rs.map((r) => r.status), [200, 403, 200, 413, 502, 204, 400, 404, 405, 502, 429]);
  for (const r of rs) { assert.equal(r.headers.get('access-control-allow-origin'), ORIGEM, `${r.status}`); assert.equal(r.headers.get('cache-control'), 'no-store'); }
});
test('o limite por IP vale para os dois POST e não para o estado', async () => {
  const chaves = [], limite = { limit: async ({ key }) => { chaves.push(key); return { success: false }; } }, banco = memoria();
  await deuErro(await chamar('/ouvir', som(1), { limite, banco }), 429, 'ocupado');
  await deuErro(await chamar('/registro', JSON.stringify(LOTE), { limite, banco }), 429, 'ocupado');
  assert.deepEqual(chaves, ['203.0.113.7', '203.0.113.7']); assert.deepEqual(banco.feito, []);
  assert.equal((await chamar('/estado', undefined, { limite })).status, 200); assert.equal(chaves.length, 2);
});
test('limitador quebrado não para a voz: a trava do dia continua valendo', async () => {
  assert.equal((await chamar('/ouvir', som(1), { limite: { limit: async () => { throw new Error('x'); } } })).status, 200);
});
test('limpar apaga o que tem mais de 90 dias', async () => {
  const banco = memoria();
  for (const recebidoEm of ['2026-09-30T00:09:00.000Z', '2026-09-30T00:11:00.000Z', '2026-12-28T00:00:00.000Z']) banco.lotes.push({ recebidoEm });
  await limpar({ banco, agora: new Date('2026-12-29T00:10:00Z') });
  assert.deepEqual(banco.lotes.map((l) => l.recebidoEm), ['2026-09-30T00:11:00.000Z', '2026-12-28T00:00:00.000Z']);
});
