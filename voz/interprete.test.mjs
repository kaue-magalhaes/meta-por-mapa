import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { criarInterprete, comandos, juntar, comGrupoDe, continuar, desempatar, comandoClaro, precisaWhisper, textoDoComando } from './interprete.mjs';

// Os nomes de 29/12/2026, em inglês e em português. O nomes.json fica fora do git.
const NOMES = JSON.parse(readFileSync(new URL('./nomes.fixture.json', import.meta.url)));
const interpretar = criarInterprete(NOMES);
const faz = (fala, vez = 'bloqueios') => comandos(interpretar(fala), vez)
  .filter((c) => c.faz !== 'grupo').map((c) => (c.faz === 'marca' ? `${c.grupo}:${c.nome}` : c.faz === 'naoAchei' ? `?${c.texto}` : c.faz));

test('todo nome, em inglês e em português, acha o próprio brawler', () => {
  for (const { nome, formas } of NOMES) for (const f of formas) assert.deepEqual(faz(`inimigo pegou ${f}`), [`eles:${nome}`], f);
});
const CASOS = [
  ['bloqueados Shade, Gus e Amber; inimigo pegou Piper; meu time pegou Byron', ['bloqueios:Shade', 'bloqueios:Gus', 'bloqueios:Amber', 'eles:Piper', 'nos:Byron']],
  ['Enemy picked Crow and Spike', ['eles:Crow', 'eles:Spike']],
  ['banned Corvo and Crow', ['bloqueios:Crow', 'bloqueios:Crow']],
  ['coloca nos bloqueados o Bo', ['bloqueios:Bo']],
  ['inimigo pegou xeide', ['eles:Shade']],
  ['inimigo pegou o paiper', ['eles:Piper']],
  ['inimigo pegou mister p', ['eles:Mr. P']],
  ['inimigo baniu oito bits', ['bloqueios:8-Bit']],
  ['Piper e Bo', ['bloqueios:Piper', 'bloqueios:Bo']],
  ['desfaz', ['desfaz']],
  ['undo', ['desfaz']],
];
for (const [fala, quer] of CASOS) test(fala, () => assert.deepEqual(faz(fala), quer));
for (const fala of ['cara tu viu o jogo ontem', 'max bora comer uma pizza', 'a rosa foi no mercado', 'vou ali e já volto', 'eles foram embora daqui cedo', 'o spike foi muito ruim nessa']) {
  test(`conversa não marca: ${fala}`, () => assert.deepEqual(faz(fala), []));
}
test('nome curto não é chutado', () => {
  for (const x of ['gas', 'dig', 'mo']) assert.deepEqual(faz(`inimigo pegou ${x}`), [`?${x}`], x);
});

// Textos que o Chrome escreveu com a voz do Kauê em 28/12.
for (const [ouvido, quer] of [
  ['bloqueado cheio de gus e amber', ['bloqueios:Shade', 'bloqueios:Gus', 'bloqueios:Amber']], ['meu TIM pegou o bairro', ['nos:Byron']],
  ['inimigo pegou o speak', ['eles:Squeak']], ['meu time pegou isto', ['nos:Stu']], ['bloqueados Case canji e lume', ['bloqueios:Kaze', 'bloqueios:Kenji', 'bloqueios:Lumi']],
  ['cara bloquear o Mister PI', ['bloqueios:Mr. P']], ['não tem como', []], ['isto é um bairro bom', []],
]) test(`ouvido: ${ouvido}`, () => assert.deepEqual(faz(ouvido), quer));
const junto = (pt, en) => comandos(juntar(interpretar(pt), interpretar(en)), 'bloqueios').filter((c) => c.nome).map((c) => `${c.grupo}:${c.nome}`);
test('o inglês preenche o nome que o português perdeu', () => assert.deepEqual(junto('inimigo pegou escrito', 'Squeak'), ['eles:Squeak']));
test('o inglês preenche o grupo que ficou sem nome', () => assert.deepEqual(junto('inimigo pegou', 'Bo'), ['eles:Bo']));
test('o inglês não troca o nome que o português achou', () => assert.deepEqual(junto('inimigo pegou o Piper', 'Pierce'), ['eles:Piper']));
const doWhisper = (pt, w) => comandos(comGrupoDe(interpretar(pt), interpretar(w)), 'nos').filter((c) => c.nome).map((c) => `${c.grupo}:${c.nome}`);
test('Whisper sem a palavra de grupo usa a do Chrome, não a da vez', () => assert.deepEqual(doWhisper('bloqueados zzkt', 'Lily Draco'), ['bloqueios:Lily', 'bloqueios:Draco']));
test('Whisper com a palavra de grupo usa a dele', () => assert.deepEqual(doWhisper('inimigo pegou zzkt', 'Inimigo pegou Melodie'), ['eles:Melodie']));
test('Whisper que perdeu um dos dois grupos não marca ninguém', () => assert.deepEqual(doWhisper('inimigo zzkt meu time Wendy', 'Damian Wendy'), []));
const segue = (grupo, fala) => comandos(continuar(interpretar, fala, interpretar(fala), grupo), 'nos').filter((c) => c.nome).map((c) => `${c.grupo}:${c.nome}`);
test('fala depois da pausa continua no grupo', () => assert.deepEqual(segue('bloqueios', 'e a Bia'), ['bloqueios:Bea']));
test('fala com grupo próprio não herda o anterior', () => assert.deepEqual(segue('bloqueios', 'inimigo Piper'), ['eles:Piper']));
test('conversa depois da pausa não marca', () => { for (const c of ['cara o Piper joga demais', 'isto', 'tu pegou', 'e agora']) assert.deepEqual(segue('bloqueios', c), [], c); });
for (const [ouvido, quer] of [ // Primeira partida de verdade, 28/12.
  ['bloquear o mente', ['bloqueios:Mandy']], ['o inimigo pegou o bolo', ['eles:Bo']], ['o inimigo pegou Bolt', ['eles:Bolt']], ['o inimigo pegou Mc', ['eles:Emz']],
  ['no meu time o cara pegou o Edgar', ['nos:Edgar']], ['meu time pegou o estudo também', ['nos:Stu']], ['mexe me pegou piu', ['nos:Pearl']],
]) test(`partida: ${ouvido}`, () => assert.deepEqual(faz(ouvido), quer));
test('o inglês não entra no lugar de "meu"', () => assert.deepEqual(junto('meu inimigo pegou agora o gale e a tara', 'Byron'), ['eles:Gale', 'eles:Tara']));

