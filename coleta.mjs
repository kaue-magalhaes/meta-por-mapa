// O que a coleta pede ao BTN: quais tabelas, filtros e períodos dão as linhas cruas que o
// montagem.mjs espera. Recebe a API pronta (criarApiBtn, no api-btn.mjs) e o "agora"; não
// sabe de rede, arquivo nem token.
//
// As partidas entram por bloco de duas semanas (season, o rótulo do bloco), como na API
// antiga, para o peso por idade e o efeito dos patches continuarem os mesmos (31/12/2026).
import { blocosDesde, brawlersPorPedido, DIAS_PERIODO } from './calculo.mjs';
import { DIAS_MAPA, FAIXA_TROFEU, ehShowdown, separarPorModo } from './montagem.mjs';
import { LIMITE_LINHAS } from './api-btn.mjs';
import { LIGAS } from './ligas.mjs';

const VITORIA = ['picks', 'winRate'];
// Cada mapa dá uma linha por brawler em cada bloco, e o mesmo nome aparece em até 4 modos:
// 80 nomes ficaram em 6.570 linhas em 30/12/2026.
const MAPAS_POR_PEDIDO = 80;
const DIAS_MAPA_RANQUEADO = 14;
const DIAS_ESPECIAL = 2;

const diasAntes = (dias, agora) => new Date(agora - dias * 864e5).toISOString().slice(0, 10);
const blocosDosUltimos = (dias, agora) => blocosDesde(diasAntes(dias, agora), agora);
const nomesDe = (linhas) => [...new Set(linhas.map((r) => r.brawler))];

// O bloco em que começam as duplas e os counters, contando quantos blocos do mais novo para
// trás: { rotulo, de }. Eles juntam os blocos num período só, sem peso por idade.
export const inicioDosPares = (quantos, agora) => blocosDosUltimos(90, agora).slice(-quantos)[0];

// Um pedido por bloco do período, com o rótulo do bloco em cada linha. Bloco fechado sem
// nenhuma linha é erro: um só dos quatro vazio andava a nota até 3,84 pontos sem aviso
// (simulação de 31/12/2026). O último, em andamento, pode estar vazio logo depois da virada.
async function porBloco(agora, pedir) {
  const linhas = [];
  const blocos = blocosDosUltimos(DIAS_PERIODO, agora);
  for (const { rotulo, de, ate } of blocos) {
    const doBloco = await pedir({ since: de, until: ate });
    if (!doBloco.length && rotulo !== blocos.at(-1).rotulo) throw new Error(`o BTN não devolveu nenhuma partida de ${de} a ${ate}`);
    for (const r of doBloco) linhas.push({ ...r, season: rotulo });
  }
  return linhas;
}

// Duplas (allies) ou counters (enemies) em grupos de brawlers, com todos os lugares juntos:
// custa uma fração do pedido por mapa ou por modo (o porquê está no api-btn.mjs).
async function pares(api, tabela, { groupBy, lugares, brawlers, ...filtros }) {
  const outro = { allies: 'ally', enemies: 'enemy' }[tabela];
  const linhas = await api.consultarEmGrupos(tabela, 'brawler', brawlers, brawlersPorPedido(lugares, brawlers.length, LIMITE_LINHAS), {
    ...filtros, groupBy: [...groupBy, 'brawler', outro], metric: VITORIA,
  });
  if (!linhas.length) throw new Error(`${tabela}: o BTN não devolveu nenhum par de brawlers`);
  return linhas;
}

// Linhas para o mapasDoRanqueado. Sem filtro de liga: com ele, mapa novo some.
export const buscarMapasDoRanqueado = (api, agora) =>
  api.consultar('brawlers', {
    groupBy: ['mode', 'map'], metric: ['picks', 'lastBattleTime'], type: 'soloRanked', since: blocosDosUltimos(DIAS_MAPA_RANQUEADO, agora)[0].de,
  });

// As partidas do Ranqueado de uma faixa pra cima, por bloco. Com rankedRankMax nos filtros,
// só até essa faixa, contando ela.
const daFaixa = (api, agora, faixa, groupBy, filtros) =>
  porBloco(agora, (periodo) => api.consultar('brawlers', { groupBy, metric: VITORIA, rankedRankMin: faixa, ...filtros, ...periodo }));
const porModoNaFaixa = (api, agora, faixa, filtros) => daFaixa(api, agora, faixa, ['brawler', 'mode'], filtros);
const porMapaNaFaixa = (api, agora, faixa, map, filtros) => daFaixa(api, agora, faixa, ['brawler', 'mode', 'map'], { map, ...filtros });
const mapasSemRepetir = (lista) => [...new Set(lista.map((m) => m.mapa))];

