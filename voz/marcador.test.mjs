import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarInterprete } from './interprete.mjs';
import { criarMarcador } from './marcador.mjs';

const interpretar = criarInterprete(JSON.parse(readFileSync(new URL('./nomes.fixture.json', import.meta.url))));
const MAXIMO = { bloqueios: 6, eles: 3, nos: 3 };

// Um Draft em memória, com relógio na mão: nada aqui espera de verdade.
function mesaDeTeste({ whisper = [] } = {}) {
  let agora = 0;
  const esperas = [];
  const respirar = async () => { for (let i = 0; i < 20; i++) await null; };
  const andar = async (ms) => {
    const fim = agora + ms;
    await respirar();
    for (;;) {
      const proxima = esperas.filter((e) => e.t <= fim).sort((a, b) => a.t - b.t)[0];
      if (!proxima) break;
      esperas.splice(esperas.indexOf(proxima), 1);
      agora = proxima.t;
      proxima.ok();
      await respirar();
    }
    agora = fim;
  };
  let p = { id: 1, mapa: 'Hideout', marcando: 'bloqueios', bloqueios: [], eles: [], nos: [] };
  let feitos = [];
  // Como na página: grupo cheio passa a vez.
  const andarVez = () => { if (p[p.marcando].length >= MAXIMO[p.marcando]) p.marcando = ['eles', 'nos', 'bloqueios'].find((g) => p[g].length < MAXIMO[g]) ?? p.marcando; };
  const mesa = {
    partida: () => structuredClone(p),
    nomePt: (n) => n,
    marcar(nome, _, g) {
      if (Object.keys(MAXIMO).some((x) => p[x].includes(nome))) return `${nome} já está no Draft.`;
      if (p[g].length >= MAXIMO[g]) return 'Cheio.';
      p[g].push(nome);
      feitos.push([g, nome]);
      andarVez();
      return '';
    },
    desmarcar(g, nome) { p[g] = p[g].filter((n) => n !== nome); feitos = feitos.filter((f) => f[1] !== nome); },
    desfazer() {
      const f = feitos.at(-1);
      if (f) mesa.desmarcar(...f);
      return f && { grupo: f[0], nome: f[1] };
    },
    trocarGrupo(g) { p.marcando = g; andarVez(); },
    nova() { p = { ...p, id: p.id + 1, bloqueios: [], eles: [], nos: [] }; feitos = []; },
  };
  const descansos = [], avisos = [], falas = [], estados = [], perguntas = [];
  const tela = { frase: () => () => null, aviso: (t, erro) => avisos.push(erro ? `! ${t}` : t), ouvi: (t) => avisos.push(`ouvi ${t}`), descansar: () => descansos.push(1) };
  const registro = { fala: (f) => falas.push(f), estado: (x, o) => estados.push([x, o]) };
  const marcador = criarMarcador({
    mesa, tela, registro, interpretar,
    esperar: (ms) => new Promise((ok) => esperas.push({ t: agora + ms, ok })),
    perguntar: () => new Promise((ok) => {
      const responder = (texto) => ok({ texto, ms: 900 });
      perguntas.push(responder);
      if (whisper.length) responder(whisper.shift());
    }),
  });
  const falar = (texto, ingles = '') => { marcador.final({ texto, comecou: agora, terminou: agora, demora: 500, ingles: () => ingles, som: async () => 'wav' }); };
  return { mesa, marcador, descansos, avisos, falas, estados, perguntas, andar, falar, draft: () => ({ bloqueios: p.bloqueios, eles: p.eles, nos: p.nos }) };
}

test('três nomes numa fala entram os três, e "desfaz" tira só o último', async () => {
  const t = mesaDeTeste();
  t.falar('bloqueados Bibi, Griff e Emz'); await t.andar(1000);
  assert.deepEqual(t.draft().bloqueios, ['Bibi', 'Griff', 'Emz']);
  t.falar('desfaz'); await t.andar(1000);
  assert.deepEqual(t.draft().bloqueios, ['Bibi', 'Griff']);
  assert.ok(t.avisos.includes('Emz saiu.'));
  assert.deepEqual(t.falas.map((f) => f.fez), [['bloqueios:Bibi', 'bloqueios:Griff', 'bloqueios:Emz'], ['desfaz:Emz']]);
});

