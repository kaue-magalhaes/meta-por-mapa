import test from 'node:test';
import assert from 'node:assert/strict';
import { wavBase64, fim } from './som.mjs';
import { responder } from '../worker-voz/responder.mjs';

test('um segundo de som vira um WAV de 32.044 bytes, sem estouro', () => {
  const x = new Float32Array(16000); x[0] = 1.5; x[1] = -1.5; x[2] = 0.5;
  const b = Buffer.from(wavBase64(x), 'base64');
  assert.equal(b.length, 32044); assert.equal(b.toString('latin1', 0, 4), 'RIFF');
  assert.deepEqual([b.readInt16LE(44), b.readInt16LE(46), b.readInt16LE(48)], [32767, -32767, 16383]);
});
test('só o fim do som é mandado, até 10 segundos', () => {
  const x = new Float32Array(160_002).map((_, i) => i);
  assert.equal(fim(x).length, 160_000); assert.equal(fim(x)[0], 2); assert.equal(fim(new Float32Array(5)).length, 5);
});
test('a Worker aceita o maior som que a página manda', async () => {
  const banco = { ligada: async () => true, somar: async (_, __, n) => n };
  const pedido = new Request('https://w.example/ouvir', { method: 'POST', headers: { origin: 'https://s.example' }, body: `contexto\n${wavBase64(fim(new Float32Array(200_000)))}` });
  const r = await responder(pedido, { origem: 'https://s.example', ia: async () => ({ text: 'oi' }), banco, agora: new Date() });
  assert.equal(r.status, 200);
});