// As linhas para o montarRanqueado. inicio: o primeiro dia das duplas e dos counters.
export async function buscarRanqueado(api, { lista, rank, inicio, agora }) {
  const mapas = mapasSemRepetir(lista);
  const doModo = await porModoNaFaixa(api, agora, rank);
  const comAbaixo = await porModoNaFaixa(api, agora, rank - 3);
  const doMapa = await porMapaNaFaixa(api, agora, rank, mapas);
  const dosPares = { groupBy: ['mode', 'map'], lugares: mapas.length, brawlers: nomesDe(doModo), map: mapas, rankedRankMin: rank, since: inicio };
  const aliados = await pares(api, 'allies', dosPares);
  const confrontos = await pares(api, 'enemies', dosPares);
  return { doModo, comAbaixo, doMapa, aliados, confrontos };
}

// As linhas para o montarLigas: Map id da liga -> { doModo, doMapa }, só com as partidas dela.
// São 32 pedidos: 2 consultas nos 4 blocos de cada uma das 4 ligas abaixo do Lendário+.
// Cada liga vem direto, com faixa mínima e máxima. Em 01/01/2027 ela era "dessa faixa pra
// cima" menos a faixa seguinte, e Bronze e Prata saiu com 45% menos partidas que em 30/12,
// sem erro no log. O PC tinha suspendido por 2h30 no meio da coleta; simulada nos dados de
// 30/12, a pausa tira 39%.
export async function buscarLigas(api, { lista, agora }) {
  const mapas = mapasSemRepetir(lista);
  const ligas = new Map();
  for (const { id, faixa, ate } of LIGAS.filter((l) => l.ate)) {
    const teto = { rankedRankMax: ate - 1 };
    ligas.set(id, {
      doModo: await porModoNaFaixa(api, agora, faixa, teto),
      doMapa: await porMapaNaFaixa(api, agora, faixa, mapas, teto),
    });
  }
  return ligas;
}

// Linhas para o mapasDoTrofeu.
export const buscarMapasDoTrofeu = (api, agora) =>
  api.consultar('brawlers', { groupBy: ['mode', 'map'], metric: ['picks'], trophiesMin: FAIXA_TROFEU * 100, since: blocosDosUltimos(DIAS_MAPA, agora)[0].de });

// As linhas para o montarTrofeu, com lista e modos do mapasDoTrofeu.
export async function buscarTrofeu(api, { lista, modos, inicio, agora }) {
  const faixa = { trophiesMin: FAIXA_TROFEU * 100 };
  const porModo = await porBloco(agora, (periodo) => api.consultar('brawlers', { groupBy: ['brawler', 'mode'], metric: VITORIA, ...faixa, ...periodo }));
  const doMapa = await porBloco(agora, (periodo) =>
    api.consultarEmGrupos('brawlers', 'map', lista.map((m) => m.mapa), MAPAS_POR_PEDIDO, {
      groupBy: ['brawler', 'mode', 'map'], metric: [...VITORIA, 'trophyChange', 'rank'], ...faixa, ...periodo,
    }));
  const dosPares = (quais) => ({ groupBy: ['mode'], lugares: quais.length, brawlers: nomesDe(porModo), mode: quais, ...faixa, since: inicio });
  const aliados = separarPorModo(modos, await pares(api, 'allies', dosPares(modos)));
  // No Showdown os inimigos são a sala inteira; confronto direto mede pouco. O null diz à
  // montagem que não se aplica; modo fora do Map é erro lá.
  const diretos = modos.filter((modo) => !ehShowdown(modo));
  const confrontos = separarPorModo(diretos, diretos.length ? await pares(api, 'enemies', dosPares(diretos)) : []);
  for (const modo of modos.filter(ehShowdown)) confrontos.set(modo, null);
  return { porModo, doMapa, aliados, confrontos };
}

// Linhas para o especiaisNoAr. ranked, na API, são as partidas de troféu, mais as poucas de
// torneio, desafio e Mega Boss; as do Ranqueado são soloRanked.
export const buscarEspeciais = (api, agora) =>
  api.consultar('brawlers', { groupBy: ['mode', 'map'], metric: ['picks', 'lastBattleTime'], type: 'ranked', since: blocosDosUltimos(DIAS_ESPECIAL, agora)[0].de });
