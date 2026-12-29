import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarInterprete, comandos, precisaWhisper } from './interprete.mjs';
import { criarRegistro } from './registro.mjs';

const interpretar = criarInterprete(JSON.parse(readFileSync(new URL('./nomes.fixture.json', import.meta.url))));
const jogo = (id, { bloqueios = [], eles = [], nos = [] } = {}) => ({ id, mapa: 'Hideout', bloqueios, eles, nos });
function novo(op = {}) {
  const lotes = []; let n = 0;
  const registro = criarRegistro({ versao: 'b1', interpretar, enviar: (l) => lotes.push(l), sortear: () => `sorteio${++n}`, completo: false, permitido: () => true, ...op });
  registro.estado(jogo(1));
  return { registro, lotes };
}
// O que a faixa manda de cada fala, com as regras de verdade.
const falou = (texto, extra = {}) => {
  const partes = interpretar(texto);
  return { texto, fez: comandos(partes, 'bloqueios').filter((c) => c.faz === 'marca').map((c) => `${c.grupo}:${c.nome}`), procurou: precisaWhisper(partes), ...extra };
};
const eventos = (lotes) => lotes.flatMap((l) => l.eventos);

test('fala que marcou guarda o texto a partir do comando, dos três ouvidos, com as marcações e o tempo', () => {
  const { registro, lotes } = novo();
  registro.fala(falou('minha senha é tal o inimigo pegou o Block', { ingles: 'my password enemy Brock', whisper: 'Minha senha é tal, o inimigo pegou o Brock.', ms: 1420 }));
  registro.fechar();
  assert.deepEqual(lotes, [{ partida: 'sorteio1', versao: 'b1', mapa: 'Hideout', eventos: [
    { tipo: 'fala', texto: 'inimigo pegou o block', ingles: 'enemy brock', whisper: 'inimigo pegou o brock', fez: ['eles:Brock'], ms: 1420 },
  ] }]);
});
test('fala que só procurou um nome também guarda o texto', () => {
  const { registro, lotes } = novo();
  registro.fala(falou('o inimigo pegou o xyzw', { whisper: 'não sei' })); registro.fechar();
  assert.deepEqual(eventos(lotes), [{ tipo: 'fala', texto: 'inimigo pegou o xyzw', procurou: true, fez: [] }]);
});
test('continuação da fala anterior guarda os nomes e o grupo herdado', () => {
  const { registro, lotes } = novo();
  registro.fala({ texto: 'e a Bia', grupo: 'bloqueios', fez: ['bloqueios:Bea'] }); registro.fechar();
  assert.deepEqual(eventos(lotes), [{ tipo: 'fala', texto: 'e a bia', grupo: 'bloqueios', fez: ['bloqueios:Bea'] }]);
});
test('"desfaz" é guardado', () => {
  const { registro, lotes } = novo();
  registro.fala({ texto: 'desfaz', fez: ['desfaz:Emz'] }); registro.fechar();
  assert.deepEqual(eventos(lotes), [{ tipo: 'fala', fez: ['desfaz:Emz'] }]);
});
test('conversa vira só uma contagem, mesmo com palavra de comando no meio', () => {
  const { registro, lotes } = novo();
  for (const t of ['a Ana mora na rua doze e eles brigaram ontem de novo por causa do divórcio', 'que legal isso daí', 'eles foram embora']) registro.fala(falou(t));
  registro.fechar();
  assert.deepEqual(eventos(lotes), [{ tipo: 'semComando', falas: 3 }]);
});
test('com o registro completo, guarda também o texto das falas sem comando', () => {
  const { registro, lotes } = novo({ completo: true });
  registro.fala(falou('meus times pegaram algo', { ingles: 'my times' })); registro.fechar();
  assert.equal(eventos(lotes)[0].texto, 'meus times pegaram algo'); assert.equal(eventos(lotes)[0].ingles, 'my times');
});
test('o que mudou na mão vira evento, e a marcação da voz não', () => {
  const { registro, lotes } = novo();
  registro.estado(jogo(1, { bloqueios: ['Mico'] }), { daVoz: true });
  registro.estado(jogo(1, { bloqueios: ['Mico'] }));
  registro.estado(jogo(1, { eles: ['Brock'] }));
  registro.fechar();
  assert.deepEqual(eventos(lotes), [{ tipo: 'mao', pos: ['eles:Brock'], tirou: ['bloqueios:Mico'] }]);
});
test('partida nova fecha o lote e sorteia outro código; fechar duas vezes envia uma', () => {
  const { registro, lotes } = novo();
  registro.fala(falou('inimigo Piper')); registro.estado(jogo(2)); registro.fala(falou('inimigo Bull'));
  registro.fechar(); registro.fechar();
  assert.deepEqual(lotes.map((l) => [l.partida, l.eventos.length]), [['sorteio1', 1], ['sorteio2', 1]]);
});
test('o Draft esvaziado pela partida nova não parece correção na mão', () => {
  const { registro, lotes } = novo();
  registro.estado(jogo(1, { eles: ['Brock'] }), { daVoz: true }); registro.estado(jogo(2)); registro.fechar();
  assert.deepEqual(lotes, []);
});
test('sem permissão nada é guardado nem enviado, nem o que já esperava', () => {
  let pode = false;
  const { registro, lotes } = novo({ permitido: () => pode });
  registro.fala(falou('inimigo Piper')); registro.fala(falou('que legal')); registro.estado(jogo(1, { eles: ['Bull'] }));
  pode = true; registro.fechar(); assert.deepEqual(lotes, []);
  registro.fala(falou('inimigo Piper')); pode = false; registro.fechar(); pode = true; registro.fechar();
  assert.deepEqual(lotes, []);
});
test('lote perto de 20 KB sai, e os eventos seguintes abrem outro com o mesmo código', () => {
  const { registro, lotes } = novo({ completo: true });
  for (let i = 0; i < 60; i++) registro.fala(falou(`frase ${i} ${'çã '.repeat(400)}`));
  registro.fechar();
  assert.ok(lotes.length > 1); assert.equal(eventos(lotes).length, 60); assert.deepEqual([...new Set(lotes.map((l) => l.partida))], ['sorteio1']);
  for (const l of lotes) assert.ok(Buffer.byteLength(JSON.stringify(l)) <= 20000);
});
