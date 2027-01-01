import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listaDoMapa, mapasDoRanqueado, mapasDoTrofeu, montarRanqueado, montarLigas, soDaFaixa, montarTrofeu, separarPorModo, brawlersDe, deveColetar, pesoDaParte, MIN_PARTIDAS } from './montagem.mjs';

// Um dia de referência para todas as contas com idade. Os blocos do BTN terminam no dia do
// rótulo (season); o de 24/11 cobre de 10/11 a 23/11.
const AGORA = Date.parse('2026-11-25T12:00:00Z');
const BLOCO = '2026-11-24T00:00:00.000Z';

// Linhas de brawler de um mapa já pesadas, como o pesarPorIdade devolve.
const pesadas = (lista) => lista.map(([brawler, picks, winRate, extra = {}]) => ({ brawler, picks, winRate, ...extra }));
// Totais do modo em Map nome -> { n, v }, como a cascata recebe.
const totais = (lista) => new Map(lista.map(([nome, n, wr]) => [nome, { n, v: n * wr }]));
const taxas = (lista) => new Map(lista.map(([nome, n, wr]) => [nome, { n, wr }]));

const MODO = [['Shelly', 6000, 0.52], ['Colt', 6000, 0.48], ['Bull', 3000, 0.5], ['Piper', 3000, 0.55]];
const cascata = (extra = {}) => ({ modo: totais(MODO), fundo: new Map(), parte: totais(MODO), mapas: 3, ...extra });

test('listaDoMapa: a lista principal corta quem tem menos de MIN_PARTIDAS e sai pela nota', () => {
  const { mapa } = listaDoMapa('gemGrab', 'A', pesadas([['SHELLY', 900, 0.56], ['COLT', 900, 0.46], ['BULL', 600, 0.5], ['PIPER', MIN_PARTIDAS - 1, 0.6]]), { geral: taxas(MODO), cascata: cascata() });
  assert.deepEqual(mapa.brawlers.map((b) => b.nome), ['Shelly', 'Bull', 'Colt']);
  // Na tabela por mapa, cada partida conta uma vez para cada um dos 3 do time.
  assert.equal(mapa.total, 2549);
  assert.equal(mapa.partidas, Math.round(2549 / 3));
  assert.equal(mapa.estimada, undefined);
  // Piper fica fora da lista por amostra, mas aparece em pouca amostra (vitória acima da média + 6 pontos).
  assert.deepEqual(mapa.poucaAmostra.map((b) => b.nome), ['Piper']);
  // A lista não traz duplas nem counters: cada parte monta os dela.
  assert.equal(mapa.melhoresDuplas, undefined);
  assert.equal(mapa.confrontos, undefined);
});

test('listaDoMapa devolve força e nota de todo brawler, inclusive quem ficou fora da lista', () => {
  const { mapa, forca, nota, media } = listaDoMapa('gemGrab', 'A', pesadas([['SHELLY', 900, 0.56], ['COLT', 900, 0.46], ['PIPER', 30, 0.6]]), { geral: taxas(MODO), cascata: cascata() });
  assert.ok(!mapa.brawlers.some((b) => b.nome === 'Piper'));
  assert.equal(typeof forca.get('Piper').delta, 'number');
  assert.equal(typeof forca.get('Piper').variancia, 'number');
  assert.ok(nota.has('Piper'));
  // A média sai sem arredondar, para as duplas; a do mapa vai com 4 casas.
  assert.equal(mapa.media, Math.round(media * 1e4) / 1e4);
});

test('listaDoMapa com poucas partidas mostra a lista estimada pelo modo', () => {
  // Mapa com 300 partidas: a média vem do modo, e entra quem passa do corte num mapa típico.
  const { mapa } = listaDoMapa('gemGrab', 'A', pesadas([['SHELLY', 200, 0.6], ['COLT', 100, 0.4]]), { geral: taxas(MODO), cascata: cascata() });
  assert.equal(mapa.estimada, true);
  const bull = mapa.brawlers.find((b) => b.nome === 'Bull');
  assert.deepEqual([bull.n, bull.wr, bull.uso], [0, null, 0]);
});

