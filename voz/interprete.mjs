// Transforma o texto ouvido em marcações do Draft. Só regras: sem DOM, sem rede.
// Devolve as partes na ordem da fala: { tipo, texto, ... } com tipo grupo, nome, desfaz,
// desconhecido (tinha cara de nome, mas não achei) ou solto (palavra que não é comando).

export const limparTexto = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/&/g, ' e ').replace(/[^a-z0-9]+/g, ' ').trim();

// Frases que escolhem o grupo, já limpas. "nos" sozinho fica fora: "nos bloqueados" é
// preposição, não o nosso time.
const FRASES = {
  bloqueios: ['bloqueados', 'bloqueado', 'bloqueadas', 'bloqueada', 'bloqueios', 'bloqueio', 'bloqueou', 'bloquearam', 'bloqueamos', 'bloqueia', 'bloqueie', 'bloquear', 'bloqueando', 'bloqueei', 'blocados', 'banidos', 'banido', 'baniram', 'banir', 'banindo', 'banimos', 'banheiro', 'baniu', 'bane', 'bani', 'ban', 'bans', 'banned', 'banning', 'blocked', 'blocks', 'block'],
  eles: ['inimigo', 'enimigo', 'enimigos', 'inimigos', 'time inimigo', 'adversario', 'adversarios', 'outro time', 'time deles', 'eles', 'enemy', 'enemies', 'enemy team', 'they', 'opponent', 'opponents'],
  nos: ['meu time', 'meu tim', 'meu tio', 'mexe me', 'nosso time', 'nosso', 'nos te', 'meus times', 'meu colega', 'meu amigo', 'aliado', 'aliados', 'peguei', 'eu peguei', 'pegamos', 'nos pegamos', 'my team', 'our team', 'ally', 'allies', 'i picked', 'we picked'],
};
const GRUPO_DA_FRASE = new Map(Object.entries(FRASES).flatMap(([g, fs]) => fs.map((f) => [f, g])));
const DESFAZ = new Set(['desfaz', 'desfazer', 'desfaca', 'desfez', 'desfais', 'undo']);
// Palavra comum nunca vira nome parecido.
const COMUNS = new Set(('a o e os as um uma de do da dos das no na nos em com que foi sao esta ta ai la aqui agora tambem mais ja pra para por eu ele ela '
  + 'meu minha cara foram pegar pegava bloquear ainda como pegou pegaram pega escolheu escolheram escolhe time and the with they i we has have picked pick picks took also is are was were on in of team '
  + 'ne mano velho ligado beleza seu seus nossa deus entao tipo ah opa nao pouco errou erro errado errei').split(' '));

// O que o ouvido escreve quando ouve estes nomes. Cresce com os erros vistos no teste.
export const APELIDOS = {
  '8-Bit': ['8 bit', 'oito bit', 'oito bits', '8 bits', 'eight bit', 'eightbit'],
  'R-T': ['rt', 'r t', 'erre te', 'erreti', 'are tee'],
  'Mr. P': ['mister p', 'mister pi', 'mr p', 'mister pe', 'senhor p'],
  'El Primo': ['primo', 'el primo'],
  'Larry & Lawrie': ['larry e lawrie', 'larry and lawrie', 'larry lawrie', 'larry e lory', 'larry', 'lawrie'],
  'Jae-Yong': ['jae yong', 'jaeyong', 'jeyong'],
  Bo: ['bow'],
  Surge: ['watson'],
  'Thunder Frogs': ['thunder frog', 'thunder'],
  'Starr Nova': ['star nova', 'estar nova'],
};