test('nome que já está no Draft avisa e não muda nada', async () => {
  const t = mesaDeTeste(); t.mesa.marcar('Brock', null, 'bloqueios');
  t.falar('inimigo pegou o Brock'); await t.andar(1000);
  assert.deepEqual(t.draft(), { bloqueios: ['Brock'], eles: [], nos: [] });
  assert.ok(t.avisos.includes('Brock já está no Draft.'));
  assert.deepEqual(t.falas[0].fez, []);
});

test('o nome que falta vem do segundo ouvido ou do Whisper', async () => {
  const a = mesaDeTeste(); a.falar('o inimigo pegou o xyzw', 'Squeak'); await a.andar(1000);
  assert.deepEqual(a.draft().eles, ['Squeak']); assert.equal(a.perguntas.length, 0);
  const t = mesaDeTeste({ whisper: ['O inimigo pegou o Darryl'] });
  t.falar('o inimigo pegou o xyzw'); await t.andar(1000);
  assert.deepEqual(t.draft().eles, ['Darryl']);
  assert.ok(t.avisos.includes('Procurando o nome…'));
  assert.deepEqual([t.falas[0].procurou, t.falas[0].whisper, t.falas[0].ms], [true, 'O inimigo pegou o Darryl', 900]);
});

test('fala sem comando não pergunta ao Whisper', async () => {
  const t = mesaDeTeste(); t.falar('eles foram embora'); t.falar('que legal isso daí'); await t.andar(1000);
  assert.equal(t.perguntas.length, 0);
  assert.deepEqual(t.draft(), { bloqueios: [], eles: [], nos: [] });
});

test('sem resposta do Whisper, a faixa diz que não achou', async () => {
  const t = mesaDeTeste({ whisper: [''] }); t.falar('o inimigo pegou o xyzw'); await t.andar(1000);
  assert.deepEqual(t.draft().eles, []);
  assert.ok(t.avisos.some((a) => a.startsWith('! Não achei')));
});

for (const [quando, fazer] of [
  ['da partida nova', (t) => t.mesa.nova()],
  ['da voz desligada', (t) => t.marcador.parar()],
  ['do "desfaz" falado', (t) => t.falar('desfaz')],
  ['de um nome tirado na mão', (t) => t.mesa.desmarcar('bloqueios', 'Bibi')],
]) {
  test(`resposta do Whisper que chega depois ${quando} não vale`, async () => {
    const t = mesaDeTeste(); t.mesa.marcar('Bibi', null, 'bloqueios');
    t.falar('o inimigo pegou o xyzw'); await t.andar(300);
    assert.equal(t.perguntas.length, 1);
    fazer(t); await t.andar(200);
    t.perguntas[0]('O inimigo pegou o Darryl'); await t.andar(2000);
    assert.deepEqual(t.draft().eles, []);
  });
}

test('"desfaz" sem nada para desfazer também cancela a procura', async () => {
  const t = mesaDeTeste(); t.falar('o inimigo pegou o xyzw'); await t.andar(300);
  t.falar('desfaz'); await t.andar(200);
  t.perguntas[0]('O inimigo pegou o Darryl'); await t.andar(2000);
  assert.deepEqual(t.draft().eles, []);
});

test('nome parado 300 ms no texto parcial entra antes do fim', async () => {
  const t = mesaDeTeste();
  t.marcador.parcial('inimigo pegou Piper');
  await t.andar(299); assert.deepEqual(t.draft().eles, []);
  await t.andar(1); assert.deepEqual(t.draft().eles, ['Piper']);
  t.falar('inimigo pegou Piper'); await t.andar(1000);
  assert.deepEqual(t.draft().eles, ['Piper']);
  assert.deepEqual(t.falas[0].fez, ['eles:Piper']);
  assert.ok(!t.avisos.some((a) => a.includes('já está')));
});

test('nome que o texto final não confirma sai', async () => {
  const t = mesaDeTeste();
  t.marcador.parcial('inimigo pegou Bo'); await t.andar(300); assert.deepEqual(t.draft().eles, ['Bo']);
  t.falar('inimigo pegou Bolt'); await t.andar(1000); assert.deepEqual(t.draft().eles, ['Bolt']);
});

