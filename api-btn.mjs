// A API pública do Brawl Time Ninja (BTN), v1: endereço, ritmo, novas tentativas e leitura
// da resposta. Documentação: https://api.brawltime.ninja. A rede, o relógio e a espera vêm
// de fora, para ter teste sem gastar a cota (api-btn.test.mjs).
//
// A cota é de 3.000 créditos por dia e volta às 00:00 UTC. O preço de uma consulta depende
// do que ela varre: em 30/12/2026, num bloco de 14 dias, brawlers por mapa custou 1 crédito,
// os confrontos de um mapa inteiro 12, e os de 24 mapas para 8 brawlers, 2. Por isso duplas
// e confrontos saem em grupos de brawlers.
import { emGrupos } from './calculo.mjs';

const API = 'https://api.brawltime.ninja/v1/stats';
// O máximo de linhas numa resposta. Acima disso ela vem cortada, com truncated: true.
export const LIMITE_LINHAS = 20_000;
const TENTATIVAS = 3;
const PRAZO = 60_000;
// Espera pedida pela API acima disso: a coleta desiste e a rodada seguinte tenta.
const ESPERA_MAXIMA = 5 * 60_000;

// lerToken: função que devolve a chave, chamada só no primeiro pedido. intervalo: ms entre
// um pedido e o seguinte. avisar: recebe o texto de cada nova tentativa.
export function criarApiBtn({ lerToken, agente, intervalo, buscar = fetch, esperar, relogio = Date.now, avisar = console.warn }) {
  let token;
  let ultimo = -Infinity;
  // Até quando nenhum pedido sai: a API pediu uma espera longa ou a cota do dia acabou.
  let barradaAte = -Infinity;
  const uso = { pedidos: 0, cota: null, resta: null };

  // Um pedido, sem repetir. Devolve { linhas } ou { erro, repetir, espera?, cortada? }.
  async function pedir(url) {
    let r;
    let texto;
    try {
      r = await buscar(url, { headers: { 'User-Agent': agente, Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(PRAZO) });
      texto = await r.text();
    } catch (e) {
      return { erro: `falha de rede (${e.cause?.code ?? e.cause?.message ?? e.message})`, repetir: true };
    }
    const numero = (nome) => (r.headers.get(nome) == null ? null : Number(r.headers.get(nome)));
    uso.cota = numero('x-ratelimit-limit') ?? uso.cota;
    uso.resta = numero('x-ratelimit-remaining') ?? uso.resta;
    let j = null;
    try { j = JSON.parse(texto); } catch { /* erro em HTML: vale o status */ }
    if (r.ok) {
      if (!Array.isArray(j?.data)) return { erro: 'resposta sem a lista de linhas: a API mudou o formato?' };
      if (j.truncated) return { erro: `a resposta passou de ${LIMITE_LINHAS} linhas e veio cortada`, cortada: true };
      return { linhas: j.data };
    }
    const espera = esperaPedida(r.headers.get('retry-after'), relogio());
    const semCota = j?.code === 'daily_limit';
    if (semCota) barradaAte = Infinity;
    else if (espera > ESPERA_MAXIMA) barradaAte = relogio() + espera;
    const detalhe = j ? `${j.code ?? ''} ${j.detail ?? j.title ?? ''}` : texto.slice(0, 120).replace(/\s+/g, ' ');
    return {
      erro: `HTTP ${r.status} ${detalhe}`.trim(),
      repetir: relogio() >= barradaAte && (r.status === 429 || r.status >= 500),
      espera,
    };
  }

  // As linhas de uma tabela (brawlers, allies, enemies). parametros são os da API; lista vira
  // parâmetro repetido e undefined fica de fora. Os pedidos saem um por vez.
  async function consultar(tabela, parametros) {
    if (relogio() < barradaAte) {
      throw new Error(`${tabela}: pedido não enviado, ${barradaAte === Infinity ? 'a cota do dia no BTN acabou' : `a API pediu para esperar até ${new Date(barradaAte).toISOString()}`}`);
    }
    token ??= await lerToken();
    const url = enderecoDe(tabela, { ...parametros, limit: LIMITE_LINHAS });
    for (let tentativa = 1; ; tentativa++) {
      await esperar(Math.max(0, ultimo + intervalo - relogio()));
      ultimo = relogio();
      uso.pedidos++;
      const { linhas, erro, repetir, espera, cortada } = await pedir(url);
      if (linhas) {
        const falta = campoQueFalta(linhas, parametros);
        if (falta) throw new Error(`${tabela}: resposta sem o campo ${falta}: a API mudou o formato?`);
        return arrumar(linhas, parametros);
      }
      if (!repetir || tentativa === TENTATIVAS) {
        throw Object.assign(new Error(`${tabela}: ${erro}`), { cortada });
      }
      avisar(`${tabela}: ${erro}, tentando de novo`);
      await esperar(espera ?? 60_000 * tentativa);
    }
  }

  // A mesma consulta com os valores de um filtro (campo: 'map' ou 'brawler') divididos em
  // grupos. Grupo que ainda passar do limite de linhas é partido ao meio.
  async function consultarEmGrupos(tabela, campo, valores, porGrupo, parametros) {
    const linhas = [];
    const buscarGrupo = async (grupo) => {
      let parte;
      try {
        parte = await consultar(tabela, { ...parametros, [campo]: grupo });
      } catch (e) {
        if (!e.cortada || grupo.length === 1) throw e;
        const meio = Math.ceil(grupo.length / 2);
        await buscarGrupo(grupo.slice(0, meio));
        await buscarGrupo(grupo.slice(meio));
        return;
      }
      // push(...parte) estoura a pilha com muitas linhas.
      for (const r of parte) linhas.push(r);
    };
    for (const grupo of emGrupos(valores, porGrupo)) await buscarGrupo(grupo);
    return linhas;
  }

  return { consultar, consultarEmGrupos, uso };
}

export function enderecoDe(tabela, parametros) {
  const q = new URLSearchParams();
  for (const [nome, valor] of Object.entries(parametros)) {
    for (const v of [valor].flat()) if (v !== undefined) q.append(nome, v);
  }
  return `${API}/${tabela}?${q}`;
}

// O primeiro campo pedido que não veio em alguma linha. A API manda null quando não tem o
// valor, nunca tira o campo (respostas de 30/12/2026); sem isto, uma medida que mudasse de
// nome esvaziaria as listas sem erro. O eventId vem sozinho junto com o mapa.
function campoQueFalta(linhas, { groupBy = [], metric = [] }) {
  const campos = [groupBy, metric].flat();
  if (campos.includes('map')) campos.push('eventId');
  return campos.find((campo) => linhas.some((r) => !(campo in r)));
}

// As contas chamam de timestamp a hora da última partida. Linha sem vitória, quando a
// consulta pediu a vitória, sai: Number(null) viraria 0% de vitória.
function arrumar(linhas, { metric = [] }) {
  const comVitoria = [metric].flat().includes('winRate');
  return linhas
    .filter((r) => !comVitoria || r.winRate != null)
    .map(({ lastBattleTime, ...r }) => (lastBattleTime === undefined ? r : { ...r, timestamp: lastBattleTime }));
}

// O Retry-After vem em segundos ou como data. Devolve ms, ou undefined sem o cabeçalho.
function esperaPedida(valor, agora) {
  if (!valor) return undefined;
  const ms = Number.isNaN(Number(valor)) ? Date.parse(valor) - agora : Number(valor) * 1000;
  return Number.isNaN(ms) ? undefined : Math.max(0, ms);
}
