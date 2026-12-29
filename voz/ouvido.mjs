// O microfone e o reconhecimento do Chrome, que roda nesta máquina. Não desenha nada e não sabe o que
// é um brawler: entrega o texto e, a quem pedir, o som da frase. O som só sai daqui por som().
import { HZ, fim, wavBase64 } from './som.mjs';

const PT = 'pt-BR', EN = 'en-US';
const MEMORIA_MS = 20000; // Quanto som fica guardado na página.
const ANTES_MS = 1500;    // O texto aparece depois da fala: a frase começa um pouco antes dele.
const VOLUME_DE_VOZ = 0.02;
const disponivel = (idioma) => SpeechRecognition.available({ langs: [idioma], processLocally: true });

class Falha extends Error {}

// Na volta o português está pronto; `ingles` é uma promessa que diz se o inglês também ficou.
// O Chrome aceita um install por clique (visto em 29/12/2026): os dois idiomas vão no mesmo pedido.
async function prepararIdiomas(aoBaixar) {
  const [pt, en] = await Promise.all([disponivel(PT), disponivel(EN)]);
  if (pt === 'unavailable') throw new Falha('Este Chrome não tem o português para ouvir no computador.');
  const faltam = [pt !== 'available' && PT, en !== 'available' && en !== 'unavailable' && EN].filter(Boolean);
  if (!faltam.length) return { ingles: Promise.resolve(en === 'available') };
  const baixar = SpeechRecognition.install({ langs: faltam, processLocally: true });
  // Só falta o inglês, que é ajuda: a pessoa já pode falar enquanto ele baixa.
  if (pt === 'available') return { ingles: baixar.catch(() => false) };
  aoBaixar();
  const deu = await baixar.catch((e) => {
    throw new Falha(e.name === 'NotAllowedError' ? 'Clique no microfone de novo para baixar o idioma.' : 'O idioma não baixou. Clique no microfone de novo.');
  });
  if (!deu) throw new Falha('O idioma não baixou. Clique no microfone de novo.');
  return { ingles: Promise.resolve(faltam.includes(EN)) };
}

/**
 * aoParcial(texto): o que se ouviu até agora; ainda pode mudar.
 * aoFinal: chega uma vez por frase, com texto vazio quando o Chrome desiste dela.
 * aoFinal({ texto, comecou, terminou, demora, ingles, som }): a frase pronta. demora é o tempo, em ms, desde que a
 *   pessoa parou de falar. ingles() dá o que o segundo ouvido escreveu; som() dá o WAV em base64.
 * aoErro(motivo): o ouvido parou e já soltou o microfone.
 */
