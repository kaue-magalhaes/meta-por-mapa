// Liga a lógica à Cloudflare: o Whisper, o banco D1, o limitador e a rotina diária.
import { responder, limpar } from './responder.mjs';

const SOMAR = Object.fromEntries(['segundos', 'bytes'].map((c) => [c,
  `INSERT INTO uso (dia, ${c}) VALUES (?, ?) ON CONFLICT (dia) DO UPDATE SET ${c} = ${c} + excluded.${c} RETURNING ${c} AS total`]));

export const bancoDe = (db) => ({
  ligada: async () => await db.prepare("SELECT valor FROM ajustes WHERE chave = 'ligada'").first('valor') === 1,
  somar: async (dia, campo, n) => db.prepare(SOMAR[campo]).bind(dia, n).first('total'),
  gravar: async (l) => { await db.prepare('INSERT INTO lotes (recebido_em, partida, versao, mapa, eventos) VALUES (?, ?, ?, ?, ?)').bind(l.recebidoEm, l.partida, l.versao, l.mapa, l.eventos).run(); },
  apagarAntesDe: async (data) => { await db.prepare('DELETE FROM lotes WHERE recebido_em < ?').bind(data).run(); },
});

export default {
  fetch: (pedido, env) => responder(pedido, {
    origem: env.ORIGEM, ia: (opcoes) => env.AI.run('@cf/openai/whisper-large-v3-turbo', opcoes), banco: bancoDe(env.DB), limite: env.LIMITE, agora: new Date(),
  }),
  scheduled: (_, env) => limpar({ banco: bancoDe(env.DB), agora: new Date() }),
};