// Partida de 29/12: o Bull não entrava.
for (const [fala, quer] of [
  ['baniram umbu', ['bloqueios:Bull']], ['banirambu', ['bloqueios:Bull']], ['Bloqueado Boo', ['bloqueios:Bull']],
  ['o inimigo pegou o Bull', ['eles:Bull']], ['o inimigo pegou o bule', ['eles:Bull']], ['o inimigo pegou o Bo', ['eles:Bo']],
  ['banir o Bibi e Nani', ['bloqueios:Bibi', 'bloqueios:Nani']], ['banheiro Thunder', ['bloqueios:Thunder Frogs']], ['nós te pegou Melody', ['nos:Melodie']],
  ['mano eu tentei uma partida aqui mas tá muito difícil dele conseguir entender quando eu falo que o inimigo pegou o Bull', ['eles:Bull']],
]) test(`partida de 29/12: ${fala.slice(0, 50)}`, () => assert.deepEqual(comandos(interpretar(fala), 'bloqueios').filter((c) => c.faz === 'marca').map((c) => `${c.grupo}:${c.nome}`), quer));
test('"burro" não vira nome sozinho: o Whisper decide entre Bo e Bull', () => assert.equal(interpretar('o inimigo pegou o burro').at(-1).tipo, 'desconhecido'));

// Partidas de 29/12, de manhã.
for (const [fala, quer] of [
  ['inimigo pegou Block', ['eles:Brock']], ['o inimigo pegou o Block o meu time pegou o vice', ['eles:Brock', 'nos:Vince']], ['bloquear o Block', ['bloqueios:Brock']],
  ['enemy picked Piper block Shade', ['eles:Piper', 'bloqueios:Shade']], ['block Shade', ['bloqueios:Shade']],
  ['meu time pegou o grão', ['nos:Grom']], ['meu colega pegou grão', ['nos:Grom']], ['meu time pegou Gray', ['nos:Gray']],
  ['inimigo pegou ali um', ['eles:Leon']], ['inimigo pegou ali', ['eles:Alli']], ['meu time pegou Mr Bean', ['nos:Mr. P']],
  ['meus times escolheu Darwin', ['nos:Darryl']], ['baniram ética emes e', ['bloqueios:Edgar', 'bloqueios:Emz']], ['bloquearam Lion Coach e piercing', ['bloqueios:Leon', 'bloqueios:Colt', 'bloqueios:Pierce']],
  ['Nossa meu Deus meu time pegou o cordelis', ['nos:Cordelius']], ['não errou', []], ['pouco', []], ['inimigo pegou pouco', ['eles:Poco']],
  ['tal Spike ele não pegou tá ligado mas beleza o inimigo pegou o Spike e o rico e o griff', ['eles:Spike', 'eles:Rico', 'eles:Griff']],
  ['ali já tá te ouvindo Ah tu pode falar sei lá bloqueado os seus Spike Chester tá ligado', ['bloqueios:Spike', 'bloqueios:Chester']],
]) test(`manhã de 29/12: ${fala.slice(0, 50)}`, () => assert.deepEqual(faz(fala), quer));
test('"inimigo" ouvido em inglês não vira Mico', () => assert.deepEqual(junto('o inimigo pegou o xyzw', 'Uni Mico pego Brock'), ['eles:Brock']));
test('"burro" usa quem já está no Draft', () => {
  const p = interpretar('o inimigo pegou o burro'), n = (...a) => desempatar(p, ...a).at(-1).nome;
  assert.equal(n(new Set(['Bull'])), 'Bo'); assert.equal(n(new Set(['Bo'])), 'Bull'); assert.equal(n(new Set()), undefined); assert.equal(n(new Set(), true), 'Bo');
});