// Como o ouvido escreve certos nomes na voz do Kauê (gravações de 28/12 e a primeira partida). Muitos são palavras
// comuns ("tu", "pai", "isto"), por isso só valem depois de uma palavra de grupo.
export const OUVIDOS = {
  Byron: ['bairro', 'baiao'], Bea: ['bia'], Berry: ['barry', 'barril'], Squeak: ['speak'], Stu: ['tu', 'e tu', 'isto', 'estudo'], Gale: ['gay'], Crow: ['curvo'], Pam: ['pan'],
  Lou: ['low', 'lowe'], Shade: ['cheio', 'cheio de'], Emz: ['exames', 'mc', 'mz', 'amis', 'emsi', 'emzy', 'emes', 'emzzy', 'emise', 'oms'], Eve: ['eevee', 'iv', 'ivi', 'ivy', 'yv'], Lumi: ['lame'], Kenji: ['cange'],
  Kaze: ['case', 'casey'], Mortis: ['morte', 'mortes'], Leon: ['liam', 'ali um'], Pearl: ['piu', 'pio', 'pure', 'peel'], Sprout: ['fraude', 'e fraude', 'scrot'],
  'Mr. P': ['mister pie', 'mr pi', 'mr bean', 'mister bean', 'mr pee', 'mister pee'], Gus: ['gulls', 'das'], Belle: ['belly', 'betty'], Finx: ['finn', 'finks', 'fix'], Meg: ['mag', 'mac', 'maggie', 'meggy'], Piper: ['pai', 'pais'], Edgar: ['edigas', 'etica'], Tick: ['tique', 'tic'],
  // "burro" fica de fora de propósito: o Chrome escreveu isso para Bo (28/12) e para Bull (29/12).
  // Sem dono, a palavra vira buraco e quem decide é o Whisper.
  Bo: ['bolo', 'bor', 'boi', 'boa'],
  Brock: ['bloco', 'bloque', 'bloquinho', 'broco', 'brocky'],
  Grom: ['grao', 'grung', 'grum', 'groom', 'gron'],
  Colt: ['coach'],
  Griff: ['griffin', 'griffy'],
  Otis: ['antes'],
  Poco: ['pouco'],
  Amber: ['ember', 'embi'],
  Surge: ['edson'],
  Bull: ['bu', 'buu', 'boo', 'bul', 'buul', 'bule', 'umbu'],
  Mandy: ['mente', 'mint', 'mange', 'mendes', 'mendy'],
  Trunk: ['tanque', 'tronco'],
  Carl: ['call', 'caule'],
  Lily: ['li'],
  Doug: ['dog', 'douke'],
  Sirius: ['cilios', 'sitios'],
  Gray: ['gree', 'green'],
  Maisie: ['maze', 'mes'],
  Pierce: ['pulse', 'piercing', 'purse'],
  Glowy: ['glow', 'glow ui'],
  Meeple: ['mipou', 'mipo', 'me pou'],
  Clancy: ['clean se', 'chiclence', 'clc'],
  Damian: ['darwinner', 'darmian'],
  Darryl: ['derror', 'dario', 'darwin', 'derel', 'dery', 'derry'],
  Ollie: ['oleo', 'olhe', 'olhos', 'zoli'],
  Alli: ['ali'],
  Najia: ['nagila', 'najla'],
  'Jae-Yong': ['diagyong', 'jay young', 'jay jung', 'j i young', 'de young'],
  Hank: ['ranking'],
  Shelly: ['challey'],
  Melodie: ['melody'],
  '8-Bit': ['oito bizarro'],
  // Do teste dos 111 nomes, 30/12/2026.
  Sandy: ['send'], Nori: ['nuri'], Moe: ['moi'], Buzz: ['bus'], Rey: ['ray'], Ziggy: ['zig'],
};

// Escreve pelo som, com o ouvido de um brasileiro: "xeide" e "Shade" ficam perto.
export function peloSom(s) {
  return s.replace(/ /g, '')
    .replace(/ph/g, 'f').replace(/sh|ch/g, 'x').replace(/th/g, 't').replace(/ck/g, 'k')
    .replace(/qu(?=[ei])/g, 'k').replace(/c(?=[eiy])/g, 's').replace(/[cq]/g, 'k')
    .replace(/ee|ea/g, 'i').replace(/oo/g, 'u').replace(/y/g, 'i').replace(/w/g, 'u').replace(/z/g, 's')
    .replace(/a(?=[^aeiou]e$)/g, 'ei').replace(/^h/, '').replace(/^(?:i|e)(?=s[^aeiou])/, '')
    .replace(/(.)\1+/g, '$1').replace(/(?<=[^aeiou])[ei]$/, '');
}

function distancia(a, b) {
  let linha = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const nova = [i];
    for (let j = 1; j <= b.length; j++) nova[j] = Math.min(linha[j] + 1, nova[j - 1] + 1, linha[j - 1] + (a[i - 1] !== b[j - 1]));
    linha = nova;
  }
  return linha[b.length];
}
const parecido = (a, b) => (a && b ? 1 - distancia(a, b) / Math.max(a.length, b.length) : 0);

