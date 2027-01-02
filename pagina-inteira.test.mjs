// Abre a página inteira, montada como o gerador monta, com poucos dados inventados. Antes
// dele, um erro no modelo.html ia ao ar com todos os testes passando: o pagina.test.mjs e o
// perfil.test.mjs só tiram trechos dela. Aqui não se confere aparência, e sim que a página
// abre, desenha e responde ao toque.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { compactarTabela } from './draft.mjs';
import { montarLigas, montarRanqueado, montarTrofeu, separarPorModo } from './montagem.mjs';
import { montarDadosJs, montarHtml, montarLigaJs, montarTrofeuJs, separarRotacao } from './publicacao.mjs';
import { criarNavegador } from './navegador.fixture.mjs';

const lerArquivo = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const HTML = montarHtml({ modelo: lerArquivo('modelo.html'), tier: lerArquivo('tier.mjs'), draft: lerArquivo('draft.mjs') }, 'v1');
const respira = () => new Promise((r) => setImmediate(r));

// ---------- Dados inventados, pelas contas de verdade ----------

const AGORA = Date.parse('2026-11-25T12:00:00Z');
const BLOCO = '2026-11-24T00:00:00.000Z';
const TAXAS = { SHELLY: 0.56, COLT: 0.45, BULL: 0.5, PIPER: 0.54, EDGAR: 0.48, MANDY: 0.53, BROCK: 0.51, POCO: 0.47, GENE: 0.52, EMZ: 0.49, 'EL PRIMO': 0.46, '8-BIT': 0.5 };
const B = Object.keys(TAXAS);
const MAPAS_RANQUEADO = [['gemGrab', 'Hard Rock Mine'], ['knockout', "Belle's Rock"]];
const MAPAS_TROFEU = [['gemGrab', 'Undermine'], ['soloShowdown', 'Skull Creek'], ['modoNovo', 'Mapa Novo']];
const porModo = (modos) => modos.flatMap((mode) => B.map((brawler) => ({ brawler, mode, season: BLOCO, picks: 9000, winRate: TAXAS[brawler] })));
const porMapa = (mapas) => mapas.flatMap(([mode, map]) => B.map((brawler) => ({ brawler, mode, map, season: BLOCO, picks: 3000, winRate: TAXAS[brawler], trophyChange: 2.5, rank: 4.5 })));
const pares = (mapas, outro) => mapas.flatMap(([mode, map]) => B.flatMap((brawler, i) => B.map((o, j) => ({ brawler, [outro]: o, mode, map, picks: 900, winRate: 0.5 + ((i - j) % 4) / 50 }))));
const comoLista = (mapas) => mapas.map(([modo, mapa], i) => ({ modo, mapa, id: i + 1 }));