export function criarOuvido({ aoParcial, aoFinal, aoErro, aoBaixar }) {
  let vez = 0, contexto = null, fluxo = null, meu = false, analisador = null;
  let anel = [], doIngles = [], ultimaVoz = 0, comecou = 0, fimAnterior = 0, quedas = [];
  const abertos = new Set(), onda = new Uint8Array(512);

  function desligar() {
    vez++;
    for (const r of abertos) r.abort();
    abertos.clear();
    if (meu) fluxo?.getTracks().forEach((t) => t.stop());
    contexto?.close();
    contexto = fluxo = analisador = null; anel = []; doIngles = []; quedas = []; comecou = 0;
  }
  function parar(motivo) { desligar(); aoErro(motivo); }

  function guardarSom() {
    const fonte = contexto.createMediaStreamSource(fluxo), gravador = contexto.createScriptProcessor(4096, 1, 1);
    analisador = contexto.createAnalyser(); analisador.fftSize = 512; fonte.connect(analisador);
    gravador.onaudioprocess = (e) => {
      const x = new Float32Array(e.inputBuffer.getChannelData(0)), t = performance.now();
      anel.push({ t, x });
      while (anel[0].t < t - MEMORIA_MS) anel.shift();
      if (Math.sqrt(x.reduce((s, a) => s + a * a, 0) / x.length) > VOLUME_DE_VOZ) ultimaVoz = t;
    };
    fonte.connect(gravador); gravador.connect(contexto.destination); // A saída fica muda: ninguém escreve nela.
    contexto.resume();
  }
  async function cortar(pedacos, hz) {
    const total = pedacos.reduce((n, p) => n + p.x.length, 0);
    if (!total) return null;
    const cru = new AudioBuffer({ length: total, sampleRate: hz });
    let i = 0;
    for (const { x } of pedacos) { cru.copyToChannel(x, 0, i); i += x.length; }
    const saida = new OfflineAudioContext(1, Math.ceil(total * HZ / hz), HZ), fonte = saida.createBufferSource();
    fonte.buffer = cru; fonte.connect(saida.destination); fonte.start();
    return wavBase64(fim((await saida.startRendering()).getChannelData(0)));
  }

  function terminou(texto) {
    const agora = performance.now(), inicio = comecou || agora, de = Math.max(fimAnterior, inicio - ANTES_MS);
    comecou = 0; fimAnterior = agora;
    const hz = contexto.sampleRate;
    aoFinal({
      texto: texto.trim(), comecou: inicio, terminou: agora, demora: ultimaVoz ? Math.round(agora - ultimaVoz) : null,
      ingles() {
        const ouvido = doIngles.filter((x) => x.t >= inicio - 300).map((x) => x.texto).join(' ').trim();
        doIngles = [];
        return ouvido;
      },
      som: () => cortar(anel.filter((p) => p.t >= de && p.t <= agora + 90), hz),
    });
  }

  function escutar(minha, idioma) {
    const r = new SpeechRecognition(), segundo = idioma === EN;
    let acabou = false;
    abertos.add(r);
    r.lang = idioma; r.processLocally = true; r.continuous = true; r.interimResults = true;
    r.onresult = (e) => {
      if (minha !== vez) return;
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const texto = e.results[i][0].transcript, final = e.results[i].isFinal;
        if (segundo) { if (final) doIngles.push({ t: performance.now(), texto }); continue; }
        if (final) terminou(texto);
        else if (texto.trim()) { comecou ||= performance.now(); aoParcial(texto.trim()); }
      }
    };
    r.onerror = (e) => {
      if (minha !== vez || e.error === 'no-speech' || e.error === 'aborted') return;
      acabou = true;
      if (!segundo) parar(e.error === 'audio-capture' ? 'O microfone parou de responder.' : 'O Chrome parou de ouvir. Clique no microfone de novo.');
    };
    // A sessão cai sozinha depois de um silêncio: volta enquanto a voz estiver ligada.
    r.onend = () => {
      abertos.delete(r);
      if (minha !== vez || acabou) return;
      if (!segundo && comecou) terminou('');
      const agora = performance.now();
      quedas = [...quedas.filter((t) => agora - t < 10000), agora];
      if (quedas.length > 12) return parar('O Chrome parou de ouvir. Clique no microfone de novo.');
      setTimeout(() => {
        if (minha !== vez) return;
        // start() lança erro quando o microfone foi tirado: sem isto a voz ficava "ligada" e surda.
        try { escutar(minha, idioma); } catch { parar('O microfone parou de responder.'); }
      }, 60);
    };
    // A faixa é a da página: um microfone só. Sem faixa, start() abriria outro.
    r.start(fluxo.getAudioTracks()[0]);
  }

  return {
    desligar,
    /** Resolve quando a pessoa já pode falar. Devolve false se foi desligado ou falhou no caminho. */
    async ligar(emprestado) {
      desligar();
      const minha = vez;
      try {
        const { ingles } = await prepararIdiomas(aoBaixar);
        if (minha !== vez) return false;
        const f = emprestado ?? await navigator.mediaDevices.getUserMedia({ audio: true });
        if (minha !== vez) { if (!emprestado) f.getTracks().forEach((t) => t.stop()); return false; }
        fluxo = f; meu = !emprestado; contexto = new AudioContext(); fimAnterior = performance.now();
        f.getAudioTracks()[0].addEventListener('ended', () => { if (minha === vez) parar('O microfone parou de responder.'); });
        guardarSom();
        escutar(minha, PT);
        ingles.then((tem) => { if (tem && minha === vez) escutar(minha, EN); });
        return true;
      } catch (e) {
        if (minha !== vez) return false;
        parar(e instanceof Falha ? e.message : e.name === 'NotAllowedError' ? 'O microfone está bloqueado neste site. Libere no cadeado do endereço.'
          : e.name === 'NotFoundError' ? 'Não achei nenhum microfone.' : 'Não deu para ligar o microfone.');
        return false;
      }
    },
    volume() {
      if (!analisador) return 0;
      analisador.getByteTimeDomainData(onda);
      return Math.min(1, Math.sqrt(onda.reduce((s, v) => s + ((v - 128) / 128) ** 2, 0) / onda.length) * 6);
    },
  };
}