test('listaDoMapa leva troféus e posição só quando a linha traz', () => {
  const { mapa } = listaDoMapa('soloShowdown', 'S', pesadas([['SHELLY', 3000, 0.5, { trophyChange: 3.456, rank: 4.321 }], ['COLT', 3000, 0.5, { rank: null }]]), { geral: taxas(MODO), cascata: cascata() });
  const shelly = mapa.brawlers.find((b) => b.nome === 'Shelly');
  const colt = mapa.brawlers.find((b) => b.nome === 'Colt');
  assert.deepEqual([shelly.trofeus, shelly.posicao], [3.46, 4.32]);
  assert.ok(!('posicao' in colt));
  // No Showdown solo, partida é escolha: 1 por time.
  assert.equal(mapa.partidas, 6000);
});

test('mapasDoRanqueado ordena pelos modos do jogo e depois por nome', () => {
  const linha = (mode, map, eventId = 1) => ({ mode, map, eventId, timestamp: '2026-11-25T10:00:00Z' });
  const linhas = [
    linha('hotZone', 'Z'), linha('gemGrab', 'B'), linha('gemGrab', 'A'), linha('brawlBall', 'C'), linha('heist', 'D'),
    linha('bounty', 'E'), linha('knockout', 'F'), linha('knockout', 'G'), linha('wipeout', 'W'), linha('brawlBall', 'H'),
    linha('gemGrab', 'X', 0),
  ];
  assert.deepEqual(mapasDoRanqueado(linhas).map((m) => m.mapa), ['A', 'B', 'C', 'H', 'D', 'E', 'F', 'G', 'Z', 'W']);
});

test('mapasDoRanqueado recusa lista com menos de 10 mapas', () => {
  assert.throws(() => mapasDoRanqueado([{ mode: 'gemGrab', map: 'A', eventId: 1, timestamp: '2026-11-25T10:00:00Z' }]), /só 1 mapas/);
});

test('mapasDoTrofeu corta mapa com pouca partida e põe o da rotação mesmo sem partida', () => {
  const linha = (mode, map, picks, extra = {}) => ({ mode, map, picks, eventId: 7, ...extra });
  const { lista, modos, naRotacao } = mapasDoTrofeu([
    linha('brawlBall', 'Grande', 9000),
    linha('brawlBall', 'Pequeno', 100),
    linha('gemGrab', 'Mina', 4000),
    linha('gemGrab', 'Competição', 9000, { eventId: 0 }),
  ], new Set(['brawlBall|Pequeno', 'heist|Cofre']));
  // Os mapas com partidas vêm em ordem de modo e nome; os que só entram pela rotação, no fim.
  assert.deepEqual(lista.map((m) => `${m.mapa}${m.rotacao ? '*' : ''}`), ['Grande', 'Mina', 'Pequeno*']);
  // O heist não tem nenhum mapa com partida, então o mapa dele na rotação não entra.
  assert.deepEqual(naRotacao, ['brawlBall|Pequeno']);
  // Os modos do mais jogado ao menos.
  assert.deepEqual(modos, ['brawlBall', 'gemGrab']);
  // O mapa que só entra pela rotação leva o id que o BTN mandou, pra imagem.
  assert.equal(lista.at(-1).id, 7);
});

test('mapasDoTrofeu mantém o mapa que não dá troféu, com a variação nula da API v1', () => {
  const linhas = [
    { mode: 'treasureHunt', map: 'Brawl Starrgate', picks: 984423, eventId: 5, trophyChange: null },
    { mode: 'brawlBall', map: 'Super Beach', picks: 2085741, eventId: 6 },
  ];
  assert.deepEqual(mapasDoTrofeu(linhas, null).lista.map((m) => m.mapa), ['Super Beach', 'Brawl Starrgate']);
});

test('separarPorModo dá lista vazia ao modo sem linha, e a montagem aceita', () => {
  const linha = { mode: 'gemGrab', brawler: 'COLT', ally: 'BEA' };
  const m = separarPorModo(['gemGrab', 'soloShowdown'], [linha, { mode: 'outro' }]);
  assert.deepEqual([...m], [['gemGrab', [linha]], ['soloShowdown', []]]);
});

test('mapasDoTrofeu sem nenhum mapa falha alto', () => {
  assert.throws(() => mapasDoTrofeu([{ mode: 'gemGrab', map: 'A', picks: 9000, eventId: 0 }], null), /nenhum mapa/);
});

