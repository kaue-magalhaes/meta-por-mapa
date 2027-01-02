import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COEF_FORCA, COEF_CONFRONTO, FORCA_VEZES_CONFRONTO, SD_SEM_MARGEM, pesoNoDraft, confrontoLido, recomendar, comEmpate, countersLivres, desempatar, chanceDoTime, leitura, maiorPerigo, quemGanhaDele, compactarTabela, expandirTabela, mapaNaLiga, regrasDaLiga } from './draft.mjs';

// Mapa de brinquedo. A ganha de E por uma ponta (+0,01) e perde pela outra (E contra A
// +0,03, com a força de A de volta): pela conta da nota, A perde de E. B ganha de E e de F
// pelas duas pontas. C não tem número contra ninguém. D tem força mas não está na tier
// list (pouco jogado).
const brinquedo = {
  brawlers: [
    { nome: 'A', uso: 0.2, sd: 0.01 },
    { nome: 'B', uso: 0.1, sd: 0.01 },
    { nome: 'C', uso: 0.1, sd: 0.01 },
    { nome: 'E', uso: 0.3, sd: 0.01 },
    { nome: 'F', uso: 0.1, sd: 0.01 },
  ],
  forca: { A: 0.02, B: 0.01, C: 0.015, D: 0.005, E: 0, F: 0.01 },
  tabela: {
    A: { E: 0.01 },
    E: { A: 0.03, B: -0.02 },
    B: { E: 0.01, F: 0.03 },
    F: { A: 0.04, B: -0.01 },
  },
};

// Recorte do Double Swoosh (Arco duplo) no Ranqueado de 15/11/2026, fixo aqui para o teste
// não depender do mapa estar na rotação. A linha do Mr. P contra a Emz é -0,053, e uma
// ponta só dizia "contra Emz -5,3". Com a força de volta nas duas pontas, a conta dá
// ((-0,053 + 0,0496) - (-0,082 + 0,0668)) / 2 = +0,0059.
const arcoDuplo = {
  brawlers: [
    { nome: 'Emz', uso: 0.0544, sd: 0.0034 },
    { nome: 'Mr. P', uso: 0.0227, sd: 0.0051 },
  ],
  forca: { 'Mr. P': 0.0668, Emz: 0.0496 },
  tabela: { 'Mr. P': { Emz: -0.053 }, Emz: { 'Mr. P': -0.082 } },
};

test('motivo usa as duas pontas: Mister P ganha de Emz em Double Swoosh', () => {
  const m = arcoDuplo;
  const r = recomendar(m, new Set(), ['Emz'], 200).find((x) => x.nome === 'Mr. P');
  assert.equal(r.motivo.tipo, 'ganha');
  assert.equal(r.motivo.contra, 'Emz');
  assert.ok(Math.abs(r.motivo.valor - 0.006) < 0.002); // +0,6 ponto
});

test('motivo não segue uma ponta só: A perde de E mesmo com a linha dele positiva', () => {
  const a = recomendar(brinquedo, new Set(['E']), ['E'], Infinity).find((r) => r.nome === 'A');
  assert.equal(a.motivo.tipo, 'perde');
  assert.equal(a.motivo.contra, 'E');
  assert.ok(Math.abs(a.motivo.valor - confrontoLido(brinquedo, 'A', 'E')) < 1e-12);
  assert.ok(!('pesou' in a));
});

test('motivo perde mostra o pior confronto quando nenhum é positivo', () => {
  // A contra E: (0,01 - 0,05) / 2 = -0,02. A contra F: só a volta, -(0,04 + 0,02) = -0,06.
  const a = recomendar(brinquedo, new Set(['E', 'F']), ['E', 'F'], Infinity).find((r) => r.nome === 'A');
  assert.equal(a.motivo.tipo, 'perde');
  assert.equal(a.motivo.contra, 'F');
  assert.ok(Math.abs(a.motivo.valor - -0.06) < 1e-12);
});

test('motivo ganha mostra o maior confronto positivo', () => {
  // B contra E: (0,01 - (-0,02 + 0,01)) / 2 = 0,01. B contra F: (0,04 - 0) / 2 = 0,02.
  const b = recomendar(brinquedo, new Set(['E', 'F']), ['E', 'F'], Infinity).find((r) => r.nome === 'B');
  assert.deepEqual({ ...b.motivo, valor: Math.round(b.motivo.valor * 1e6) / 1e6 }, { tipo: 'ganha', contra: 'F', valor: 0.02 });
});