test('nome cedo não entra em outra partida nem com a voz desligada', async () => {
  for (const mudar of [(t) => t.mesa.nova(), (t) => t.marcador.parar()]) {
    const t = mesaDeTeste(); t.marcador.parcial('inimigo pegou Piper'); await t.andar(100);
    mudar(t); await t.andar(1000);
    assert.deepEqual(t.draft().eles, []);
  }
});

test('a fala depois da pausa continua no mesmo grupo, mas não em outra partida', async () => {
  const t = mesaDeTeste(); t.falar('bloqueados Bull e Bo'); await t.andar(3000);
  t.falar('e a Bia'); await t.andar(1000);
  assert.deepEqual(t.draft().bloqueios, ['Bull', 'Bo', 'Bea']);
  assert.equal(t.falas[1].grupo, 'bloqueios');
  t.mesa.nova(); t.falar('e a Bia'); await t.andar(1000);
  assert.deepEqual(t.draft().bloqueios, []);
});

test('toda marcação da voz chega ao registro como da voz', async () => {
  const t = mesaDeTeste(); t.falar('inimigo Piper'); await t.andar(1000);
  const marcou = t.estados.find(([p]) => p.eles.includes('Piper'));
  assert.deepEqual(marcou[1], { daVoz: true });
});

test('frase que o Chrome encerra sem texto deixa quem já entrou e limpa a faixa', async () => {
  const t = mesaDeTeste();
  t.marcador.parcial('inimigo pegou Piper'); await t.andar(300);
  t.falar(''); await t.andar(100);
  assert.equal(t.descansos.length, 1);
  assert.deepEqual(t.falas, []);
  t.falar('meu time pegou Bull'); await t.andar(1000);
  assert.deepEqual(t.draft(), { bloqueios: [], eles: ['Piper'], nos: ['Bull'] });
});

test('procura cancelada não deixa a faixa presa em "Procurando o nome…"', async () => {
  for (const cancelar of [(t) => t.mesa.nova(), (t) => t.mesa.desmarcar('bloqueios', 'Bibi')]) {
    const t = mesaDeTeste(); t.mesa.marcar('Bibi', null, 'bloqueios');
    t.falar('o inimigo pegou o xyzw'); await t.andar(300);
    cancelar(t); t.perguntas[0]('O inimigo pegou o Darryl'); await t.andar(100);
    assert.equal(t.descansos.length, 1);
  }
});

test('nome que entrou cedo e a pessoa tirou na mão não volta com o texto final', async () => {
  const t = mesaDeTeste();
  t.marcador.parcial('inimigo pegou Piper'); await t.andar(300);
  t.mesa.desmarcar('eles', 'Piper');
  t.falar('inimigo pegou Piper'); await t.andar(1000);
  assert.deepEqual(t.draft().eles, []);
});

test('nome que entrou cedo e o texto final tirou volta quando o Whisper confirma', async () => {
  const t = mesaDeTeste({ whisper: ['Bloqueado Nori, Edgar, Stu'] });
  t.marcador.parcial('bloqueado Nori Edgar'); await t.andar(400);
  assert.deepEqual(t.draft().bloqueios, ['Nori', 'Edgar']);
  t.falar('bloqueado Nori édiga Steel'); await t.andar(2000); // registro de 30/12/2026
  assert.deepEqual(t.draft().bloqueios, ['Nori', 'Edgar', 'Stu']);
  assert.deepEqual(t.falas[0].fez, ['bloqueios:Nori', 'bloqueios:Edgar', 'bloqueios:Stu']);
});

test('o último nome do grupo, entrando cedo, passa a vez adiante', async () => {
  const t = mesaDeTeste(); t.mesa.marcar('Bull', null, 'eles'); t.mesa.marcar('Bo', null, 'eles');
  t.marcador.parcial('inimigo pegou Piper'); await t.andar(300);
  t.falar('inimigo pegou Piper'); await t.andar(1000);
  assert.equal(t.mesa.partida().marcando, 'nos');
});