test('deveColetar: uma vez a cada 23 horas, ou a parte pedida no --parte', () => {
  const partes = { ranqueado: { geradoEm: '2026-11-24T14:00:00Z' } };
  assert.equal(deveColetar('ranqueado', partes, undefined, Date.parse('2026-11-25T12:00:00Z')), false);
  assert.equal(deveColetar('ranqueado', partes, undefined, Date.parse('2026-11-25T13:30:00Z')), true);
  assert.equal(deveColetar('trofeu', partes, undefined, AGORA), true);
  assert.equal(deveColetar('ranqueado', partes, 'trofeu', Date.parse('2026-11-26T12:00:00Z')), false);
});

// Um ranqueado inventado: dois mapas de Gem Grab com quatro brawlers.
const NOMES = ['SHELLY', 'COLT', 'BULL', 'PIPER'];
const TAXAS = { SHELLY: 0.54, COLT: 0.47, BULL: 0.5, PIPER: 0.52 };
const deModo = (picks) => NOMES.map((brawler) => ({ brawler, mode: 'gemGrab', season: BLOCO, picks, winRate: TAXAS[brawler] }));
const deMapa = (map, picks) => NOMES.map((brawler) => ({ brawler, mode: 'gemGrab', map, season: BLOCO, picks, winRate: TAXAS[brawler] + (map === 'A' ? 0.01 : -0.01) }));
const pares = (map, outro, picks, wr) => NOMES.flatMap((brawler) => NOMES.map((o) => ({ brawler, [outro]: o, mode: 'gemGrab', map, picks, winRate: wr(brawler, o) })));

test('montarRanqueado monta a parte com margem, duplas e counters de todos os mapas', () => {
  const { parte, patches } = montarRanqueado({
    lista: [{ modo: 'gemGrab', mapa: 'A', id: 1 }, { modo: 'gemGrab', mapa: 'B', id: 2 }],
    doModo: deModo(8000),
    comAbaixo: deModo(12000),
    doMapa: [...deMapa('A', 2000), ...deMapa('B', 2000)],
    aliados: [...pares('A', 'ally', 150, () => 0.5), ...pares('B', 'ally', 150, () => 0.5)],
    confrontos: [...pares('A', 'enemy', 80, (b, e) => (b === 'SHELLY' && e === 'COLT' ? 0.7 : 0.5)), ...pares('B', 'enemy', 80, () => 0.5)],
  }, { agora: AGORA, patches: [], desde: '2026-11-10', rank: 16 });

  assert.equal(patches.size, 0);
  assert.equal(parte.geradoEm, undefined);
  assert.deepEqual([parte.desde, parte.rank, parte.mapas.length], ['2026-11-10', 16, 2]);
  const a = parte.mapas[0];
  assert.deepEqual([a.mapa, a.id], ['A', 1]);
  // Só o ranqueado leva a margem de incerteza de cada brawler.
  assert.ok(a.brawlers.every((b) => typeof b.sd === 'number'));
  // Cada dupla aparece dos dois lados (2 x 150 = 300), acima do mínimo de 200.
  assert.ok(a.melhoresDuplas.length > 0 && a.melhoresDuplas.every((d) => d.n === 300 && typeof d.adj === 'number'));
  // O espelho (Shelly contra Shelly) sai da tabela do Draft.
  assert.ok(!('Shelly' in a.tabela.Shelly));
  assert.ok(a.tabela.Shelly.Colt > 0);
  assert.deepEqual(Object.keys(a.confrontos).sort(), a.brawlers.map((b) => b.nome).sort());
  assert.deepEqual(Object.keys(a.forca).sort(), ['Bull', 'Colt', 'Piper', 'Shelly']);
  assert.deepEqual(Object.keys(a.nota).sort(), ['Bull', 'Colt', 'Piper', 'Shelly']);
});

test('montarRanqueado dá counters também a quem está na tabela e ficou fora da lista principal', () => {
  const { parte } = montarRanqueado({
    lista: [{ modo: 'gemGrab', mapa: 'A', id: 1 }],
    doModo: deModo(8000),
    comAbaixo: deModo(12000),
    doMapa: deMapa('A', 2000).map((r) => (r.brawler === 'PIPER' ? { ...r, picks: 40 } : r)),
    aliados: [],
    confrontos: pares('A', 'enemy', 80, (b, e) => (b === 'PIPER' && e === 'COLT' ? 0.9 : 0.5)),
  }, { agora: AGORA, patches: [], desde: '2026-11-10', rank: 16 });
  const [a] = parte.mapas;
  assert.ok(!a.brawlers.some((b) => b.nome === 'Piper'));
  assert.ok(a.tabela.Piper);
  assert.equal(a.confrontos.Piper.bom[0][0], 'Colt');
});