const CORTE = 0.72;   // Abaixo disso não é o nome.
const FOLGA = 0.1;    // O segundo colocado tem de ficar pelo menos isto atrás.
const CURTO = 3;      // Nome de até 3 letras só entra exato ou por apelido.

// nomes: [{ nome, formas: ['Surge', 'Wattson'] }]
export function criarInterprete(nomes) {
  const exatos = new Map();
  const lista = [];
  const noContexto = new Map(Object.entries(OUVIDOS).flatMap(([nome, fs]) => fs.map((f) => [f, nome])));
  for (const { nome, formas } of nomes) {
    for (const f of new Set([...formas, ...(APELIDOS[nome] ?? [])].map(limparTexto))) {
      if (!exatos.has(f)) exatos.set(f, nome);
      const junto = f.replace(/ /g, '');
      if (!exatos.has(junto)) exatos.set(junto, nome);
      if (junto.length > CURTO) lista.push({ nome, junto, som: peloSom(f) });
    }
  }

  function aproximado(trecho) {
    const junto = trecho.replace(/ /g, '');
    if (junto.length <= CURTO) return null;
    const som = peloSom(trecho);
    const notas = new Map();
    for (const l of lista) {
      const n = Math.max(parecido(junto, l.junto), parecido(som, l.som) * 0.98);
      if (n > (notas.get(l.nome) ?? 0)) notas.set(l.nome, n);
    }
    const [primeiro, segundo] = [...notas].sort((a, b) => b[1] - a[1]);
    if (!primeiro || primeiro[1] < CORTE || primeiro[1] - (segundo?.[1] ?? 0) < FOLGA) return null;
    return { nome: primeiro[0], certeza: primeiro[1] };
  }

  return function interpretar(texto) {
    // "baniram Bull" chega grudado: "banirambu".
    const p = limparTexto(texto).replace(/\bbaniram(?=bu)/g, 'baniram ').split(' ').filter(Boolean);
    const partes = [];
    let i = 0;
    const tentar = (achar) => {
      for (let n = Math.min(3, p.length - i); n >= 1; n--) {
        const trecho = p.slice(i, i + n);
        const parte = achar(trecho.join(' '), trecho);
        if (parte) { partes.push({ ...parte, texto: trecho.join(' ') }); i += n; return true; }
      }
      return false;
    };
    while (i < p.length) {
      // "Block" é bloqueio em inglês, mas também é como o Chrome escreve Brock (29/12). Depois de uma
      // palavra de grupo é o Brock, menos em "enemy picked Piper, block Shade".
      if (p[i] === 'block' && partes.some((x) => x.tipo === 'grupo') && (partes.at(-1).tipo !== 'nome' || i === p.length - 1)) {
        partes.push({ tipo: 'nome', nome: 'Brock', certeza: 0.9, texto: p[i++] }); continue;
      }
      if (tentar((t) => GRUPO_DA_FRASE.has(t) && { tipo: 'grupo', grupo: GRUPO_DA_FRASE.get(t) })) continue;
      if (tentar((t) => DESFAZ.has(t) && { tipo: 'desfaz' })) continue;
      const depoisDoGrupo = partes.some((x) => x.tipo === 'grupo');
      if (depoisDoGrupo && tentar((t) => noContexto.has(t) && { tipo: 'nome', nome: noContexto.get(t), certeza: 0.9 })) continue;
      if (tentar((t) => exatos.has(t) && { tipo: 'nome', nome: exatos.get(t), certeza: 1 })) continue;
      if (COMUNS.has(p[i])) { partes.push({ tipo: 'solto', texto: p[i++] }); continue; }
      if (tentar((t, ps) => !ps.some((x) => COMUNS.has(x) || GRUPO_DA_FRASE.has(x) || (ps.length > 1 && exatos.has(x)))
        && (() => { const a = aproximado(t); return a && { tipo: 'nome', ...a }; })())) continue;
      partes.push({ tipo: 'desconhecido', texto: p[i++] });
    }
    return semConversa(partes);
  };
}

