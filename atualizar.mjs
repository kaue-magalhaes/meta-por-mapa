// Puxa do Brawl Time Ninja o meta por mapa e gera site/index.html.
// Duas partes: o ranqueado e os mapas que valem troféu, as duas descobertas na
// hora, com os mapas da rotação marcados. O perfil de quem usa a página vem da Worker
// em worker/, buscado pela tag na hora; o endereço dela vai junto nos dados.
//
// Este arquivo só fala com o mundo: argumentos, arquivos, relógio, log e a ordem das coisas.
// O que se pede ao BTN mora no coleta.mjs, como se pede, no api-btn.mjs, e as contas que
// transformam as linhas em cada parte do site, no montagem.mjs. Os três têm teste.
//
// Roda de hora em hora, mas as estatísticas do BTN só são coletadas uma vez por dia,
// escolha nossa pra pesar pouco no site (as regras do dono estão em TOKEN_BTN). Nas outras
// rodadas mudam só a rotação, que vem
// da API oficial, e os mapas da aba Especial, num pedido pequeno ao BTN.
//
// Uso: node atualizar.mjs [--parte ranqueado|trofeu] [--rank 16] [--blocos 2] [--limite N] [--so-pagina]
//   --so-pagina  só refaz site/index.html com o dados.json que já existe, sem pedido ao BTN
//                (só baixa nome ou imagem do jogo que ainda falte, ver imagens.mjs)
//   --parte   coleta essa parte agora, mesmo com a coleta do dia feita; a outra fica como está
//   --rank    faixa mínima do ranqueado (10 = Diamante I, 13 = Mítico I, 16 = Lendário I, 19 = Mestre I)
//   --blocos  quantos blocos de duas semanas juntar nas duplas e nos counters
//   --limite  processa só os N primeiros mapas de cada parte, pra testar rápido
// Sem argumento, vale o que está em config.json e as duas partes são geradas.

import { mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { criarApiBtn } from './api-btn.mjs';
import { inicioDosPares, buscarMapasDoRanqueado, buscarRanqueado, buscarLigas, buscarMapasDoTrofeu, buscarTrofeu, buscarEspeciais } from './coleta.mjs';
import { nomeBonito, especiaisNoAr } from './calculo.mjs';
import { atributosDaSemana } from './wiki.mjs';
import { atualizarNomesEImagens } from './imagens.mjs';
import { compactarTabela } from './draft.mjs';
import { separarRotacao, versaoDe, versaoEm, montarEstado, listaDoMaximo, enderecoDaWorker, configDaVoz, pastasVelhas } from './publicacao.mjs';
import { MIN_PARTIDAS, ORDEM_RANQUEADO, deveColetar, brawlersDe, mapasDoRanqueado, montarRanqueado, montarLigas, mapasDoTrofeu, montarTrofeu } from './montagem.mjs';

const dir = new URL('.', import.meta.url);
const config = JSON.parse(await readFile(new URL('config.json', dir), 'utf8'));
const arg = (nome) => {
  const i = process.argv.indexOf(`--${nome}`);
  return i >= 0 ? process.argv[i + 1] : config[nome];
};
const RANK = Number(arg('rank') ?? 16);
const BLOCOS = Number(arg('blocos') ?? 2);
const PARTE = arg('parte');
const LIMITE = Number(arg('limite') ?? Infinity);
if (PARTE && !['ranqueado', 'trofeu'].includes(PARTE)) {
  console.error('--parte aceita ranqueado ou trofeu');
  process.exit(1);
}

// O token veio em 27/10/2026, por DM ao schneefux, dono do BTN, no Discord dele. As regras
// dele, na DM: User-Agent com o nome do app e um contato; e pedidos espalhados ("a few
// requests every few minutes instead of ~500 requests in a short timespan"). Desde 31/12 a
// coleta usa a API pública, no lugar da interna do site, que fecha para nós em 01/02/2027.
// As regras dela, na documentação: 3.000 créditos por dia, a chave só no servidor e o link
// para o BTN onde os números aparecem (o rodapé tem). A coleta por dia é escolha nossa: 125
// pedidos pela conta com os números de 30/12, 28 deles das ligas, um a cada INTERVALO. Fora
// dela sai um pedido por hora, o dos mapas da aba Especial (desde 07/11).
const TOKEN_BTN = join(homedir(), '.config/brawltime-ninja/token');
const AGENTE = 'meta-por-mapa (https://kaue-magalhaes.github.io/meta-por-mapa/; kauedemagalhaes27@gmail.com)';
const INTERVALO = 10_000;

const btn = criarApiBtn({
  lerToken: async () => (await readFile(TOKEN_BTN, 'utf8')).trim(),
  agente: AGENTE,
  intervalo: INTERVALO,
  esperar: (ms) => new Promise((ok) => setTimeout(ok, ms)),
});

// A rotação vem da API oficial da Supercell, e não do BTN. A chave é criada em
// developer.brawlstars.com e fica presa a um IP. Até 22/11 era o IP de casa, que muda
// sem aviso e derrubava a rotação; agora o pedido passa pelo proxy da RoyaleAPI, como o
// da Worker (worker/), e a chave leva o IP fixo dele, 45.79.218.79.
const CHAVE_OFICIAL = join(homedir(), '.config/brawlstars-api/token');
const API_OFICIAL = 'https://bsproxy.royaleapi.dev/v1';

async function oficial(caminho) {
  const chave = (await readFile(CHAVE_OFICIAL, 'utf8')).trim();
  const r = await fetch(`${API_OFICIAL}${caminho}`, { headers: { authorization: `Bearer ${chave}` } });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error(`API oficial recusou ${caminho} (HTTP ${r.status}): ${d?.reason ?? ''} ${d?.message ?? ''}`.trim());
  return d;
}

// Mapas da rotação do troféu agora, como 'modo|mapa'. Vem da API oficial, que não
// gasta pedido do BTN e por isso é consultada de hora em hora.
async function rotacaoOficial() {
  const eventos = await oficial('/events/rotation');
  return new Set(eventos.map((e) => `${e.event.mode}|${e.event.map}`));
}

// Mapas da aba Especial do jogo agora, como 'modo|mapa'. A API oficial não lista essa aba
// (em 06/11, o Mega Showdown em Duplas no Quadrant Clash); o BTN tem as partidas. Um pedido
// só, com o horário da última partida de cada mapa. daApi: Set 'modo|mapa' da API oficial.
// Até 09/11 entrava tudo o que o BTN mostrava jogado, e a lista ganhava mapas do Ranqueado
// e da rotação que já tinha saído.
async function especiaisDoTrofeu(daApi) {
  const fora = new Set([...ORDEM_RANQUEADO, ...[...daApi].map((k) => k.split('|')[0])]);
  return especiaisNoAr(await buscarEspeciais(btn, Date.now()), fora);
}

// O efeito de cada patch fica no log, pra conferir o chute contra a medida depois.
function logPatches(parte, patches) {
  if (!patches.size) return;
  const pontos = (x) => `${x > 0 ? '+' : ''}${(x * 100).toFixed(1)}`;
  const efeitos = [...patches].map(([b, lista]) => `${nomeBonito(b)} ${lista.map((p) => `${pontos(p.efeito)} (${p.dia.slice(8)}/${p.dia.slice(5, 7)})`).join(' ')}`);
  console.log(`${parte}: efeito dos patches, em pontos: ${efeitos.join(', ')}`);
}

// Uma linha de log por mapa: partidas (ou escolhas, no modo sem tamanho de time) e os avisos.
function logMapa(rotulo, m) {
  console.log(`${rotulo}: ${m.partidas != null ? `${m.partidas} partidas` : `${m.total} escolhas`}${m.rotacao ? ' (na rotação)' : ''}${m.estimada ? ' (lista estimada pelo modo)' : ''}`);
}

// pares: o bloco em que começam as duplas e os counters (inicioDosPares).
async function gerarRanqueado(pares, anterior) {
  const lista = mapasDoRanqueado(await buscarMapasDoRanqueado(btn, Date.now())).slice(0, LIMITE);
  console.log(`ranqueado: ${lista.length} mapas`);
  // Troca na lista fica no log, pra dar pra conferir depois se foi temporada nova ou erro.
  if (anterior?.mapas && LIMITE === Infinity) {
    const antes = new Set(anterior.mapas.map((m) => m.mapa));
    const atuais = new Set(lista.map((m) => m.mapa));
    const entrou = [...atuais].filter((m) => !antes.has(m));
    const saiu = [...antes].filter((m) => !atuais.has(m));
    if (entrou.length) console.log(`ranqueado: entrou ${entrou.join(', ')}`);
    if (saiu.length) console.log(`ranqueado: saiu ${saiu.join(', ')}`);
  }
  const agora = Date.now();
  const linhas = await buscarRanqueado(btn, { lista, rank: RANK, inicio: pares.de, agora });
  const { parte, patches } = montarRanqueado(
    { lista, ...linhas },
    { agora, patches: config.patches ?? [], desde: pares.rotulo, rank: RANK },
  );
  logPatches('ranqueado', patches);
  for (const m of parte.mapas) logMapa(`ranqueado · ${m.mapa}`, m);
  const geradoEm = new Date().toISOString();

  // As ligas vêm por último, e a falha delas não derruba o Lendário+, que já está pronto:
  // ficam as da última vez, com a data delas, até a coleta do dia seguinte. Na primeira
  // coleta não há última vez, e a parte sai sem ligas.
  const jaBuscadas = new Map([[RANK - 3, { doModo: linhas.comAbaixo }], [RANK, { doModo: linhas.doModo, doMapa: linhas.doMapa }]]);
  const ligas = await gerarLigas(lista, jaBuscadas, agora).catch((e) => {
    console.warn(`ligas falharam, ${anterior?.ligas ? `ficam as de ${anterior.ligas.geradoEm}` : 'o site sai só com o Lendário+'}: ${e.message}`);
    return anterior?.ligas;
  });
  return { geradoEm, ...parte, ligas };
}

// As quatro ligas abaixo do Lendário+, todas ou nenhuma: cada uma é a diferença entre duas
// faixas, então um pedido perdido estraga também a vizinha.
// jaBuscadas: Map faixa -> as linhas que o gerarRanqueado já tem.
async function gerarLigas(lista, jaBuscadas, agora) {
  const faixas = await buscarLigas(btn, { lista, jaBuscadas, agora });
  const ligas = montarLigas({ lista, faixas }, { agora, patches: config.patches ?? [] });
  for (const l of ligas) console.log(`liga ${l.id}: ${l.mapas.length} mapas, ${l.mapas.filter((m) => m.estimada).length} com lista estimada pelo modo`);
  return { geradoEm: new Date().toISOString(), lista: ligas };
}

// rotacao: Set 'modo|mapa' da API oficial e da aba Especial, ou null se a API falhou.
async function gerarTrofeu(pares, rotacao) {
  const { lista, modos, naRotacao } = mapasDoTrofeu(await buscarMapasDoTrofeu(btn, Date.now()), rotacao, LIMITE);
  console.log(`troféu: ${lista.length} mapas em ${modos.length} modos; na rotação: ${naRotacao.map((k) => k.split('|')[1]).join(', ') || 'nenhum'}`);

  const agora = Date.now();
  const linhas = await buscarTrofeu(btn, { lista, modos, inicio: pares.de, agora });
  const { parte, patches } = montarTrofeu(
    { lista, modos, ...linhas },
    { agora, patches: config.patches ?? [], desde: pares.rotulo },
  );
  logPatches('troféu', patches);
  for (const m of parte.mapas) logMapa(`troféu · ${m.modo} · ${m.mapa}`, m);
  return { geradoEm: new Date().toISOString(), ...parte };
}

async function main() {
  // A parte que não foi pedida continua como estava. Arquivo do formato antigo não tem partes.
  const anterior = await readFile(new URL('dados.json', dir), 'utf8').then(JSON.parse).catch(() => null);
  const partes = { ...anterior?.partes };
  // Nomes e imagens saem da lista de mapas da última vez: mapa novo da coleta de agora
  // ganha nome e imagem na rodada seguinte.
  const nomes = await nomesEImagens(anterior?.partes);
  const daApi = await rotacaoOficial().catch((e) => {
    console.warn(`rotação da API oficial falhou: ${e.message}`);
    return null;
  });
  // Sem a API não dá pra separar a aba Especial do resto: a marca fica a da última vez.
  const especiais = daApi && (await especiaisDoTrofeu(daApi).catch((e) => {
    console.warn(`mapas da aba Especial falharam: ${e.message}`);
    return [];
  }));
  const rotacao = daApi && new Set([...daApi, ...especiais]);
  // Com o BTN fora, o site sai com as estatísticas da última vez e a rotação atualizada.
  // Cada parte guarda a data em que foi gerada; é ela que a página mostra e que o
  // aviso de site parado confere (estado.json). Coleta que falha tenta de novo na
  // rodada seguinte.
  const coletar = (id) => deveColetar(id, partes, PARTE, Date.now());
  try {
    if (coletar('ranqueado') || coletar('trofeu')) {
      const pares = inicioDosPares(BLOCOS, Date.now());
      if (coletar('ranqueado')) partes.ranqueado = await gerarRanqueado(pares, anterior?.partes?.ranqueado);
      if (coletar('trofeu')) partes.trofeu = await gerarTrofeu(pares, rotacao);
    }
  } catch (e) {
    if (!partes.ranqueado || !partes.trofeu) throw e;
    console.warn(`estatísticas falharam, ficam as da última vez: ${e.message}`);
  }
  // A rotação muda ao longo do dia, então a marca é refeita a cada rodada.
  // A página mostra rotacaoEm como a hora da lista "Na rotação agora".
  if (rotacao) {
    for (const m of partes.trofeu.mapas) m.rotacao = rotacao.has(`${m.modo}|${m.mapa}`);
    partes.trofeu.rotacaoEm = new Date().toISOString();
    const naLista = new Set(partes.trofeu.mapas.map((m) => `${m.modo}|${m.mapa}`));
    const extra = especiais.map((k) => (naLista.has(k) ? k : `${k} (fora da lista até a próxima coleta)`));
    console.log(`rotação: ${daApi.size} mapas da API oficial; aba Especial: ${extra.join(', ') || 'nenhum'}`);
  }

  // Alcance, vida e recarga de todo brawler que aparece nos dados, pra leitura da
  // partida no Draft. Vêm do wiki uma vez por semana; sem eles a tabela sai com traços.
  const atributos = await atributosDaSemana(new URL('atributos.json', dir), brawlersDe(partes));

  const dados = {
    geradoEm: new Date().toISOString(),
    blocos: BLOCOS,
    minPartidas: MIN_PARTIDAS,
    atributos: atributos && { geradoEm: atributos.geradoEm, brawlers: atributos.brawlers },
    // Nome em português e id da imagem de cada mapa, modo e brawler (imagens.mjs).
    nomes,
    partes,
  };
  const json = JSON.stringify(dados);
  await writeFile(new URL('dados.json', dir), json);
  await montarPagina(dados);
  console.log(`ok: site/index.html gerado (${(json.length / 1e6).toFixed(2)} MB de dados, ${btn.uso.pedidos} pedidos ao BTN; sobram ${btn.uso.resta ?? '?'} dos ${btn.uso.cota ?? '?'} créditos do dia)`);
}

// Mapas que aparecem nos dados. partes pode faltar, na primeira rodada.
const mapasDe = (partes) => Object.values(partes ?? {}).flatMap((p) => p.mapas.map(({ modo, mapa, id }) => ({ modo, mapa, id })));
const nomesEImagens = (partes) =>
  atualizarNomesEImagens(dir, mapasDe(partes), brawlersDe(partes), { brawlersOficiais: async () => (await oficial('/brawlers')).items });

// O site são três arquivos, mais um por liga do Ranqueado (dados-liga-<id>.js), que a página
// só baixa quando alguém escolhe a liga; o dados.js leva só o nome e a data delas.
// A página é o modelo.html com as regras da tier list (tier.mjs) e as contas
// do Draft (draft.mjs), os dois sem os export, pra rodar como script comum; a troca usa
// função porque o texto trocado pode ter $, que o replace com texto leria como padrão.
// Os dados vão à parte, pra página chegar leve: o dados.js tem tudo menos os mapas do Troféu
// (64% do peso), que ficam no dados-trofeu.js e só são baixados quando alguém abre
// esse modo. Todos guardam o JSON num texto lido por JSON.parse, que o navegador lê mais
// rápido que um objeto escrito em JS.
// A tabela de confrontos vai compacta (compactarTabela, no draft.mjs) e a página a remonta.
// A rotação vai só no estado.json, com a versão dos dados (publicacao.mjs). A lista do
// máximo no Ranqueado e o endereço da Worker entram aqui, e não no dados.json, pra que o
// --so-pagina também leve o que mudou no config.json.
async function montarPagina(dados) {
  const [modelo, tier, draft] = await Promise.all(['modelo.html', 'tier.mjs', 'draft.mjs'].map((f) => readFile(new URL(f, dir), 'utf8')));
  const semExport = (texto) => texto.replace(/^export /gm, '');
  const { lista: maxNoRanqueado, avisos } = listaDoMaximo(config.maxNoRanqueado, brawlersDe(dados.partes));
  for (const aviso of avisos) console.warn(`maxNoRanqueado, no config.json: ${aviso}`);
  const { worker, avisos: avisosWorker } = enderecoDaWorker(config.worker);
  for (const aviso of avisosWorker) console.warn(`worker, no config.json: ${aviso}`);
  // A voz é um extra: se ela falhar, o site sai sem o microfone em vez de não sair.
  const voz = await gravarVoz().catch((e) => { console.warn(`voz: ficou de fora desta rodada: ${e.message}`); return null; });
  const { principal, trofeu, ligas, rotacao } = separarRotacao({ ...dados, maxNoRanqueado, worker, voz }, compactarTabela);
  const jsonPrincipal = JSON.stringify(principal);
  const jsonTrofeu = JSON.stringify(trofeu);
  const jsonLigas = ligas.map((l) => ({ id: l.id, json: JSON.stringify(l.mapas) }));
  const versao = versaoDe(jsonPrincipal, jsonTrofeu, ...jsonLigas.map((l) => l.json));
  const anterior = await readFile(new URL('site/estado.json', dir), 'utf8').then(JSON.parse).catch(() => null);
  const em = versaoEm(anterior, versao, new Date().toISOString());
  const pagina = modelo
    .replace('/*__TIER__*/', () => semExport(tier))
    .replace('/*__DRAFT__*/', () => semExport(draft))
    .replaceAll('__VERSAO__', versao);
  // O texto vai num JSON.parse: a versão entra no fim do objeto, sem refazer o JSON inteiro.
  const lerDepois = (json) => `JSON.parse(${JSON.stringify(json)})`;
  const comVersao = `${jsonPrincipal.slice(0, -1)},"versao":${JSON.stringify(versao)},"versaoEm":${JSON.stringify(em)}}`;
  await mkdir(new URL('site/', dir), { recursive: true });
  await writeFile(new URL('site/index.html', dir), pagina);
  await writeFile(new URL('site/dados.js', dir), `const DADOS = ${lerDepois(comVersao)};\n`);
  // A versão vai junto: a borda do GitHub Pages ignora o ?v= e pode entregar o arquivo de
  // outra geração a uma página aberta há horas, que então confere se saiu versão nova.
  await writeFile(new URL('site/dados-trofeu.js', dir), `trofeuChegou(${lerDepois(jsonTrofeu)}, ${JSON.stringify(versao)});\n`);
  for (const { id, json } of jsonLigas) {
    await writeFile(new URL(`site/dados-liga-${id}.js`, dir), `ligaChegou(${JSON.stringify(id)}, ${lerDepois(json)}, ${JSON.stringify(versao)});\n`);
  }
  const estado = montarEstado({ publicadoEm: new Date().toISOString(), partes: dados.partes, versao, versaoEm: em, rotacao });
  await writeFile(new URL('site/estado.json', dir), JSON.stringify(estado));
}

// Os módulos da voz do Draft vão como estão, numa pasta com a versão deles no nome. A página
// só os baixa quando alguém clica no microfone. Devolve o que o dados.js leva, ou null.
const MODULOS_DA_VOZ = ['faixa.mjs', 'interprete.mjs', 'marcador.mjs', 'ouvido.mjs', 'registro.mjs', 'som.mjs'];
async function gravarVoz() {
  const { voz, avisos } = configDaVoz(config.voz);
  for (const aviso of avisos) console.warn(`voz, no config.json: ${aviso}`);
  if (!voz) return null;
  const textos = await Promise.all(MODULOS_DA_VOZ.map((f) => readFile(new URL(`voz/${f}`, dir), 'utf8')));
  const pasta = `voz-${versaoDe(...textos)}`;
  const site = new URL('site/', dir);
  await mkdir(new URL(`${pasta}/`, site), { recursive: true });
  await Promise.all(MODULOS_DA_VOZ.map((f, i) => writeFile(new URL(`${pasta}/${f}`, site), textos[i])));
  const nomes = (await readdir(site)).filter((n) => /^voz-[0-9a-f]{12}$/.test(n));
  const pastas = await Promise.all(nomes.map(async (nome) => ({ nome, em: (await stat(new URL(nome, site))).mtimeMs })));
  for (const velha of pastasVelhas(pastas, pasta)) await rm(new URL(velha, site), { recursive: true });
  return { ...voz, pasta };
}

// --so-pagina refaz o site/index.html com o dados.json que já existe, sem pedido ao BTN
// nem ao wiki: serve pra ver mudança no modelo.html, no tier.mjs ou no draft.mjs. Os nomes e as
// imagens do jogo entram também, e o dados.json é regravado com eles.
async function soPagina() {
  const dados = JSON.parse(await readFile(new URL('dados.json', dir), 'utf8'));
  dados.nomes = await nomesEImagens(dados.partes);
  await writeFile(new URL('dados.json', dir), JSON.stringify(dados));
  await montarPagina(dados);
  console.log('ok: site/index.html refeito com o dados.json');
}

(process.argv.includes('--so-pagina') ? soPagina : main)().catch((e) => {
  console.error('falhou:', e.message);
  process.exit(1);
});
