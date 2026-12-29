// A voz do Draft: junta o microfone, as regras, o Whisper e o registro, e desenha a frase ouvida. A página
// só baixa este arquivo quando alguém clica no microfone, e a mesa é a única porta dele para o Draft.
import { criarInterprete } from './interprete.mjs';
import { criarOuvido } from './ouvido.mjs';
import { criarMarcador } from './marcador.mjs';
import { criarRegistro } from './registro.mjs';

const WHISPER_MS = 6000;
const ESTADO_MS = 2000;
const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
const CLASSES = { grupo: 'vz-g', desfaz: 'vz-g', nome: 'vz-n', desconhecido: 'vz-x' };

function criarTela(elemento, mesa) {
  const frase = elemento.querySelector('.vz-frase');
  const pedaco = (classe, texto) => { const s = document.createElement('span'); s.className = classe; s.textContent = texto; return s; };
  function limpar(erro = false) {
    frase.replaceChildren();
    elemento.classList.toggle('vz-erro', erro);
  }
  // Frase comprida: o começo, já marcado, sai para o fim caber.
  function por(s) {
    frase.append(s);
    while (frase.scrollWidth > frase.clientWidth + 1 && frase.children.length > 1) frase.firstElementChild.remove();
  }
  return {
    frase(partes) {
      const elementos = new Map();
      limpar();
      for (const x of partes) {
        const s = pedaco(CLASSES[x.tipo] ?? 'vz-p', x.tipo === 'nome' ? '' : x.texto);
        if (x.tipo === 'nome') { s.innerHTML = mesa.retrato(x.nome); s.append(mesa.nomePt(x.nome)); }
        por(s);
        elementos.set(x, s);
      }
      return (parte) => elementos.get(parte) ?? elemento;
    },
    aviso(texto, erro = false) {
      elemento.classList.toggle('vz-erro', erro);
      por(pedaco('vz-aviso', texto));
      mesa.avisar(texto);
    },
    ouvi(texto) { limpar(); por(pedaco('vz-p', `Ouvi “${texto}”. Nada marcado.`)); },
    dizer(texto, erro = false) { limpar(erro); por(pedaco('vz-aviso', texto)); mesa.avisar(texto); },
    descansar() { limpar(); por(pedaco('vz-aviso', 'Pode falar.')); por(pedaco('vz-p', '“inimigo Piper”')); },
  };
}

// As barrinhas do volume, da mais nova (à direita) para a mais velha.
function criarOnda(elemento, volume) {
  const canvas = elemento.querySelector('canvas'), historico = Array(60).fill(0);
  let quadro = 0, atual = 0, n = 0;
  function pintar() {
    quadro = requestAnimationFrame(pintar);
    const alvo = volume();
    atual += (alvo - atual) * (alvo > atual ? 0.5 : 0.16);
    elemento.style.setProperty('--vol', atual.toFixed(3));
    if (++n % 2) return;
    historico.unshift(atual); historico.pop();
    const { width: l, height: a } = canvas.getBoundingClientRect(), d = devicePixelRatio;
    if (!l) return;
    if (canvas.width !== Math.round(l * d)) { canvas.width = Math.round(l * d); canvas.height = Math.round(a * d); }
    const x = canvas.getContext('2d'), barras = Math.floor(l / 8);
    x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, l, a); x.fillStyle = getComputedStyle(elemento).color;
    for (let i = 0; i < barras; i++) {
      const h = Math.max(4, historico[Math.floor((barras - 1 - i) * 60 / barras)] * a * 0.92);
      x.beginPath(); x.roundRect(i * 8, (a - h) / 2, 4, h, 2); x.fill();
    }
  }
  return { comecar: pintar, parar() { cancelAnimationFrame(quadro); elemento.style.setProperty('--vol', 0); } };
}

/**
 * mesa: { nomes: [{ nome, formas }], versao, worker, completo, partida(), marcar(nome, origem, grupo), desfazer(),
 *   desmarcar(grupo, nome), trocarGrupo(grupo), retrato(nome), nomePt(nome), registroPermitido(), avisar(texto) }
 */
export function abrirVoz(mesa, elemento) {
  const interpretar = criarInterprete(mesa.nomes), botao = elemento.querySelector('.vz-mic'), tela = criarTela(elemento, mesa);
  const contexto = `Bloqueados, inimigo pegou, meu time pegou. ${mesa.nomes.map((n) => n.nome).join(' ')}`;
  const registro = criarRegistro({
    versao: mesa.versao, interpretar, completo: mesa.completo, permitido: mesa.registroPermitido, sortear: () => crypto.randomUUID(),
    // O sendBeacon sai mesmo com a aba fechando. Texto puro, para o navegador não consultar a Worker antes.
    enviar: (lote) => { navigator.sendBeacon(`${mesa.worker}/registro`, JSON.stringify(lote)); },
  });
  let marcador = null, vigia = 0, vez = 0, ligada = false;
  const ouvido = criarOuvido({
    aoParcial: (texto) => marcador?.parcial(texto),
    aoFinal: (fala) => marcador?.final(fala),
    aoBaixar: () => tela.dizer('Baixando os idiomas, uma vez só. Pode levar um minuto…'),
    aoErro: (motivo) => { desligar(); tela.dizer(motivo, true); },
  });
  const onda = criarOnda(elemento, ouvido.volume);

  async function perguntar(som) {
    const inicio = performance.now(), ms = () => Math.round(performance.now() - inicio);
    try {
      const audio = await som();
      if (!audio) return { texto: '', ms: ms() };
      const r = await fetch(`${mesa.worker}/ouvir`, { method: 'POST', body: `${contexto}\n${audio}`, signal: AbortSignal.timeout(WHISPER_MS) });
      return { texto: r.ok ? (await r.json()).texto : '', ms: ms() };
    } catch {
      return { texto: '', ms: ms() };
    }
  }
  // Sem resposta da Worker, a voz segue só com o Chrome.
  async function emPausa() {
    try {
      return (await (await fetch(`${mesa.worker}/estado`, { cache: 'no-store', signal: AbortSignal.timeout(ESTADO_MS) })).json()).ligada === false;
    } catch {
      return false;
    }
  }
  function mostrar(sim) {
    ligada = sim;
    elemento.classList.toggle('vz-on', sim);
    botao.setAttribute('aria-pressed', sim);
  }

  async function ligar() {
    const minha = ++vez;
    mostrar(true);
    tela.dizer('Ligando…');
    if (await emPausa()) { if (minha === vez) { desligar(); tela.dizer('A voz está em pausa.'); } return; }
    if (minha !== vez || !await ouvido.ligar() || minha !== vez) return;
    marcador = criarMarcador({ mesa, tela, registro, interpretar, perguntar, esperar });
    registro.estado(mesa.partida());
    // O que muda sem passar pela voz foi feito na mão.
    vigia = setInterval(() => registro.estado(mesa.partida()), 1000);
    onda.comecar();
    tela.descansar();
  }
  function desligar() {
    if (!ligada) return;
    vez++;
    clearInterval(vigia);
    if (marcador) { marcador.parar(); marcador = null; registro.estado(mesa.partida()); }
    ouvido.desligar(); onda.parar(); registro.fechar();
    mostrar(false);
    tela.dizer('Falar em vez de digitar');
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) registro.fechar(); });
  addEventListener('pagehide', () => registro.fechar());

  return { alternar: () => (ligada ? desligar() : ligar()), desligar };
}