// Decide o que a fala faz. Conversa por perto não faz nada: sem palavra de grupo, a fala só
// vale quando é feita só de nomes ("Piper e Bo"), e aí eles vão para o grupo da vez.
// Conversa antes do comando não conta: em "não pegou, mas beleza, o inimigo pegou o Spike e o Rico"
// vale só o fim. Sem isso a frase inteira era jogada fora (gravação do Kauê, 29/12).
function semConversa(partes) {
  if (partes.some((x) => x.tipo === 'desfaz')) return partes;
  const grupo = partes.findIndex((x) => x.tipo === 'grupo'), estranha = (x) => x.tipo === 'desconhecido';
  if (grupo < 0) return partes;
  if (ehConversa(partes)) {
    const limpo = partes.findIndex((x, i) => i > partes.findLastIndex(estranha) && x.tipo === 'grupo');
    if (limpo >= 0) return partes.slice(limpo);
  }
  return partes.slice(0, grupo).some(estranha) ? partes.slice(grupo) : partes;
}

// Muita palavra estranha é conversa, mesmo com "inimigo" e um nome no meio.
export const ehConversa = (partes) => partes.filter((x) => x.tipo === 'desconhecido').length > 3;
export function comandos(partes, grupoDaVez) {
  if (ehConversa(partes)) return [];
  if (partes.some((x) => x.tipo === 'desfaz')) {
    return partes.every((x) => x.tipo === 'desfaz' || x.tipo === 'solto') ? [{ faz: 'desfaz' }] : [];
  }
  const temGrupo = partes.some((x) => x.tipo === 'grupo');
  const temNome = partes.some((x) => x.tipo === 'nome');
  const estranhas = partes.filter((x) => x.tipo === 'desconhecido');
  if (!temGrupo && (!temNome || estranhas.length || partes.filter((x) => x.tipo === 'solto').length > 1)) return [];
  // "Eles foram embora daqui" usa palavra de grupo, mas é conversa.
  if (!temNome && estranhas.length > 2) return [];
  let grupo = grupoDaVez, viuGrupo = false;
  const saida = [];
  for (const x of partes) {
    if (x.tipo === 'grupo') { grupo = x.grupo; viuGrupo = true; saida.push({ faz: 'grupo', grupo, parte: x }); }
    if (x.tipo === 'nome') saida.push({ faz: 'marca', nome: x.nome, grupo, parte: x });
    if (x.tipo === 'desconhecido' && viuGrupo) saida.push({ faz: 'naoAchei', texto: x.texto, grupo, parte: x });
  }
  return saida;
}

// "burro" pode ser Bo ou Bull. Se um dos dois já está no Draft, é o outro. Sem essa pista o Whisper
// decide, e se ele também não souber (`ultimo`) vale Bo: foi Bo em 2 das 3 vezes até 29/12.
export function desempatar(partes, usados, ultimo = false) {
  const nome = usados.has('Bull') && !usados.has('Bo') ? 'Bo' : usados.has('Bo') && !usados.has('Bull') ? 'Bull' : ultimo ? 'Bo' : null;
  return nome ? partes.map((x) => (x.tipo === 'desconhecido' && x.texto === 'burro' ? { tipo: 'nome', nome, certeza: 0.8, texto: x.texto } : x)) : partes;
}

// O segundo ouvido, em inglês, só preenche buraco: os nomes que ele ouviu com certeza entram no
// lugar do que o português não reconheceu, na ordem. Nunca troca um nome que o português achou.
export function juntar(partes, partesEn) {
  const tem = new Set(partes.filter((x) => x.tipo === 'nome').map((x) => x.nome));
  // Em inglês, "inimigo" soa como Mico (visto 4 vezes): com "inimigo" na frase ele não vale.
  const inimigo = partes.some((x) => x.tipo === 'grupo' && x.texto.includes('nimigo'));
  const novos = partesEn.filter((x) => x.tipo === 'nome' && x.certeza === 1 && !tem.has(x.nome) && !(inimigo && x.nome === 'Mico'));
  if (!novos.length) return partes;
  const buracos = partes.filter((x) => x.tipo === 'desconhecido').length;
  if (buracos) {
    if (novos.length > buracos) return partes;
    return partes.map((x) => (x.tipo === 'desconhecido' && novos.length ? { ...novos.shift(), texto: x.texto } : x));
  }
  // "inimigo pegou" e mais nada: o português perdeu o nome inteiro.
  const ultimoGrupo = partes.findLastIndex((x) => x.tipo === 'grupo');
  if (ultimoGrupo < 0 || partes.slice(ultimoGrupo).some((x) => x.tipo === 'nome') || novos.length > 1) return partes;
  return [...partes, ...novos];
}

