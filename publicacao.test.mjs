import { test } from 'node:test';
import assert from 'node:assert/strict';
import { separarRotacao, versaoDe, versaoEm, montarEstado, listaDoMaximo, enderecoDaWorker, configDaVoz, pastasVelhas } from './publicacao.mjs';

const mapa = (modo, nome, extra = {}) => ({ modo, mapa: nome, brawlers: [{ nome: 'Shelly' }], ...extra });

// Duas rodadas da mesma coleta: as estatísticas iguais, a rotação e a hora diferentes.
const rodada = (hora, rotacao) => ({
  geradoEm: `2026-11-22T${hora}:00:00.000Z`,
  nomes: { mapas: {} },
  partes: {
    ranqueado: { geradoEm: '2026-11-22T07:00:00.000Z', mapas: [mapa('gemGrab', 'Hard Rock Mine', { tabela: [1] })] },
    trofeu: {
      geradoEm: '2026-11-22T07:20:00.000Z',
      rotacaoEm: `2026-11-22T${hora}:00:00.000Z`,
      mapas: [
        mapa('gemGrab', 'Hard Rock Mine', { rotacao: rotacao === 'Hard Rock Mine' }),
        mapa('gemGrab', 'Emotional Detachment', { rotacao: rotacao === 'Emotional Detachment' }),
      ],
    },
  },
});

const conteudo = (d) => {
  const s = separarRotacao(d);
  return [JSON.stringify(s.principal), JSON.stringify(s.trofeu)];
};

test('separarRotacao tira a rotação e a hora dos dados e devolve a rotação à parte', () => {
  const s = separarRotacao(rodada('17', 'Emotional Detachment'), (t) => ({ compacta: t }));
  assert.equal(s.principal.geradoEm, undefined);
  assert.equal(s.principal.partes.trofeu.rotacaoEm, undefined);
  assert.deepEqual(s.principal.partes.trofeu.mapas, []);
  assert.ok(s.trofeu.every((m) => !('rotacao' in m)));
  assert.deepEqual(s.principal.partes.ranqueado.mapas[0].tabela, { compacta: [1] });
  assert.deepEqual(s.principal.brawlers, ['Shelly']);
  assert.deepEqual(s.rotacao, { em: '2026-11-22T17:00:00.000Z', mapas: ['gemGrab|Emotional Detachment'] });
});

test('a versão não muda quando só a rotação muda, e muda quando as estatísticas mudam', () => {
  const v17 = versaoDe(...conteudo(rodada('17', 'Hard Rock Mine')));
  const v18 = versaoDe(...conteudo(rodada('18', 'Emotional Detachment')));
  assert.equal(v17, v18);
  assert.match(v17, /^[0-9a-f]{12}$/);

  const outroDia = rodada('18', 'Emotional Detachment');
  outroDia.partes.ranqueado.geradoEm = '2026-11-23T07:00:00.000Z';
  assert.notEqual(versaoDe(...conteudo(outroDia)), v17);
});

test('separarRotacao sem rotação nem Troféu não quebra', () => {
  const d = rodada('17', null);
  delete d.partes.trofeu.rotacaoEm;
  assert.deepEqual(separarRotacao(d).rotacao, { em: null, mapas: [] });
  delete d.partes.trofeu;
  assert.deepEqual(separarRotacao(d).trofeu, []);
});

// A mesma rodada com as ligas, como o gerador grava no dados.json.
const LIGAS_EM = '2026-11-22T07:05:00.000Z';
const comLigas = (brawler = 'Nita') => {
  const d = rodada('17', null);
  d.partes.ranqueado.ligas = { geradoEm: LIGAS_EM, lista: [
    { id: 'ouro', mapas: [mapa('gemGrab', 'Hard Rock Mine', { brawlers: [{ nome: brawler }] })] },
    { id: 'mitico', mapas: [mapa('gemGrab', 'Hard Rock Mine')] },
  ] };
  return d;
};

test('separarRotacao deixa no principal só o nome e a data das ligas, e devolve os mapas à parte', () => {
  const d = comLigas();
  const s = separarRotacao(d);
  assert.deepEqual(s.principal.partes.ranqueado.ligas, { geradoEm: LIGAS_EM, lista: [{ id: 'ouro', nome: 'Ouro' }, { id: 'mitico', nome: 'Mítico' }] });
  assert.deepEqual(s.ligas, d.partes.ranqueado.ligas.lista);
  // A busca do Draft e a voz acham quem só aparece numa liga.
  assert.deepEqual(s.principal.brawlers, ['Shelly', 'Nita']);
});

test('separarRotacao sem ligas não cria o campo: a página não mostra a escolha', () => {
  const s = separarRotacao(rodada('17', null));
  assert.deepEqual(s.ligas, []);
  assert.ok(!('ligas' in s.principal.partes.ranqueado));
});

test('versaoEm guarda a hora da versão enquanto ela é a mesma', () => {
  const anterior = { versao: 'abc', versaoEm: '2026-11-22T07:20:00.000Z' };
  assert.equal(versaoEm(anterior, 'abc', '2026-11-22T18:00:00.000Z'), '2026-11-22T07:20:00.000Z');
  assert.equal(versaoEm(anterior, 'def', '2026-11-22T18:00:00.000Z'), '2026-11-22T18:00:00.000Z');
  // O estado.json de antes de 22/11 não tem versão.
  assert.equal(versaoEm({ publicadoEm: 'x' }, 'abc', 'agora'), 'agora');
  assert.equal(versaoEm(null, 'abc', 'agora'), 'agora');
});