// X ganha 4 pontos de Brock e perde para Edgar o que o teste disser. Força zero em todos: o
// confronto lido é o da tabela.
const ganhaEPerde = (derrota) => ({
  brawlers: [{ nome: 'X', uso: 0.1, sd: 0.01 }, { nome: 'Y', uso: 0.1, sd: 0.01 }],
  forca: { X: 0.02, Y: 0.01, Brock: 0, Edgar: 0 },
  tabela: { X: { Brock: 0.04, Edgar: -derrota } },
});
const INIMIGOS = ['Brock', 'Edgar'];

test('motivo ganha leva junto a pior derrota de 3 pontos ou mais', () => {
  const motivo = (derrota) => recomendar(ganhaEPerde(derrota), new Set(INIMIGOS), INIMIGOS).find((r) => r.nome === 'X').motivo;
  assert.deepEqual(motivo(0.03), { tipo: 'ganha', contra: 'Brock', valor: 0.04, perde: { contra: 'Edgar', valor: -0.03 } });
  assert.deepEqual(motivo(0.029), { tipo: 'ganha', contra: 'Brock', valor: 0.04 });
});

test('a derrota no motivo não muda a nota: ela segue a do pesoNoDraft', () => {
  const m = ganhaEPerde(0.05);
  for (const r of recomendar(m, new Set(INIMIGOS), INIMIGOS)) assert.equal(r.nota, pesoNoDraft(m)(r.nome, INIMIGOS));
});

test('motivo sem quando não há inimigo nem dado', () => {
  const semInimigo = recomendar(brinquedo, new Set(), [], Infinity);
  assert.ok(semInimigo.every((r) => r.motivo.tipo === 'sem'));
  const c = recomendar(brinquedo, new Set(['E']), ['E'], Infinity).find((r) => r.nome === 'C');
  assert.deepEqual(c.motivo, { tipo: 'sem' });
});

test('sinal do motivo bate com o termo de confronto da nota', () => {
  const peso = pesoNoDraft(brinquedo);
  for (const inimigos of [['E'], ['F'], ['E', 'F']]) {
    for (const r of recomendar(brinquedo, new Set(inimigos), inimigos, Infinity)) {
      if (r.motivo.tipo === 'sem') continue;
      const termo = peso(r.nome, [r.motivo.contra]) - peso(r.nome, []);
      assert.equal(Math.sign(r.motivo.valor), Math.sign(termo), `${r.nome} contra ${r.motivo.contra}`);
      assert.equal(r.motivo.tipo, termo > 0 ? 'ganha' : 'perde', `${r.nome} contra ${r.motivo.contra}`);
    }
  }
});

test('recomendar ordena pela nota e corta em quantos', () => {
  const peso = pesoNoDraft(brinquedo);
  const r = recomendar(brinquedo, new Set(['E']), ['E'], 2);
  assert.equal(r.length, 2);
  const notas = Object.keys(brinquedo.forca).filter((n) => n !== 'E').map((n) => peso(n, ['E'])).sort((a, b) => b - a);
  assert.deepEqual(r.map((x) => x.nota), notas.slice(0, 2));
});

// O mesmo brinquedo com a nota da tier list (freio por uso): A é forte mas quase ninguém
// usa, e a nota dele cai a zero.
const comNota = { ...brinquedo, nota: { ...brinquedo.forca, A: 0 } };

test('recomendar ordena pela nota da tier list quando o mapa tem uma', () => {
  const ordem = recomendar(comNota, new Set(), [], Infinity).map((r) => r.nome);
  assert.ok(ordem.indexOf('A') > ordem.indexOf('B'), ordem.join(','));
  assert.equal(recomendar(brinquedo, new Set(), [], Infinity)[0].nome, 'A');
  // O confronto continua o mesmo: só a parte da força troca.
  const a = recomendar(comNota, new Set(['E']), ['E'], Infinity).find((r) => r.nome === 'A');
  assert.ok(Math.abs(a.nota - (pesoNoDraft(brinquedo)('A', ['E']) - COEF_FORCA * 0.02)) < 1e-12);
});