// O Whisper às vezes perde a palavra de grupo do começo: aí vale a que o Chrome ouviu, senão o
// brawler cairia no time errado. Se ainda assim falta grupo, não dá para saber de quem é cada nome.
export function comGrupoDe(partes, partesW) {
  // Palavra repetida do mesmo grupo conta uma vez: "time inimigo escolheu eles" era "escolheu Emz".
  const grupos = (ps) => ps.filter((x) => x.tipo === 'grupo').filter((x, i, todos) => x.grupo !== todos[i - 1]?.grupo);
  const primeiro = grupos(partes)[0], inicio = partesW.findIndex((x) => x.tipo === 'nome' || x.tipo === 'grupo');
  if (!primeiro || inicio < 0) return [];
  const saida = partesW[inicio].tipo === 'grupo' ? partesW : [primeiro, ...partesW];
  return grupos(saida).length < grupos(partes).length ? [] : saida;
}

// Fala sem palavra de grupo logo depois de uma que tinha: só nomes e palavras de ligação continuam
// aquele grupo. Com qualquer palavra estranha no meio, é conversa. A fala é lida de novo com o grupo
// na frente, senão "e a Bia" não vira Bea. Apelido que é palavra comum ("isto" é Stu) só vale
// quando a fala começa com "e", como quem continua a lista.
const PALAVRA = { bloqueios: 'bloqueados', eles: 'inimigo', nos: 'meu time' };
export function continuar(interpretar, texto, partes, grupo) {
  if (!grupo || partes.some((x) => x.tipo === 'grupo' || x.tipo === 'desfaz')) return partes;
  const novas = interpretar(`${PALAVRA[grupo]} ${texto}`), resto = novas.slice(1), nomes = resto.filter((x) => x.tipo === 'nome');
  const continua = nomes.length && resto.every((x) => x.tipo === 'nome' || x.tipo === 'solto') && resto.length - nomes.length <= 3
    && (limparTexto(texto).startsWith('e ') || nomes.every((x) => x.certeza === 1));
  return continua ? novas : partes;
}

// O som só sai do computador com um comando claro. "Inimigo" quase só aparece em comando. Estas aqui
// aparecem em conversa ("eles foram embora", "peguei um resfriado") e só contam com um verbo ou um nome
// certo logo depois. Sem isso, "peguei" com um nome que o Chrome não entendeu fica sem ajuda do Whisper:
// perder esse nome custa menos do que mandar conversa para fora (revisão de 29/12/2026).
const COMUM_NA_CONVERSA = new Set(['eles', 'they', 'nosso', 'nos te', 'mexe me', 'meu tio', 'meu amigo', 'meu colega',
  'peguei', 'eu peguei', 'pegamos', 'nos pegamos', 'i picked', 'we picked', 'bloqueei',
  'banheiro', 'ban', 'bans', 'bane', 'bani']);
const VERBOS = new Set(['pegou', 'pegaram', 'pega', 'pegar', 'escolheu', 'escolheram', 'escolhe', 'bloqueou', 'bloquearam', 'baniu', 'baniram']);
const inicioDoComando = (partes) => partes.findIndex((x, i) => {
  if (x.tipo !== 'grupo') return false;
  if (!COMUM_NA_CONVERSA.has(x.texto)) return true;
  const logo = partes.slice(i + 1);
  return logo.flatMap((y) => y.texto.split(' ')).slice(0, 2).some((p) => VERBOS.has(p))
    || logo.slice(0, 2).some((y) => y.tipo === 'nome' && y.certeza === 1);
});
export const comandoClaro = (partes) => inicioDoComando(partes) >= 0;

// Vai para o Whisper a fala com comando claro em que sobrou um buraco no lugar do nome.
export function precisaWhisper(partes) {
  if (ehConversa(partes) || !comandoClaro(partes) || partes.some((x) => x.tipo === 'desfaz')) return false;
  const estranhas = partes.filter((x) => x.tipo === 'desconhecido').length;
  return partes.some((x) => x.tipo === 'nome') ? estranhas > 0 : estranhas <= 2;
}

// O que o registro pode guardar: a fala a partir do comando, sem a conversa que veio antes.
export function textoDoComando(partes) {
  const grupo = inicioDoComando(partes);
  return grupo < 0 ? '' : partes.slice(grupo).map((x) => x.texto).join(' ');
}