test('soDaFaixa tira as partidas e vitórias da faixa seguinte, linha a linha', () => {
  const linha = (brawler, map, season, picks, winRate) => ({ brawler, mode: 'gemGrab', map, season, picks, winRate });
  const deCima = [
    linha('SHELLY', 'A', BLOCO, 1000, 0.6),
    linha('SHELLY', 'B', BLOCO, 500, 0.5),
    linha('COLT', 'A', BLOCO, 300, 0.5),
    linha('BULL', 'A', BLOCO, 200, 0.5),
    linha('PIPER', 'A', BLOCO, 90, 0.5),
  ];
  const acima = [
    linha('SHELLY', 'A', BLOCO, 400, 0.45),
    // Mesmo brawler e mapa, outro bloco: não pode descontar.
    linha('SHELLY', 'B', '2026-11-10T00:00:00.000Z', 400, 0.5),
    linha('COLT', 'A', BLOCO, 300, 0.5),
    linha('BULL', 'A', BLOCO, 201, 0.5),
  ];
  const saida = soDaFaixa(deCima, acima);
  // 600 vitórias menos 180, em 600 partidas. Colt zera e Bull fica negativo: os dois saem.
  assert.deepEqual(saida.map((r) => [r.brawler, r.map, r.picks, Math.round(r.winRate * 1e6) / 1e6]), [
    ['SHELLY', 'A', 600, 0.7], ['SHELLY', 'B', 500, 0.5], ['PIPER', 'A', 90, 0.5],
  ]);
});

// As cinco faixas "dessa pra cima". Cada liga tem as próprias partidas (4.000 por brawler no
// modo e 2.000 no mapa), e só no Ouro a Piper ganha 70%.
const FAIXAS_BTN = [1, 7, 10, 13, 16];
const faixasInventadas = () => {
  const somar = (linhasDa, partidas) => FAIXAS_BTN.map((_, i) => NOMES.map((brawler) => {
    const taxas = FAIXAS_BTN.slice(i).map((f) => (f === 7 && brawler === 'PIPER' ? 0.7 : TAXAS[brawler]));
    return { ...linhasDa, brawler, season: BLOCO, picks: partidas * taxas.length, winRate: taxas.reduce((s, t) => s + t, 0) / taxas.length };
  }));
  const doModo = somar({ mode: 'gemGrab' }, 4000);
  const doMapa = somar({ mode: 'gemGrab', map: 'A' }, 2000);
  return new Map(FAIXAS_BTN.map((f, i) => [f, { doModo: doModo[i], doMapa: doMapa[i] }]));
};
const LISTA_A = [{ modo: 'gemGrab', mapa: 'A', id: 1 }];

test('montarLigas devolve as quatro ligas de baixo, cada uma só com as próprias partidas', () => {
  const ligas = montarLigas({ lista: LISTA_A, faixas: faixasInventadas() }, { agora: AGORA, patches: [] });
  assert.deepEqual(ligas.map((l) => l.id), ['bronze-prata', 'ouro', 'diamante', 'mitico']);
  const piper = (id) => ligas.find((l) => l.id === id).mapas[0].brawlers.find((b) => b.nome === 'Piper').wr;
  assert.equal(piper('ouro'), 0.7);
  for (const id of ['bronze-prata', 'diamante', 'mitico']) assert.equal(piper(id), TAXAS.PIPER);
});

test('montarLigas: o mapa da liga traz a lista, a margem, a força e a nota, sem duplas nem counters', () => {
  const [liga] = montarLigas({ lista: LISTA_A, faixas: faixasInventadas() }, { agora: AGORA, patches: [] });
  const [a] = liga.mapas;
  assert.deepEqual([a.modo, a.mapa], ['gemGrab', 'A']);
  assert.ok(a.brawlers.every((b) => typeof b.sd === 'number'));
  assert.deepEqual(Object.keys(a.forca).sort(), ['Bull', 'Colt', 'Piper', 'Shelly']);
  assert.deepEqual(Object.keys(a.nota).sort(), ['Bull', 'Colt', 'Piper', 'Shelly']);
  for (const campo of ['melhoresDuplas', 'pioresDuplas', 'confrontos', 'tabela', 'id']) assert.ok(!(campo in a), campo);
});

