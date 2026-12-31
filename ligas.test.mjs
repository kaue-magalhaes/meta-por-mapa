import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LIGAS } from './ligas.mjs';

test('as ligas cobrem as faixas do Bronze ao Pro sem buraco nem sobreposição', () => {
  assert.equal(LIGAS[0].faixa, 1);
  for (let i = 0; i < LIGAS.length - 1; i++) assert.equal(LIGAS[i].ate, LIGAS[i + 1].faixa);
  assert.equal(LIGAS.at(-1).ate, null);
});

test('o fundo de cada liga é outra liga que existe', () => {
  const ids = LIGAS.map((l) => l.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const l of LIGAS) {
    assert.ok(ids.includes(l.fundo), `${l.id} sem fundo`);
    assert.notEqual(l.fundo, l.id);
  }
});
