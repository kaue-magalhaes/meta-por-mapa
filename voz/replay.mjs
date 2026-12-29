// Compara as regras de antes com as de agora em toda fala já registrada. Mudou o interprete.mjs?
// Rode antes de publicar: nenhuma fala que dava certo pode piorar.
//   node voz/replay.mjs <regras-velhas.mjs> <falas.jsonl>
// O arquivo tem um objeto por linha: a linha do banco (com `eventos`) ou a do rascunho.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import * as novas from './interprete.mjs';

const [regrasVelhas, falas] = process.argv.slice(2);
if (!falas) { console.error('Uso: node voz/replay.mjs <regras-velhas.mjs> <falas.jsonl>'); process.exit(1); }
const velhas = await import(pathToFileURL(resolve(regrasVelhas)));
const nomes = JSON.parse(readFileSync(new URL('./nomes.fixture.json', import.meta.url)));

const textos = (o) => {
  if (o.eventos) return (typeof o.eventos === 'string' ? JSON.parse(o.eventos) : o.eventos).flatMap(textos);
  if (o.tentativas) return o.tentativas.flatMap(textos);
  return [o.texto, typeof o.whisper === 'string' ? o.whisper : o.whisper?.texto, ...(o.ouvido ?? [])].filter(Boolean);
};
const leitor = (regras) => {
  const interpretar = regras.criarInterprete(nomes);
  return (texto) => regras.comandos(interpretar(texto), 'bloqueios').filter((c) => c.faz !== 'grupo')
    .map((c) => (c.faz === 'marca' ? `${c.grupo}:${c.nome}` : c.faz === 'desfaz' ? 'desfaz' : `?${c.texto}`)).join(' ') || '(nada)';
};
const antes = leitor(velhas), agora = leitor(novas);

const lista = readFileSync(falas, 'utf8').split('\n').filter((l) => l.trim()).flatMap((l) => textos(JSON.parse(l)));
let diferentes = 0;
for (const t of lista) {
  const a = antes(t), b = agora(t);
  if (a !== b) { diferentes++; console.log(`${t}\n   antes: ${a}\n   agora: ${b}`); }
}
console.log(`${lista.length} falas, ${diferentes} diferentes`);
