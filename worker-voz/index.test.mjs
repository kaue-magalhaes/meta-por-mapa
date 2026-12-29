// worker-voz/index.test.mjs
// O SQL de verdade, no SQLite do Node, com a parte do D1 que a Worker usa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { bancoDe } from './index.mjs';

const ESQUEMA = readFileSync(new URL('./esquema.sql', import.meta.url), 'utf8');
function novo() {
  const db = new DatabaseSync(':memory:');
  db.exec(ESQUEMA);
  const d1 = { prepare: (sql) => { const s = db.prepare(sql); let v = []; return { bind(...x) { v = x; return this; }, first: async (c) => { const l = s.get(...v); return c ? l?.[c] : l; }, run: async () => s.run(...v) }; } };
  return { db, banco: bancoDe(d1) };
}

test('somar cria o dia, acumula e não mistura segundos com bytes', async () => {
  const { banco } = novo();
  assert.equal(await banco.somar('2026-12-29', 'segundos', 5), 5);
  assert.equal(await banco.somar('2026-12-29', 'segundos', 3), 8);
  assert.equal(await banco.somar('2026-12-29', 'bytes', 100), 100);
  assert.equal(await banco.somar('2026-12-30', 'segundos', 1), 1);
  await assert.rejects(banco.somar('2026-12-30', 'dia', 1));
});
test('a voz nasce ligada, e rodar o esquema de novo não religa', async () => {
  const { db, banco } = novo();
  assert.equal(await banco.ligada(), true);
  db.exec("UPDATE ajustes SET valor = 0 WHERE chave = 'ligada'"); db.exec(ESQUEMA);
  assert.equal(await banco.ligada(), false);
});
test('o lote é gravado como texto e a limpeza apaga pela data', async () => {
  const { db, banco } = novo();
  for (const recebidoEm of ['2026-09-01T00:00:00.000Z', '2026-12-29T00:00:00.000Z']) await banco.gravar({ recebidoEm, partida: "a'); DROP TABLE lotes; --", versao: 'b1', mapa: 'Hideout', eventos: '[]' });
  await banco.apagarAntesDe('2026-10-01T00:00:00.000Z');
  assert.deepEqual(db.prepare('SELECT recebido_em, partida, versao, mapa, eventos FROM lotes').all().map((l) => ({ ...l })),
    [{ recebido_em: '2026-12-29T00:00:00.000Z', partida: "a'); DROP TABLE lotes; --", versao: 'b1', mapa: 'Hideout', eventos: '[]' }]);
});
