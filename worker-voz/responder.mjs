// worker-voz/responder.mjs
// A ponte da voz do Draft: leva o som ao Whisper, limita o uso e guarda o registro dos erros, só em
// texto. O Whisper, o banco e o relógio chegam como parâmetro, para testar com node --test sem a
// Cloudflare; index.mjs liga os de verdade. Nada do que foi ouvido vai para log.
// Decisões e fontes em ~/.claude/spec/brawl-meta/ferramenta-meta/2026-12-29-desenho-voz-no-site.md.

// A trava do dia, em segundos de fala. O grátis são 10.000 neurons por dia e o Whisper gasta 46,63 por
// minuto. No pior caso são 3.000 s em dobro e mais 6.000 s simples: 12.000 s cobrados, 9.326 neurons.
const DIA_EM_DOBRO = 3000;
const DIA_INTEIRO = 9000;
const SOM_MAXIMO_S = 10;
const CABECALHO = 44;
const BYTES_POR_S = 32000; // 16.000 amostras de 16 bits.
const CONTEXTO_MAXIMO = 1500;
// 10 s em base64 mais o contexto, que pode ter letra de até 3 bytes.
const CORPO_DO_SOM = Math.ceil((CABECALHO + SOM_MAXIMO_S * BYTES_POR_S) / 3) * 4 + CONTEXTO_MAXIMO * 3 + 1;

const LOTE_MAXIMO = 20_000;
const DIA_DE_REGISTRO = 4_000_000; // 360 MB em 90 dias; o banco grátis aceita 500 MB.
const DIAS_GUARDADOS = 90;

class Recusa extends Error {
  constructor(status, erro) { super(erro); this.status = status; this.erro = erro; }
}

const diaDe = (agora) => agora.toISOString().slice(0, 10);
const grandeDemais = (pedido, maximo) => Number(pedido.headers.get('content-length')) > maximo;

/** Os segundos de um WAV em base64. O número sai do tamanho do som, nunca do que a página diz. */
function segundosDe(som) {
  let v;
  try {
    v = new DataView(Uint8Array.from(atob(som.slice(0, 60)), (c) => c.charCodeAt(0)).buffer);
  } catch {
    throw new Recusa(400, 'som');
  }
  // Cabeçalho de outro formato faria o mesmo tamanho valer mais segundos e furaria a trava do dia.
  const certo = v.byteLength >= CABECALHO && v.getUint32(0) === 0x52494646 /* RIFF */ && v.getUint32(8) === 0x57415645 /* WAVE */
    && v.getUint32(12) === 0x666d7420 /* fmt */ && v.getUint32(16, true) === 16 && v.getUint16(20, true) === 1 && v.getUint16(22, true) === 1
    && v.getUint32(24, true) === 16000 && v.getUint16(34, true) === 16 && v.getUint32(36) === 0x64617461; /* data */
  const bytes = Math.floor(som.replace(/=+$/, '').length * 3 / 4) - CABECALHO;
  if (!certo || bytes <= 0) throw new Recusa(400, 'som');
  const segundos = bytes / BYTES_POR_S;
  if (segundos > SOM_MAXIMO_S) throw new Recusa(413, 'grande');
  return Math.ceil(segundos);
}

async function ouvir(pedido, { ia, banco, agora }) {
  if (grandeDemais(pedido, CORPO_DO_SOM)) throw new Recusa(413, 'grande');
  const corpo = await pedido.text(), fim = corpo.indexOf('\n');
  if (fim < 0) throw new Recusa(400, 'som');
  const audio = corpo.slice(fim + 1), segundos = segundosDe(audio);
  // A soma vem antes do Whisper: se ela falhar, o som não vai, e pedidos juntos não passam da trava.
  const total = await banco.somar(diaDe(agora), 'segundos', segundos);
  if (total > DIA_INTEIRO) throw new Recusa(429, 'limite');
  const opcoes = { audio, language: 'pt', beam_size: 1, condition_on_previous_text: false, initial_prompt: corpo.slice(0, Math.min(fim, CONTEXTO_MAXIMO)) };
  // O tempo do Whisper varia muito. Enquanto o dia deixa, vão dois pedidos iguais e vale o primeiro.
  const pedidos = Array.from({ length: total > DIA_EM_DOBRO ? 1 : 2 }, () => ia(opcoes));
  return { texto: (await Promise.any(pedidos)).text ?? '' };
}