test('chanceDoTime não usa a nota da tier list, só a força calibrada', () => {
  assert.equal(chanceDoTime(comNota, ['A'], ['E']), chanceDoTime(brinquedo, ['A'], ['E']));
});

test('recomendar inclui brawler sem posição na tier list', () => {
  const d = recomendar(brinquedo, new Set(), [], Infinity).find((r) => r.nome === 'D');
  assert.equal(d.pos, undefined);
  assert.equal(d.sd, SD_SEM_MARGEM);
  assert.equal(recomendar(brinquedo, new Set(), [], Infinity).find((r) => r.nome === 'B').pos, 2);
});

test('quemGanhaDele ordena por confrontoLido e ignora quem está fora', () => {
  // Contra A: F +0,06 (só a linha dele), E +0,02 ((0,05 - 0,01) / 2); B, C e D sem número.
  const contraA = quemGanhaDele(brinquedo, 'A', new Set(['A']));
  assert.deepEqual(contraA.map(([n]) => n), ['F', 'E']);
  assert.ok(contraA.every(([n, v]) => Math.abs(v - confrontoLido(brinquedo, n, 'A')) < 1e-12));
  assert.deepEqual(quemGanhaDele(brinquedo, 'A', new Set(['A', 'F'])).map(([n]) => n), ['E']);
  // Contra F: B +0,02 e A -0,06. Negativo não entra.
  assert.deepEqual(quemGanhaDele(brinquedo, 'F', new Set(['F'])).map(([n]) => n), ['B']);
  assert.deepEqual(quemGanhaDele(brinquedo, 'F', new Set(['F', 'B'])), []);
});

test('maiorPerigo é null com um inimigo só', () => {
  assert.equal(maiorPerigo(brinquedo, ['E']), null);
  assert.equal(maiorPerigo(brinquedo, []), null);
  assert.equal(maiorPerigo(brinquedo, ['E', 'F']), 'F');
});

test('comEmpate põe o seu forte na frente dentro do grupo empatado', () => {
  const lista = [
    { nome: 'X', nota: 0.1, sd: 0.01 },
    { nome: 'Y', nota: 0.09, sd: 0.01 },
    { nome: 'Z', nota: 0.0, sd: 0.01 },
  ];
  // X e Y empatam: 0,01 < 3,88 * hypot(0,01, 0,01). Z fica fora do grupo.
  assert.ok(0.01 < COEF_FORCA * Math.hypot(0.01, 0.01));
  const r = comEmpate(lista, { seuForte: (n) => n === 'Y' || n === 'Z', recorde: () => 0 });
  assert.deepEqual(r.lista.map((x) => x.nome), ['Y', 'X', 'Z']);
  assert.equal(r.empatados, 2);
  const porRecorde = comEmpate(lista, { seuForte: () => false, recorde: (n) => ({ X: 100, Y: 500 }[n] ?? 0) });
  assert.deepEqual(porRecorde.lista.map((x) => x.nome), ['Y', 'X', 'Z']);
  const semPerfil = comEmpate(lista, { seuForte: () => false, recorde: () => 0 });
  assert.deepEqual(semPerfil.lista.map((x) => x.nome), ['X', 'Y', 'Z']);
});

test('leitura separa quem caça e quem evita pelo corte, e avisa sem dado', () => {
  // B contra E +0,01 (abaixo do corte de 0,015) e contra F +0,02.
  assert.deepEqual(leitura(brinquedo, 'B', ['E']), { caca: null, evita: null, semDado: false });
  const b = leitura(brinquedo, 'B', ['E', 'F']);
  assert.equal(b.caca[0], 'F');
  assert.equal(b.evita, null);
  const a = leitura(brinquedo, 'A', ['E', 'F']);
  assert.equal(a.caca, null);
  assert.equal(a.evita[0], 'F'); // -0,06 é pior que -0,02
  assert.deepEqual(leitura(brinquedo, 'C', ['E', 'F']), { caca: null, evita: null, semDado: true });
});