test('montarEstado mantém os campos que o robô de site parado lê', () => {
  const d = rodada('18', 'Emotional Detachment');
  const estado = montarEstado({ publicadoEm: d.geradoEm, partes: d.partes, versao: 'abc', versaoEm: 'v', rotacao: separarRotacao(d).rotacao });
  assert.deepEqual(estado, {
    publicadoEm: '2026-11-22T18:00:00.000Z',
    estatisticasEm: '2026-11-22T07:00:00.000Z',
    ligasEm: null,
    versao: 'abc',
    versaoEm: 'v',
    rotacaoEm: '2026-11-22T18:00:00.000Z',
    rotacao: ['gemGrab|Emotional Detachment'],
  });
});

test('montarEstado diz a data das ligas, sem mexer na das estatísticas que o robô lê', () => {
  const d = comLigas();
  // As ligas falham há dias: a data delas é mais velha que a de todas as partes.
  d.partes.ranqueado.ligas.geradoEm = '2026-11-19T07:05:00.000Z';
  const estado = montarEstado({ publicadoEm: d.geradoEm, partes: d.partes, versao: 'abc', versaoEm: 'v', rotacao: separarRotacao(d).rotacao });
  assert.equal(estado.ligasEm, '2026-11-19T07:05:00.000Z');
  assert.equal(estado.estatisticasEm, '2026-11-22T07:00:00.000Z');
});

test('listaDoMaximo leva a lista do config com o nome da página e avisa do que não confere', () => {
  const conhecidos = ['Frank', 'Mr. P'];
  assert.deepEqual(listaDoMaximo({ ate: '2026-12-16T05:00:00-03:00', brawlers: ['FRANK', 'MR. P'] }, conhecidos),
    { lista: { ate: '2026-12-16T05:00:00-03:00', brawlers: ['Frank', 'Mr. P'] }, avisos: [] });
  // Nome digitado errado entra na lista, mas avisa: senão o brawler nunca seria marcado, em silêncio.
  assert.deepEqual(listaDoMaximo({ ate: '2026-12-16', brawlers: ['FRANKK'] }, conhecidos).avisos, ['Frankk não aparece nos dados']);
  // Sem a chave, nada a avisar.
  assert.deepEqual(listaDoMaximo(undefined, conhecidos), { lista: null, avisos: [] });
  // Config torto não derruba a rodada: sai sem lista, com aviso.
  for (const torto of [{ ate: '2026-12-16', brawlers: 'FRANK' }, { ate: 'dia 16', brawlers: ['FRANK'] }]) {
    const r = listaDoMaximo(torto, conhecidos);
    assert.equal(r.lista, null);
    assert.equal(r.avisos.length, 1);
  }
});

test('enderecoDaWorker leva o endereço https do config.json e recusa o torto sem derrubar', () => {
  assert.deepEqual(enderecoDaWorker('https://perfil.exemplo.workers.dev'), { worker: 'https://perfil.exemplo.workers.dev', avisos: [] });
  assert.deepEqual(enderecoDaWorker(undefined), { worker: null, avisos: [] });
  for (const torto of ['http://perfil.exemplo.dev', 'perfil.exemplo.dev', 42]) {
    const { worker, avisos } = enderecoDaWorker(torto);
    assert.equal(worker, null);
    assert.equal(avisos.length, 1);
  }
});

test('configDaVoz leva o endereço e se a voz já é de todos', () => {
  const worker = 'https://voz.exemplo.workers.dev';
  assert.deepEqual(configDaVoz({ worker, aberta: true }), { voz: { worker, aberta: true }, avisos: [] });
  // Sem dizer, fica escondida: só aparece com ?voz=1. Texto "true" também não abre.
  assert.deepEqual(configDaVoz({ worker }).voz, { worker, aberta: false });
  assert.deepEqual(configDaVoz({ worker, aberta: 'true' }).voz, { worker, aberta: false });
  // O teste na própria máquina usa a Worker local.
  assert.deepEqual(configDaVoz({ worker: 'http://127.0.0.1:8799' }), { voz: { worker: 'http://127.0.0.1:8799', aberta: false }, avisos: [] });
  assert.deepEqual(configDaVoz(undefined), { voz: null, avisos: [] });
  for (const torto of ['http://voz.exemplo.dev', 'http://127.0.0.1.exemplo.dev', undefined, 42]) {
    const r = configDaVoz({ worker: torto, aberta: true });
    assert.equal(r.voz, null); assert.equal(r.avisos.length, 1);
  }
});

test('pastasVelhas deixa a versão no ar e a anterior', () => {
  const pastas = [{ nome: 'voz-c', em: 3 }, { nome: 'voz-a', em: 1 }, { nome: 'voz-b', em: 2 }];
  assert.deepEqual(pastasVelhas(pastas, 'voz-c'), ['voz-a']);
  // Voltou para uma versão antiga: a que estava no ar até agora é a anterior.
  assert.deepEqual(pastasVelhas(pastas, 'voz-a'), ['voz-b']);
  assert.deepEqual(pastasVelhas([{ nome: 'voz-a', em: 1 }], 'voz-a'), []);
});