const opcoes = { agora: AGORA, patches: [], desde: '2026-11-10', rank: 16 };
const MODOS_TROFEU = MAPAS_TROFEU.map(([m]) => m);
const confrontosTrofeu = separarPorModo(MODOS_TROFEU, pares(MAPAS_TROFEU, 'enemy'));
confrontosTrofeu.set('soloShowdown', null);
// A Mandy quase não é escolhida no Ouro (100 partidas por mapa) e ganha muito: entra na
// "Pouca amostra" dele.
const naLiga = (linhas, id) => linhas.map((r) => (r.brawler === 'MANDY' && id === 'ouro' ? { ...r, picks: 100, winRate: 0.7 } : r));
const LINHAS_DAS_LIGAS = new Map(['bronze-prata', 'ouro', 'diamante', 'mitico'].map((id) => [id, { doModo: naLiga(porModo(['gemGrab', 'knockout']), id), doMapa: naLiga(porMapa(MAPAS_RANQUEADO), id) }]));
const partes = {
  ranqueado: {
    geradoEm: '2026-11-25T11:00:00Z',
    ...montarRanqueado({
      lista: comoLista(MAPAS_RANQUEADO), doModo: porModo(['gemGrab', 'knockout']), comAbaixo: porModo(['gemGrab', 'knockout']).map((r) => ({ ...r, picks: 15000 })),
      doMapa: porMapa(MAPAS_RANQUEADO), aliados: pares(MAPAS_RANQUEADO, 'ally'), confrontos: pares(MAPAS_RANQUEADO, 'enemy'),
    }, opcoes).parte,
    ligas: { geradoEm: '2026-11-25T11:05:00Z', lista: montarLigas({ lista: comoLista(MAPAS_RANQUEADO), linhas: LINHAS_DAS_LIGAS }, opcoes) },
  },
  trofeu: {
    geradoEm: '2026-11-25T11:00:00Z', rotacaoEm: '2026-11-25T11:00:00Z',
    ...montarTrofeu({
      lista: comoLista(MAPAS_TROFEU).map((m) => ({ ...m, rotacao: m.modo === 'gemGrab' })), modos: MODOS_TROFEU, porModo: porModo(MODOS_TROFEU),
      doMapa: porMapa(MAPAS_TROFEU), aliados: separarPorModo(MODOS_TROFEU, pares(MAPAS_TROFEU, 'ally')), confrontos: confrontosTrofeu,
    }, opcoes).parte,
  },
};
const { principal, trofeu, ligas, rotacao } = separarRotacao({
  blocos: 2, minPartidas: 150, atributos: null, partes,
  nomes: { mapas: { 'gemGrab|Hard Rock Mine': { id: 1, pt: 'Mina Rochosa' } }, modos: { gemGrab: { pt: 'Pique-Gema', icone: 1 } }, brawlers: { Shelly: { id: 1, pt: 'Shelly' } } },
  maxNoRanqueado: { ate: '2099-01-01T00:00:00Z', brawlers: ['Edgar'] }, worker: 'https://worker.test', voz: null,
}, compactarTabela);
const DADOS_JS = montarDadosJs(JSON.stringify(principal), 'v1', '2026-11-25T11:00:00Z');
const TROFEU_JS = montarTrofeuJs(JSON.stringify(trofeu), 'v1');
const LIGAS_JS = new Map(ligas.map((l) => [`dados-liga-${l.id}.js`, montarLigaJs(l.id, JSON.stringify(l.mapas), 'v1')]));
const ESTADO = { versao: 'v1', versaoEm: '2026-11-25T11:00:00Z', rotacaoEm: rotacao.em, rotacao: rotacao.mapas };