// A tabela vai para o site compacta (nomes uma vez, números em milésimos) e a página a
// remonta ao carregar. A volta precisa dar a mesma tabela: linha vazia continua existindo,
// célula sem número continua sem número, e nome que só aparece como adversário não vira linha.
test('tabela compacta volta igual à original', () => {
  const original = {
    'Mr. P': { Emz: -0.053, Bo: 0, Bolt: 0.126 },
    Emz: { 'Mr. P': -0.082 },
    Bo: {},
    Bolt: { Emz: 0.004, Shelly: -0.1 },
  };
  assert.deepEqual(expandirTabela(compactarTabela(original)), original);
});

test('tabela compacta guarda os números como inteiros em milésimos', () => {
  const c = compactarTabela({ A: { B: -0.052, C: 0.011 }, B: { A: 0.04 }, C: {} });
  assert.deepEqual(c, { nomes: ['A', 'B', 'C'], linhas: [',-52,11', '40,,', ''] });
});

test('o Draft dá a mesma nota com a tabela remontada', () => {
  const remontado = { ...brinquedo, tabela: expandirTabela(compactarTabela(brinquedo.tabela)) };
  const [antes, depois] = [pesoNoDraft(brinquedo), pesoNoDraft(remontado)];
  for (const x of ['A', 'B', 'C', 'E', 'F']) assert.equal(depois(x, ['E', 'F']), antes(x, ['E', 'F']));
});

// A ajuda da página diz que a força pesa "quase FORCA_VEZES_CONFRONTO vezes" o confronto: o
// número arredondado precisa ficar acima da razão, ou o "quase" mente.
test('a força pesa quase FORCA_VEZES_CONFRONTO vezes o confronto', () => {
  assert.ok(COEF_FORCA / COEF_CONFRONTO < FORCA_VEZES_CONFRONTO);
});

// Counter livre: P fica fora pelo uso (0,5%), R pelo corte (ganha por 2,9 pontos), U por não
// ter número contra X. T ganha por 3,0 pontos e entra: o corte inclui o próprio valor.
const livres = {
  brawlers: [
    { nome: 'X', uso: 0.1 }, { nome: 'P', uso: 0.005 }, { nome: 'Q', uso: 0.02 },
    { nome: 'R', uso: 0.02 }, { nome: 'S', uso: 0.02 }, { nome: 'T', uso: 0.02 }, { nome: 'U', uso: 0.02 },
  ],
  forca: { X: 0, P: 0, Q: 0, R: 0, S: 0, T: 0, U: 0 },
  tabela: { P: { X: 0.05 }, Q: { X: 0.04 }, R: { X: 0.029 }, S: { X: 0.06 }, T: { X: 0.03 } },
};

test('countersLivres lista do pior para o menos ruim, com corte de 3 pontos e uso de 1%', () => {
  assert.deepEqual(countersLivres(livres, 'X', new Set(), 3), [['S', -0.06], ['Q', -0.04], ['T', -0.03]]);
});

test('countersLivres ignora quem já foi escolhido ou bloqueado', () => {
  assert.deepEqual(countersLivres(livres, 'X', new Set(['S']), 3).map(([n]) => n), ['Q', 'T']);
});

test('countersLivres fica vazio quando o inimigo não tem vaga', () => {
  assert.deepEqual(countersLivres(livres, 'X', new Set(), 0), []);
});

test('desempatar: seu forte, depois menos counters livres, depois recorde', () => {
  const grupo = [{ nome: 'A' }, { nome: 'B' }, { nome: 'C' }, { nome: 'D' }];
  const counters = (n) => ({ A: 3, B: 1, C: 1, D: 0 }[n]);
  const recorde = (n) => ({ B: 100, C: 500 }[n] ?? 0);
  const ordem = desempatar(grupo, { seuForte: (n) => n === 'A', recorde, counters }).map((r) => r.nome);
  assert.deepEqual(ordem, ['A', 'D', 'C', 'B']);
  assert.deepEqual(grupo.map((r) => r.nome), ['A', 'B', 'C', 'D']); // não mexe no grupo recebido
});

test('desempatar sem perfil e sem diferença de counters mantém a ordem de entrada', () => {
  const grupo = [{ nome: 'A' }, { nome: 'B' }, { nome: 'C' }];
  const ordem = desempatar(grupo, { seuForte: () => false, recorde: () => 0, counters: () => 2 }).map((r) => r.nome);
  assert.deepEqual(ordem, ['A', 'B', 'C']);
});