const CAMPOS = ['partida', 'versao', 'mapa', 'eventos'];
const textoAte = (s, n) => typeof s === 'string' && s.length <= n;
function lerLote(corpo) {
  let lote;
  try { lote = JSON.parse(corpo); } catch { throw new Recusa(400, 'lote'); }
  const certo = lote && typeof lote === 'object' && Object.keys(lote).every((c) => CAMPOS.includes(c))
    && textoAte(lote.partida, 40) && textoAte(lote.versao, 20) && textoAte(lote.mapa, 100) && Array.isArray(lote.eventos);
  if (!certo) throw new Recusa(400, 'lote');
  return lote;
}

async function registrar(pedido, { banco, agora }) {
  if (grandeDemais(pedido, LOTE_MAXIMO)) throw new Recusa(413, 'grande');
  const corpo = await pedido.text(), bytes = new TextEncoder().encode(corpo).length;
  if (bytes > LOTE_MAXIMO) throw new Recusa(413, 'grande');
  const lote = lerLote(corpo), eventos = JSON.stringify(lote.eventos);
  // O que vai para o banco pode ser maior que o pedido: 1e20 vira 21 algarismos.
  if (await banco.somar(diaDe(agora), 'bytes', Math.max(bytes, eventos.length)) > DIA_DE_REGISTRO) throw new Recusa(429, 'limite');
  await banco.gravar({ ...lote, eventos, recebidoEm: agora.toISOString() });
  return null;
}

const ROTAS = {
  '/estado': { metodo: 'GET', fazer: async (_, { banco }) => ({ ligada: await banco.ligada() }) },
  '/ouvir': { metodo: 'POST', fazer: ouvir },
  '/registro': { metodo: 'POST', fazer: registrar },
};

async function dentroDoLimite(pedido, limite) {
  if (!limite) return true;
  try {
    return (await limite.limit({ key: pedido.headers.get('cf-connecting-ip') ?? 'sem-ip' })).success;
  } catch {
    return true; // A trava do dia, no banco, continua valendo.
  }
}

/**
 * @param {Request} pedido
 * @param {{ origem: string, ia: (opcoes: object) => Promise<{ text: string }>, agora: Date,
 *   limite?: { limit(o: { key: string }): Promise<{ success: boolean }> },
 *   banco: { ligada(): Promise<boolean>, somar(dia: string, campo: 'segundos' | 'bytes', n: number): Promise<number>,
 *     gravar(lote: object): Promise<void>, apagarAntesDe(data: string): Promise<void> } }} deps
 * @returns {Promise<Response>}
 */
export async function responder(pedido, { origem, ia, banco, limite, agora }) {
  // O CORS vai em toda resposta: sem ele, a página não consegue ler nem o motivo da recusa.
  const headers = { 'access-control-allow-origin': origem, vary: 'Origin', 'cache-control': 'no-store' };
  try {
    if (pedido.headers.get('origin') !== origem) throw new Recusa(403, 'origem');
    const rota = Object.hasOwn(ROTAS, new URL(pedido.url).pathname) && ROTAS[new URL(pedido.url).pathname];
    if (!rota) throw new Recusa(404, 'rota');
    if (pedido.method !== rota.metodo) throw new Recusa(405, 'metodo');
    if (rota.metodo === 'POST') {
      if (!await dentroDoLimite(pedido, limite)) throw new Recusa(429, 'ocupado');
      if (!await banco.ligada()) throw new Recusa(503, 'desligada');
    }
    const corpo = await rota.fazer(pedido, { ia, banco, agora });
    return corpo ? Response.json(corpo, { headers }) : new Response(null, { status: 204, headers });
  } catch (e) {
    const { status, erro } = e instanceof Recusa ? e : { status: 502, erro: 'fora' };
    return Response.json({ erro }, { status, headers });
  }
}

/** Apaga os lotes com mais de 90 dias. Roda uma vez por dia. */
export function limpar({ banco, agora }) {
  return banco.apagarAntesDe(new Date(agora.getTime() - DIAS_GUARDADOS * 86_400_000).toISOString());
}