// Abre a página. As respostas da rede são o estado.json; a Worker do perfil fica fora do ar.
async function abrir(opcoesDoNavegador = {}, dadosJs = DADOS_JS) {
  const janela = criarNavegador(HTML, {
    fetch: async (url) => { if (String(url).startsWith('estado.json')) return { ok: true, json: async () => ESTADO }; throw new TypeError('sem rede'); },
    ...opcoesDoNavegador,
  });
  const { document } = janela;
  vm.createContext(janela);
  // Script de outro site (o contador de visitas) não roda: a página tem de abrir sem ele, como
  // abre para quem usa bloqueador.
  const daPagina = [...document.querySelectorAll('script')].filter((s) => !/^https?:/.test(s.src));
  for (const s of daPagina) vm.runInContext(s.src ? dadosJs : s.textContent, janela, { filename: s.src || 'modelo.html (script)' });
  // O dados-trofeu.js e o de cada liga chegam quando a página os pede.
  const chega = async () => {
    await respira();
    for (const s of document.pedidos.splice(0)) {
      const arquivo = s.src.split('?')[0];
      assert.ok(arquivo === 'dados-trofeu.js' || LIGAS_JS.has(arquivo), `a página pediu ${s.src}`);
      vm.runInContext(LIGAS_JS.get(arquivo) ?? TROFEU_JS, janela);
    }
    await respira();
  };
  await chega();
  const el = (seletor) => { const e = document.querySelector(seletor); assert.ok(e, `não achei ${seletor} na página`); return e; };
  return { janela, document, el, chega, tocar: async (seletor) => { el(seletor).click(); await chega(); }, mapaAberto: () => el('.capa-nome').textContent };
}
const ficaDePe = (p) => {
  assert.equal(p.document.documentElement.classList.contains('carregando'), false, 'a página ficou na tela de carregando');
  assert.ok(p.document.querySelectorAll('#ficha [data-brawler]').length > 0, 'a ficha saiu sem nenhum brawler');
  assert.doesNotMatch(p.document.querySelector('main').textContent, /undefined|NaN|\[object/);
};

// ---------- A página abre e responde ----------

test('a página abre no primeiro mapa do Ranqueado, com o nome em português e a ficha', async () => {
  const p = await abrir();
  ficaDePe(p);
  assert.equal(p.mapaAberto(), 'Mina Rochosa');
});

for (const largura of [360, 1280]) {
  test(`todo mapa das duas partes abre pelo link, em ${largura} px`, async () => {
    for (const [parte, mapas] of [['ranqueado', MAPAS_RANQUEADO], ['trofeu', MAPAS_TROFEU]]) {
      for (const [modo, mapa] of mapas) {
        const slug = `${parte} ${modo} ${mapa}`.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const p = await abrir({ hash: `#${slug}`, largura });
        ficaDePe(p);
        assert.equal(p.mapaAberto(), mapa === 'Hard Rock Mine' ? 'Mina Rochosa' : mapa);
      }
    }
  });
}

test('trocar de mapa pela folha, do Ranqueado para o Troféu', async () => {
  const p = await abrir();
  await p.tocar('#trocar');
  assert.equal(p.el('#folhaMapa').open, true);
  await p.tocar('#partes [data-parte="trofeu"]');
  await p.tocar('[data-chave="trofeu-gemgrab-undermine"]');
  assert.equal(p.mapaAberto(), 'Undermine');
  ficaDePe(p);
});

test('a folha de todo brawler abre', async () => {
  const p = await abrir();
  const nomes = [...new Set(p.document.querySelectorAll('main [data-brawler]').map((e) => e.dataset.brawler))];
  assert.ok(nomes.length >= 5, `só ${nomes.length} brawlers na tela`);
  for (const nome of nomes) {
    await p.tocar(`main [data-brawler="${nome}"]`);
    const folha = p.document.querySelector('dialog[open]');
    assert.ok(folha?.textContent.includes(nome), `a folha de ${nome} não abriu`);
    assert.doesNotMatch(folha.textContent, /undefined|NaN|\[object/);
    folha.close();
  }
});

test('o Draft abre, marca quem foi tocado, recomenda e guarda a partida', async () => {
  const p = await abrir();
  await p.tocar('#ligarDraft');
  assert.equal(p.el('#draftModo').hidden, false);
  await p.tocar('#draftGrade [data-marcar="Shelly"]');
  await p.tocar('#draftVagas [data-marcando="eles"]');
  await p.tocar('#draftGrade [data-marcar="Colt"]');
  const partida = JSON.parse(p.janela.localStorage.getItem('partida'));
  assert.deepEqual([partida.bloqueios, partida.eles], [['Shelly'], ['Colt']]);
  assert.ok(p.document.querySelectorAll('#draftResposta [data-pegar]').length > 0, 'o Draft não recomendou ninguém');
  assert.doesNotMatch(p.el('#draftModo').textContent, /undefined|NaN|\[object/);
  await p.tocar('#draftSair');
  assert.equal(p.el('#draftModo').hidden, true, 'o botão de sair não fechou o Draft');
  ficaDePe(p);
});

// Abre a página com a mudança que o teste faz no dados.js, antes de compactar.
const comDados = (muda, opcoesDoNavegador) => {
  const copia = structuredClone(principal);
  muda(copia);
  return abrir(opcoesDoNavegador, montarDadosJs(JSON.stringify(copia), 'v1', '2026-11-25T11:00:00Z'));
};

test('o Draft diz a derrota para um inimigo marcado junto da vitória', async () => {
  // Shelly ganha de Colt o que o teste disser e perde 5 pontos para Bull. Sem força no mapa,
  // o confronto lido é o da tabela.
  const motivo = async (vitoria) => {
    const p = await comDados((d) => {
      for (const m of d.partes.ranqueado.mapas) {
        m.forca = { ...Object.fromEntries(Object.keys(m.forca).map((n) => [n, 0])), Shelly: 0.3 };
        m.nota = m.forca;
        m.tabela = compactarTabela({ Shelly: { Colt: vitoria, Bull: -0.05 }, Colt: { Shelly: -vitoria - 0.3 }, Bull: { Shelly: 0.05 - 0.3 } });
      }
    });
    await p.tocar('#ligarDraft');
    await noDraft(p, 'eles', 'Colt', 'Bull');
    return p.el('#draftResposta [data-opcao="Shelly"] .dm-opcao-motivo').textContent;
  };
  assert.match(await motivo(0.04), /^\d+º no mapa · ganha 4,0 pontos de Colt, perde 5,0 para Bull/);
  // Vitória que arredonda para 0,0 não aparece, e a derrota não some com ela.
  assert.match(await motivo(0.0004), /^\d+º no mapa · forte aqui, mesmo perdendo 5,0 pontos para Bull/);
});

test('"Se o inimigo pegar" só mostra quem é S ou A, e diz quando ninguém é', async () => {
  const respostas = async (efeitos) => {
    const p = await comDados((d) => {
      for (const m of d.partes.ranqueado.mapas) m.tabela = compactarTabela(Object.fromEntries(m.brawlers.map((b) => [b.nome, efeitos])));
    });
    const cartoes = p.document.querySelectorAll('#ficha .cartao-inimigo');
    assert.equal(cartoes.length, 5);
    return cartoes.map((c) => [c.querySelectorAll('.resposta').map((r) => r.dataset.brawler), c.textContent]);
  };
  // Shelly é a mais forte dos dados inventados e Colt, o mais fraco.
  for (const [nomes] of await respostas({ Shelly: -0.03, Colt: -0.1 })) assert.deepEqual(nomes, ['Shelly']);
  for (const [nomes, texto] of await respostas({ Colt: -0.1 })) {
    assert.deepEqual(nomes, []);
    assert.match(texto, /Nenhum S ou A ganha dele com folga aqui/);
  }
});

// Os S e A dos dados inventados, nos dois mapas do Ranqueado: a página diz quem são.
const fortesDoRanqueado = async () => {
  const p = await abrir({ guardado: { meus: '["Colt"]' } });
  return p.document.querySelectorAll('[data-lista="faltam-aqui"] [data-brawler]').map((e) => e.dataset.brawler);
};
const maximizar = async (guardado) => {
  const p = await abrir({ guardado });
  ficaDePe(p);
  return p.el('[data-estudo="maximizar"]');
};

test('"Vale maximizar" mostra os mapas descobertos, e quem só marcou a lista na mão conta pelo máximo', async () => {
  const fortes = await fortesDoRanqueado();
  assert.ok(fortes.length >= 3, `só ${fortes.length} fortes nos dados inventados`);
  const bloco = await maximizar({ meus: JSON.stringify([fortes[0]]) });
  assert.match(bloco.textContent, /2 mapas do Ranqueado em que você tem menos de duas opções fortes/);
  const cobrem = bloco.querySelectorAll('[data-lista="vale"] [data-brawler]');
  assert.ok(cobrem.length && cobrem.every((e) => e.dataset.brawler !== fortes[0]));
  assert.match(cobrem[0].textContent, /cobre este e mais 1.*2 mapas/);
  assert.match(bloco.textContent, new RegExp(`Mina Rochosasó ${fortes[0]}`));
});

test('"Vale maximizar" sem mapa descoberto mostra a lista antiga, e "Sei jogar" decide o que é opção', async () => {
  const fortes = await fortesDoRanqueado();
  const meus = JSON.stringify(fortes.slice(0, 2));
  assert.match((await maximizar({ meus })).textContent, /duas opções fortes ou mais em todos os mapas do Ranqueado.*S ou A, inclusive aqui/);
  // Com um "Sei jogar" marcado, o outro deixa de contar.
  assert.match((await maximizar({ meus, 'sei:': JSON.stringify({ [fortes[0]]: true }) })).textContent, /2 mapas do Ranqueado em que você tem menos de duas/);
});

test('marcar "Sei jogar" na folha atualiza o "Vale maximizar"', async () => {
  const fortes = await fortesDoRanqueado();
  const p = await abrir({ guardado: { meus: JSON.stringify(fortes.slice(0, 2)) } });
  await p.tocar(`main [data-brawler="${fortes[0]}"]`);
  p.el('#sei').checked = true;
  p.el('#sei').avisa('change');
  assert.match(p.el('[data-estudo="maximizar"]').textContent, /2 mapas do Ranqueado em que você tem menos de duas/);
});

// ---------- As ligas do Ranqueado ----------

const TODAS_AS_LIGAS = ['bronze-prata', 'ouro', 'diamante', 'mitico', 'lendario'];

test('toda liga abre, guarda a escolha e só mostra Bane e Draft onde o jogo tem bloqueio', async () => {
  for (const id of TODAS_AS_LIGAS) {
    const p = await abrir({ guardado: { liga: JSON.stringify(id === 'lendario' ? 'ouro' : 'lendario') } });
    p.el('#liga').value = id;
    p.el('#liga').avisa('change');
    await p.chega();
    ficaDePe(p);
    assert.equal(JSON.parse(p.janela.localStorage.getItem('liga')), id);
    const temBloqueio = ['diamante', 'mitico', 'lendario'].includes(id);
    assert.equal(!!p.document.querySelector('#ficha [data-faixa="bane"]'), temBloqueio, `Bane em ${id}`);
    assert.equal(!p.el('#interruptor').hidden, temBloqueio, `Draft em ${id}`);
  }
});

const noDraft = async (p, grupo, ...nomes) => {
  await p.tocar(`#draftVagas [data-marcando="${grupo}"]`);
  for (const nome of nomes) await p.tocar(`#draftGrade [data-marcar="${nome}"]`);
};
const irPara = async (p, seletor, id) => { p.el(seletor).value = id; p.el(seletor).avisa('change'); await p.chega(); };
const partidaDe = (p) => JSON.parse(p.janela.localStorage.getItem('partida'));

test('os times saem no Diamante e voltam no Mítico, mesmo depois de recarregar, na ordem em que foram marcados', async () => {
  const p = await abrir();
  await p.tocar('#ligarDraft');
  await noDraft(p, 'nos', 'Piper');
  await noDraft(p, 'eles', 'Colt', 'Bull');
  await irPara(p, '#ligaDraft', 'diamante');
  assert.deepEqual([partidaDe(p).nos, partidaDe(p).eles], [[], []]);
  await p.tocar('#draftGrade [data-marcar="Bull"]');
  const depois = await abrir({ guardado: { liga: '"mitico"', partida: JSON.stringify(partidaDe(p)) } });
  const partida = partidaDe(depois);
  assert.deepEqual([partida.bloqueios, partida.nos, partida.eles], [['Bull'], ['Piper'], ['Colt']]);
  assert.deepEqual(partida.feitos.map((f) => f.nome), ['Piper', 'Colt', 'Bull']);
  assert.ok(!('times' in partida));
});

test('do Diamante com os 6 bloqueios para o Mítico, a vez passa para os times e a grade aceita toque', async () => {
  const p = await abrir({ guardado: { liga: '"diamante"' } });
  await p.tocar('#ligarDraft');
  await noDraft(p, 'bloqueios', 'Shelly', 'Colt', 'Bull', 'Piper', 'Edgar', 'Mandy');
  await irPara(p, '#ligaDraft', 'mitico');
  assert.notEqual(partidaDe(p).marcando, 'bloqueios');
  assert.ok(p.document.querySelectorAll('#draftGrade [data-marcar]').every((b) => !b.disabled));
});

test('a liga que chega troca a lista sem fechar a folha aberta na espera, e vale a última escolha', async () => {
  const p = await abrir();
  const escolher = (id) => { p.el('#liga').value = id; p.el('#liga').avisa('change'); };
  escolher('ouro');
  escolher('diamante');
  p.el('#trocar').click();
  // O Diamante chega primeiro e o Ouro, atrasado, não pode tomar o lugar dele.
  assert.equal(p.document.pedidos.reverse().length, 2);
  await p.chega();
  assert.equal(p.el('#folhaMapa').open, true, 'a folha fechou');
  assert.equal(JSON.parse(p.janela.localStorage.getItem('liga')), 'diamante');
  assert.match(p.el('#info').textContent, /só Diamante/);
  assert.doesNotMatch(p.el('#capa').textContent, /Carregando/);
});

test('arquivo de liga de outra versão não entra: fica o Lendário+, com o aviso', async () => {
  const certo = LIGAS_JS.get('dados-liga-ouro.js');
  LIGAS_JS.set('dados-liga-ouro.js', montarLigaJs('ouro', JSON.stringify(ligas.find((l) => l.id === 'ouro').mapas), 'v0'));
  try {
    const p = await abrir();
    await irPara(p, '#liga', 'ouro');
    assert.match(p.el('#capa').textContent, /Não deu para carregar a lista do Ouro/);
    assert.match(p.el('#info').textContent, /Lendário I ou acima/);
  } finally { LIGAS_JS.set('dados-liga-ouro.js', certo); }
});

test('mapa que falta na liga usa a lista do Lendário+, e a capa, o rodapé e o Draft dizem isso', async () => {
  const certo = LIGAS_JS.get('dados-liga-mitico.js');
  LIGAS_JS.set('dados-liga-mitico.js', montarLigaJs('mitico', '[]', 'v1'));
  try {
    const p = await abrir({ guardado: { liga: '"mitico"' } });
    assert.match(p.el('#capa').textContent, /falta a lista deste mapa/);
    assert.match(p.el('#info').textContent, /Lendário I ou acima/);
    await p.tocar('#ligarDraft');
    assert.match(p.el('#draftDica').textContent, /falta a lista deste mapa/);
  } finally { LIGAS_JS.set('dados-liga-mitico.js', certo); }
});

test('"Pouca amostra" do Ouro não fala em brawler bloqueado: lá não tem bloqueio', async () => {
  const p = await abrir({ guardado: { liga: '"ouro"' } });
  const blocos = p.el('#estudoBlocos').textContent;
  assert.match(blocos, /Ganham bem acima da média, mas com poucas partidas/);
  assert.doesNotMatch(blocos, /bloquead/);
});

test('sem a coleta das ligas, a página abre como antes: sem a escolha e sem o assunto delas', async () => {
  const { ligas: _, ...semLigas } = principal.partes.ranqueado;
  const dados = montarDadosJs(JSON.stringify({ ...principal, partes: { ...principal.partes, ranqueado: semLigas } }), 'v1', '2026-11-25T11:00:00Z');
  const p = await abrir({ guardado: { liga: '"ouro"' } }, dados);
  ficaDePe(p);
  assert.ok(!p.document.querySelector('#liga'), 'a escolha de liga apareceu');
  assert.ok(!p.document.querySelector('#folhaComo [data-topico="ligas"]'), 'o assunto das ligas apareceu');
  assert.ok((await abrir()).document.querySelector('#folhaComo [data-topico="ligas"]'));
});

// ---------- O navegador de mentira ----------

// Em 01/01/2027, comparar um elemento e falhar passou de 6 GB de memória. A mensagem curta
// é o que mostra que a árvore da página não entra nela.
test('comparação de elemento que falha dá uma mensagem curta', async () => {
  const p = await abrir();
  let erro;
  const pequeno = p.document.createElement('p');
  p.document.body.append(pequeno);
  assert.deepEqual(Object.keys(pequeno), ['tag']);
  try { assert.equal(pequeno, null); } catch (e) { erro = e; }
  assert.ok(erro.message.length < 200, `mensagem com ${erro.message.length} letras`);
});

test('página com etiqueta que não fecha dá erro, sem ficar lendo para sempre', () => {
  for (const html of ['<html><script>let a', '<html><style>p {', '<html><main>']) {
    assert.throws(() => criarNavegador(html, {}), /HTML torto/);
  }
});

// ---------- Dado salvo estragado ----------

// O que está salvo volta a cada visita: se um valor torto derruba o script, a página nunca
// mais abre naquele navegador.
const PERFIL = { tag: '2PU0YL92J', nome: 'Teste', maximizados: ['Shelly'], recordes: { Shelly: 900 } };
const comPerfil = { 'perfil:dados': JSON.stringify(PERFIL) };
const TORTOS = ['null', '5', '"texto"', 'true', '{}', '[]', '[null, 5, {}]', '{"mais":5,"menos":5}', '{"mais":null,"menos":null}', '{"mapa":5}', '{quebrado'];
for (const [chave, resto] of [
  ['meus', {}], ['sei:', {}], ['mapa', {}], ['liga', {}], ['partida', {}], ['perfil:dados', {}], ['tag', {}], ['soMeus', {}], ['tema', {}], ['voz:avisado', {}], ['voz:registro', {}],
  [`ajustes:${PERFIL.tag}`, comPerfil], [`sei:${PERFIL.tag}`, comPerfil],
]) {
  test(`valor estragado em "${chave}" não impede a página de abrir nem a folha do brawler`, async () => {
    for (const torto of TORTOS) {
      try {
        const p = await abrir({ guardado: { ...resto, [chave]: torto } });
        ficaDePe(p);
        await p.tocar('main [data-brawler]');
      } catch (e) {
        throw new Error(`com ${chave} = ${torto}: ${e.message}`, { cause: e });
      }
    }
  });
}

test('o que está salvo certo continua valendo: marcados na mão, ajustes do perfil e "Sei jogar"', async () => {
  const marcado = async (guardado, nome) => {
    const p = await abrir({ guardado });
    await p.tocar(`main [data-brawler="${nome}"]`);
    return [p.el('#tenho').checked, p.el('#sei').checked];
  };
  assert.deepEqual(await marcado({ meus: '["Piper"]', 'sei:': '{"Piper":true}' }, 'Piper'), [true, true]);
  assert.deepEqual(await marcado({ meus: '["Piper", 5]' }, 'Piper'), [true, false], 'o nome bom ao lado de um estragado fica');
  assert.deepEqual(await marcado({ ...comPerfil, [`ajustes:${PERFIL.tag}`]: '{"mais":["Piper"],"menos":["Shelly"]}' }, 'Piper'), [true, false]);
  assert.equal((await marcado({ ...comPerfil, [`ajustes:${PERFIL.tag}`]: '{"mais":["Piper"],"menos":["Shelly"]}' }, 'Shelly'))[0], false);
});