test('montarLigas mede o efeito do patch nas partidas da própria liga', () => {
  // A Shelly cai com o nerf só no Ouro. No Diamante ela fica igual, então o efeito medido
  // lá é menor, e a força dela no Ouro anda mais para baixo que a mesma conta sem patch.
  const blocos = [['2026-11-10T00:00:00.000Z', 0], ['2026-12-08T00:00:00.000Z', 1]];
  const da = (map) => (faixa) => blocos.flatMap(([season, depois]) => {
    const quantas = FAIXAS_BTN.filter((f) => f >= faixa);
    const wr = (f) => (f === 7 && depois ? 0.46 : 0.56);
    return [
      { brawler: 'SHELLY', mode: 'gemGrab', ...map, season, picks: 5000 * quantas.length, winRate: quantas.reduce((s, f) => s + wr(f), 0) / quantas.length },
      { brawler: 'COLT', mode: 'gemGrab', ...map, season, picks: 5000 * quantas.length, winRate: 0.5 },
    ];
  });
  const faixas = new Map(FAIXAS_BTN.map((f) => [f, { doModo: da({})(f), doMapa: da({ map: 'A' })(f) }]));
  const wrs = (patches) => Object.fromEntries(montarLigas({ lista: LISTA_A, faixas }, { agora: AGORA, patches })
    .map((l) => [l.id, l.mapas[0].brawlers.find((b) => b.nome === 'Shelly').wr]));
  const [com, sem] = [wrs(NERF), wrs([])];
  assert.ok(com.ouro < sem.ouro - 0.01, `${com.ouro} contra ${sem.ouro}`);
  assert.ok(Math.abs(com.diamante - sem.diamante) < 0.005, `${com.diamante} contra ${sem.diamante}`);
});

test('montarLigas recusa faixa que não veio, em vez de montar uma liga com as partidas da vizinha', () => {
  const faixas = faixasInventadas();
  faixas.delete(10);
  assert.throws(() => montarLigas({ lista: LISTA_A, faixas }, { agora: AGORA, patches: [] }), /faixa 10/);
});

test('brawlersDe junta as duas partes e as ligas, sem repetir e em ordem', () => {
  const mapa = (nomes, forca) => ({ brawlers: nomes.map((nome) => ({ nome })), forca });
  const ranqueado = { mapas: [mapa(['Shelly'], { Shelly: 0, Piper: 0 })] };
  const trofeu = { mapas: [mapa(['Colt'])] };
  const ligas = { geradoEm: '2026-12-31T13:00:00.000Z', lista: [{ id: 'ouro', mapas: [mapa(['Bull'], { Bull: 0, Nita: 0 })] }] };
  assert.deepEqual(brawlersDe({ ranqueado: { ...ranqueado, ligas }, trofeu }), ['Bull', 'Colt', 'Nita', 'Piper', 'Shelly']);
  // Sem ligas (a primeira coleta delas falhou) e sem parte nenhuma (a primeira rodada).
  assert.deepEqual(brawlersDe({ ranqueado, trofeu }), ['Colt', 'Piper', 'Shelly']);
  assert.deepEqual(brawlersDe(undefined), []);
});

test('montarTrofeu recusa modo da lista que não veio nos confrontos, em vez de mostrar counters vazios', () => {
  const linhas = (map) => NOMES.map((brawler) => ({ brawler, mode: 'gemGrab', map, season: BLOCO, picks: 1500, winRate: TAXAS[brawler] }));
  const brutos = {
    lista: [{ modo: 'gemGrab', mapa: 'A', id: 1, rotacao: false }],
    modos: ['gemGrab'],
    porModo: NOMES.map((brawler) => ({ brawler, mode: 'gemGrab', season: BLOCO, picks: 9000, winRate: TAXAS[brawler] })),
    doMapa: linhas('A'),
    aliados: new Map([['gemGrab', []]]),
    confrontos: new Map(),
  };
  assert.throws(() => montarTrofeu(brutos, { agora: AGORA, patches: [], desde: '2026-11-10' }), /gemGrab/);
});