test('comEmpate usa os counters livres entre o seu forte e o recorde', () => {
  const lista = [
    { nome: 'X', nota: 0.1, sd: 0.01 },
    { nome: 'Y', nota: 0.09, sd: 0.01 },
    { nome: 'Z', nota: 0.0, sd: 0.01 },
  ];
  const counters = (n) => ({ X: 2, Y: 0 }[n] ?? 0);
  const semForte = comEmpate(lista, { seuForte: () => false, recorde: (n) => (n === 'X' ? 900 : 0), counters });
  assert.deepEqual(semForte.lista.map((x) => x.nome), ['Y', 'X', 'Z']);
  const comForte = comEmpate(lista, { seuForte: (n) => n === 'X', recorde: () => 0, counters });
  assert.deepEqual(comForte.lista.map((x) => x.nome), ['X', 'Y', 'Z']);
});

// Numa liga abaixo do Lendário+, a força é da liga e a tabela de confrontos é do Lendário+,
// que já desconta a força do Lendário+. Somar de volta a da liga mudaria o confronto.
const naLiga = { ...brinquedo, forca: { A: -0.05, B: 0.04, C: 0, D: 0.01, E: 0.06, F: -0.03 }, forcaDosConfrontos: brinquedo.forca };

test('trocar a força da liga não muda o confrontoLido', () => {
  for (const [x, e] of [['A', 'E'], ['A', 'F'], ['B', 'E'], ['B', 'F'], ['E', 'A']]) {
    assert.equal(confrontoLido(naLiga, x, e), confrontoLido(brinquedo, x, e), `${x} contra ${e}`);
  }
});

test('pesoNoDraft usa a força da liga no brawler e a do Lendário+ no confronto', () => {
  const [liga, topo] = [pesoNoDraft(naLiga), pesoNoDraft(brinquedo)];
  assert.ok(Math.abs(liga('A', []) - COEF_FORCA * -0.05) < 1e-12);
  const confronto = (peso) => peso('A', ['E', 'F']) - peso('A', []);
  assert.ok(Math.abs(confronto(liga) - confronto(topo)) < 1e-12);
});

test('mapaNaLiga: a lista e a força são da liga; duplas, counters e id, do Lendário+', () => {
  const topo = { ...brinquedo, parte: 'ranqueado', modo: 'gemGrab', mapa: 'A', id: 7, estimada: true, brawlers: [{ nome: 'A' }], confrontos: { A: {} }, melhoresDuplas: [1], pioresDuplas: [2] };
  const daLiga = { modo: 'gemGrab', mapa: 'A', partidas: 9, brawlers: [{ nome: 'B' }], forca: { A: 0.5 }, nota: { A: 0.4 } };
  const m = mapaNaLiga(daLiga, topo);
  assert.deepEqual([m.brawlers, m.partidas, m.forca, m.nota], [daLiga.brawlers, 9, daLiga.forca, daLiga.nota]);
  assert.deepEqual([m.id, m.parte, m.confrontos, m.tabela, m.melhoresDuplas, m.pioresDuplas], [7, 'ranqueado', topo.confrontos, topo.tabela, [1], [2]]);
  assert.equal(m.forcaDosConfrontos, topo.forca);
  // Campo opcional do Lendário+ não passa para a liga: a lista dela não é estimada.
  assert.ok(!('estimada' in m));
  // Objeto novo: a maisUsados, no tier.mjs, guarda o resultado por mapa.
  assert.ok(m !== daLiga && m !== topo);
});

test('regrasDaLiga: bloqueio do Diamante pra cima, escolha por turnos do Mítico pra cima', () => {
  const regras = Object.fromEntries(['bronze-prata', 'ouro', 'diamante', 'mitico', 'lendario'].map((id) => [id, regrasDaLiga(id)]));
  assert.deepEqual(regras, {
    'bronze-prata': { bloqueio: false, turnos: false },
    ouro: { bloqueio: false, turnos: false },
    diamante: { bloqueio: true, turnos: false },
    mitico: { bloqueio: true, turnos: true },
    lendario: { bloqueio: true, turnos: true },
  });
});
