// O registro dos erros da voz: só texto, nunca som. Monta os lotes que vão para o banco; quem envia
// é a página. Guarda a fala a partir da palavra de comando, e só quando ela marcou, desfez ou
// procurou um nome. Qualquer outra fala vira uma contagem, porque pode ser conversa de quem está perto.
import { limparTexto, textoDoComando } from './interprete.mjs';

const LOTE_MAXIMO = 19_000; // A Worker recusa acima de 20.000 bytes.
const TEXTO_MAXIMO = 500;
const GRUPOS = ['bloqueios', 'eles', 'nos'];
const bytes = (o) => new TextEncoder().encode(JSON.stringify(o)).length;
const nomesDe = (partida) => GRUPOS.flatMap((g) => partida[g].map((n) => `${g}:${n}`));

/**
 * completo: guarda também o texto das falas sem comando (?voz=completo, só no navegador do Kauê).
 * permitido: função, porque a pessoa pode desligar o registro no meio da partida.
 */
export function criarRegistro({ versao, interpretar, enviar, sortear, completo = false, permitido }) {
  let id, codigo, mapa = '', naMesa = [], eventos = [], semComando = 0;

  const montar = () => ({ partida: codigo, versao, mapa, eventos: semComando ? [...eventos, { tipo: 'semComando', falas: semComando }] : eventos });
  function fechar() {
    const lote = montar();
    eventos = []; semComando = 0;
    if (lote.eventos.length && permitido()) enviar(lote);
  }
  function guardar(evento) {
    if (bytes(montar()) + bytes(evento) > LOTE_MAXIMO) fechar();
    eventos.push(evento);
  }

  return {
    fechar,
    // fez: ['eles:Brock'], só o que mudou o Draft. procurou: a fala foi para o Whisper.
    // grupo: o que ela herdou da fala anterior ("e a Bia"); aí ela só tem nomes e pode ir inteira.
    fala({ texto, ingles = '', whisper = '', grupo, fez, procurou = false, ms }) {
      if (!permitido()) return;
      if (!completo && !fez.length && !procurou) { semComando++; return; }
      const cortar = (t) => (completo ? t : textoDoComando(interpretar(t))).slice(0, TEXTO_MAXIMO);
      const evento = {
        tipo: 'fala', texto: grupo ? limparTexto(texto).slice(0, TEXTO_MAXIMO) : cortar(texto), ingles: cortar(ingles), whisper: cortar(whisper),
        grupo, procurou, fez, ms,
      };
      guardar(Object.fromEntries(Object.entries(evento).filter(([, v]) => v !== '' && v !== false && v != null)));
    },
    // Chamado depois de cada mudança. Sem daVoz, a diferença foi feita na mão: é ela que mostra o erro.
    estado(partida, { daVoz = false } = {}) {
      if (partida.id !== id) {
        fechar();
        id = partida.id; codigo = sortear(); naMesa = [];
      }
      mapa = partida.mapa;
      const agora = nomesDe(partida), antes = naMesa;
      naMesa = agora;
      if (daVoz || !permitido()) return;
      const pos = agora.filter((x) => !antes.includes(x)), tirou = antes.filter((x) => !agora.includes(x));
      if (pos.length || tirou.length) guardar({ tipo: 'mao', pos, tirou });
    },
  };
}