test('montarTrofeu: duplas e counters do modo, e o Showdown sem counters nem posição fora dele', () => {
  const linhas = (mode, map) => NOMES.map((brawler) => ({ brawler, mode, map, season: BLOCO, picks: 1500, winRate: TAXAS[brawler], trophyChange: 2, rank: 3 }));
  const porModo = (mode) => NOMES.map((brawler) => ({ brawler, mode, season: BLOCO, picks: 9000, winRate: TAXAS[brawler] }));
  const { parte } = montarTrofeu({
    lista: [{ modo: 'gemGrab', mapa: 'A', id: 1, rotacao: true }, { modo: 'soloShowdown', mapa: 'S', id: 2, rotacao: false }],
    modos: ['gemGrab', 'soloShowdown'],
    porModo: [...porModo('gemGrab'), ...porModo('soloShowdown')],
    doMapa: [...linhas('gemGrab', 'A'), ...linhas('soloShowdown', 'S')],
    aliados: new Map([['gemGrab', pares('A', 'ally', 150, () => 0.5)], ['soloShowdown', []]]),
    confrontos: new Map([['gemGrab', pares('A', 'enemy', 80, () => 0.5)], ['soloShowdown', null]]),
  }, { agora: AGORA, patches: [], desde: '2026-11-10' });

  const [gem, solo] = parte.mapas;
  assert.deepEqual(parte.modos, ['gemGrab', 'soloShowdown']);
  assert.equal(gem.rotacao, true);
  assert.ok(gem.brawlers.every((b) => !('posicao' in b) && b.trofeus === 2 && !('sd' in b)));
  assert.ok(gem.melhoresDuplas.length > 0);
  assert.deepEqual(Object.keys(gem.confrontos).sort(), gem.brawlers.map((b) => b.nome).sort());
  assert.equal(solo.confrontos, null);
  assert.ok(solo.brawlers.every((b) => b.posicao === 3));
  assert.equal(gem.tabela, undefined);
});

// Um nerf grande na Shelly em 17/11, com três blocos: antes (10/11), o do patch (24/11) e
// o em andamento (08/12, que até 25/11 só tem dois dias). Ela cai de 56% para 50%.
const NERF = [{ data: '2026-11-17', mudancas: [{ brawler: 'SHELLY', direcao: 'nerf', tamanho: 'grande' }] }];
const comNerf = (mode) => [
  ['2026-11-10T00:00:00.000Z', 0.56], ['2026-11-24T00:00:00.000Z', 0.53], ['2026-12-08T00:00:00.000Z', 0.5],
].flatMap(([season, wr]) => [
  { brawler: 'SHELLY', mode, season, picks: 5000, winRate: wr },
  { brawler: 'COLT', mode, season, picks: 5000, winRate: 0.5 },
]);

test('pesoDaParte mede o nerf e pesa as partidas de antes com ele', () => {
  const linhas = comNerf('gemGrab');
  const { patches, pesar } = pesoDaParte(linhas, NERF, AGORA);
  const [nerf] = patches.get('SHELLY');
  assert.equal(nerf.dia, '2026-11-17');
  assert.ok(nerf.efeito < 0);
  // Sem o patch, as partidas de antes do nerf puxariam a Shelly para cima.
  const semPatch = pesoDaParte(linhas, [], AGORA).pesar(linhas).find((r) => r.brawler === 'SHELLY');
  const comPatch = pesar(linhas).find((r) => r.brawler === 'SHELLY');
  assert.ok(comPatch.winRate < semPatch.winRate);
});

test('Troféu e Ranqueado medem o mesmo efeito de patch com as mesmas partidas', () => {
  // Regra de 22/11/2026: mesmo período, mesma meia-vida e mesma correção nas duas partes.
  const linhas = comNerf('gemGrab');
  const comMapa = linhas.map((r) => ({ ...r, map: 'A' }));
  const { patches: doRanqueado } = montarRanqueado(
    { lista: [{ modo: 'gemGrab', mapa: 'A', id: 1 }], doModo: linhas, comAbaixo: linhas, doMapa: comMapa, aliados: [], confrontos: [] },
    { agora: AGORA, patches: NERF, desde: '2026-11-10', rank: 16 },
  );
  const { patches: doTrofeu } = montarTrofeu(
    { lista: [{ modo: 'gemGrab', mapa: 'A', id: 1, rotacao: false }], modos: ['gemGrab'], porModo: linhas, doMapa: comMapa, aliados: new Map([['gemGrab', []]]), confrontos: new Map([['gemGrab', []]]) },
    { agora: AGORA, patches: NERF, desde: '2026-11-10' },
  );
  assert.deepEqual(doTrofeu, doRanqueado);
});