test('som só sai com comando e buraco', () => {
  assert.equal(precisaWhisper(interpretar('o inimigo pegou o xyzw')), true);
  assert.equal(precisaWhisper(interpretar('o inimigo pegou o Brock')), false);
  assert.equal(precisaWhisper(interpretar('que legal isso daí')), false);
  assert.equal(precisaWhisper(interpretar('desfaz')), false);
  assert.equal(precisaWhisper(interpretar('eles foram embora')), false);
  assert.equal(precisaWhisper(interpretar('vou no banheiro')), false);
  assert.equal(precisaWhisper(interpretar('eles pegaram o xyzw')), true);
});
test('frase comum com palavra de grupo não manda som', () => {
  for (const f of ['peguei um resfriado', 'eu peguei covid', 'peguei o ônibus', 'pegamos chuva', 'bloqueei minha ex', 'meu amigo chegou', 'meu tio ligou', 'nosso cachorro', 'eles já foram e pegaram o ônibus']) assert.equal(precisaWhisper(interpretar(f)), false, f);
});
test('comando claro: palavra de comando, ou palavra comum com verbo em até duas palavras', () => {
  for (const f of ['inimigo xyzw', 'bloqueados xyzw', 'meu time xyzw', 'eles já pegaram xyzw', 'nosso amigo pegou xyzw', 'eles bloquearam xyzw']) assert.equal(comandoClaro(interpretar(f)), true, f);
  for (const f of ['eles', 'eu peguei xyzw', 'nosso xyzw', 'ban xyzw', 'xyzw pegou eles']) assert.equal(comandoClaro(interpretar(f)), false, f);
});
test('o registro começa no comando', () => {
  assert.equal(textoDoComando(interpretar('minha senha é tal o inimigo pegou o Brock')), 'inimigo pegou o brock');
  assert.equal(textoDoComando(interpretar('que legal isso daí')), '');
});
test('conversa antes do comando não entra no registro, mesmo com palavra de grupo', () => {
  assert.equal(textoDoComando(interpretar('eles brigaram feio e o inimigo pegou o Brock')), 'inimigo pegou o brock');
  assert.equal(textoDoComando(interpretar('meu amigo tá devendo o inimigo pegou o Brock')), 'inimigo pegou o brock');
  assert.equal(textoDoComando(interpretar('eu peguei covid')), '');
});
test('"minha" não é a Mina', () => assert.deepEqual(faz('peguei minha filha na escola').filter((x) => !x.startsWith('?')), []));
// Partida do Kauê em 30/12: o Chrome ouviu "eles" no lugar de "Emz", o Whisper acertou e o nome não entrou.
test('nome ouvido como outra palavra do mesmo grupo não descarta o Whisper', () => {
  const p = interpretar('time inimigo escolheu eles');
  assert.deepEqual(comGrupoDe(p, interpretar('time inimigo escolheu Emz')).filter((x) => x.tipo === 'nome').map((x) => x.nome), ['Emz']);
  // Grupo diferente que o Whisper perdeu continua descartando: não dá para saber de quem é o nome.
  assert.deepEqual(comGrupoDe(interpretar('inimigo xyzw meu time Bo'), interpretar('inimigo Emz e Bo')), []);
});

test('nomes que falharam nas partidas e no teste dos 111 nomes (30/12/2026)', () => {
  const ouvidos = {
    Sandy: ['send'], Emz: ['emzzy', 'emise', 'oms'], Eve: ['ivi', 'Ivy', 'YV'], Gray: ['Green'], Darryl: ['dery', 'Derry'], Belle: ['Betty'], Nori: ['Nuri'],
    'Jae-Yong': ['Jay Jung', 'J.I. Young', 'de Young'], Moe: ['moi'], Buzz: ['bus'], Glowy: ['Glow ui'], Rey: ['Ray'], Finx: ['Fix'], Ziggy: ['Zig'], Mandy: ['mendy'],
  };
  for (const [nome, formas] of Object.entries(ouvidos)) for (const f of formas) assert.deepEqual(faz(`bloqueado ${f}`), [`bloqueios:${nome}`], f);
});
