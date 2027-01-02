// Decide o que cada fala faz com o Draft: marca, desfaz, pergunta ao Whisper ou não faz nada. Não
// conhece o microfone, a rede nem a tela, que chegam como parâmetro. Quem junta tudo é o faixa.mjs.
import { comandos, juntar, comGrupoDe, continuar, desempatar, precisaWhisper } from './interprete.mjs';

// O nome que fica 300 ms parado no texto parcial já entra. Nas gravações de 28/12 isso adianta 0,5 s
// (mediana) e nenhum de 62 nomes mudou depois; com 200 ms, 5 mudaram. Se o texto final discordar, ele sai.
const PARADO_MS = 300;
const PAUSA_MS = 6000;        // "bloqueados Bull e Bo", pausa, "e a Bia": ainda é bloqueio.
const ESPERA_INGLES_MS = 150; // O segundo ouvido termina um pouco depois do primeiro.
const ENTRE_NOMES_MS = 70;    // Um retrato voa de cada vez.
// Abaixo disso o Whisper errou 2 de 3 ("mint" virou Mina, "maze" virou Kaze).
const CERTEZA_DO_WHISPER = 0.8;
const GRUPOS = ['bloqueios', 'eles', 'nos'];

/**
 * tela: frase(partes) desenha e devolve a função que acha o elemento de uma parte; aviso(texto, erro);
 *   ouvi(texto); descansar().
 * perguntar(som): o Whisper. Sempre resolve, com { texto, ms }; texto vazio quando não deu.
 */
export function criarMarcador({ mesa, tela, registro, interpretar, perguntar, esperar }) {
  let ligado = true, cena = 0, desfeitas = 0, ultimo = null, cedo = new Map(), parados = new Map();

  const usados = () => { const p = mesa.partida(); return new Set(GRUPOS.flatMap((g) => p[g])); };
  const vale = (jogo) => ligado && mesa.partida().id === jogo;
  // O registro vê o Draft antes e depois de cada mudança da voz. O resto foi feito na mão.
  function pelaVoz(acao) {
    registro.estado(mesa.partida());
    const r = acao();
    registro.estado(mesa.partida(), { daVoz: true });
    return r;
  }

  function marcarCedo(partes, elementoDe) {
    if (partes.some((x) => x.tipo === 'desfaz') || !partes.some((x) => x.tipo === 'grupo')) return parados.clear();
    const jogo = mesa.partida().id;
    const agora = new Map(comandos(partes, mesa.partida().marcando).filter((c) => c.faz === 'marca').map((c) => [`${c.grupo}:${c.nome}`, c]));
    for (const k of parados.keys()) if (!agora.has(k)) parados.delete(k);
    for (const [k, c] of agora) {
      if (parados.has(k) || cedo.has(k)) continue;
      const eu = {};
      parados.set(k, eu);
      esperar(PARADO_MS).then(() => {
        if (parados.get(k) !== eu || !vale(jogo)) return;
        parados.delete(k);
        if (!usados().has(c.nome) && !pelaVoz(() => mesa.marcar(c.nome, elementoDe(c.parte), c.grupo))) cedo.set(k, c);
      });
    }
  }

  function parcial(texto) {
    const partes = interpretar(texto);
    // A última palavra ainda pode mudar: até o fim ela aparece apagada, não como erro.
    const naTela = partes.at(-1)?.tipo === 'desconhecido' ? [...partes.slice(0, -1), { ...partes.at(-1), tipo: 'solto' }] : partes;
    if (!comandos(naTela, mesa.partida().marcando).length) return;
    cena++;
    marcarCedo(partes, tela.frase(naTela));
  }

  // O que a fala quer dizer, com a ajuda do inglês, da fala anterior e de quem já está no Draft.
  function entender({ texto, comecou, terminou }, partes, jogo) {
    let herdado;
    if (ultimo?.jogo === jogo && comecou - ultimo.t < PAUSA_MS) {
      const continua = continuar(interpretar, texto, partes, ultimo.grupo);
      if (continua !== partes) { herdado = ultimo.grupo; partes = continua; }
    }
    partes = desempatar(partes, usados());
    const grupo = partes.findLast((x) => x.tipo === 'grupo')?.grupo;
    if (grupo) ultimo = { t: terminou, grupo, jogo };
    return { partes, herdado };
  }

  async function final(fala) {
    const { texto, demora } = fala, jogo = mesa.partida().id, adiantados = cedo;
    cedo = new Map(); parados = new Map();
    // O Chrome desistiu da frase. Quem já entrou fica: não há texto final para discordar.
    if (!texto) { cena++; return tela.descansar(); }
    const doPortugues = interpretar(texto), tem = (tipo) => doPortugues.some((x) => x.tipo === tipo);
    if (tem('grupo') && (tem('desconhecido') || !tem('nome'))) await esperar(ESPERA_INGLES_MS);
    if (!vale(jogo)) return;
    const ingles = fala.ingles();
    const { partes, herdado } = entender(fala, juntar(doPortugues, interpretar(ingles)), jogo);
    const fazer = comandos(partes, mesa.partida().marcando), buraco = precisaWhisper(partes);
    const confirmados = new Set(fazer.filter((c) => c.faz === 'marca').map((c) => `${c.grupo}:${c.nome}`));
    for (const [k, c] of adiantados) {
      if (confirmados.has(k) || !mesa.partida()[c.grupo].includes(c.nome)) continue;
      pelaVoz(() => mesa.desmarcar(c.grupo, c.nome));
      // Quem tirou foi a voz, não a pessoa: o Whisper ainda pode trazer de volta (Edgar, 30/12/2026).
      adiantados.delete(k);
    }

    const minha = ++cena, naFrente = () => minha === cena && ligado;
    // A fala perdeu a vez: outra partida começou ou a pessoa corrigiu no meio. A voz desligada já limpou a faixa.
    const largar = () => { if (naFrente()) tela.descansar(); };
    const descansar = async (ms) => { await esperar(ms); if (naFrente()) tela.descansar(); };
    if (!fazer.length && !buraco) {
      // Fala que não virou nada também aparece: sumir calada deixava a pessoa sem saber se foi ouvida.
      tela.ouvi(texto);
      registro.fala({ texto, ingles, fez: [], ms: demora });
      return descansar(2500);
    }

    const pedido = buraco ? perguntar(fala.som) : null, fez = [];
    if (partes.some((x) => x.tipo === 'desfaz')) desfeitas++;
    let elementoDe = tela.frase(partes), aviso = '', faltou = '';
    async function marcar(c) {
      const k = `${c.grupo}:${c.nome}`;
      if (fez.includes(k)) return;
      if (adiantados.has(k)) {
        // Entrou cedo e não está mais lá: a pessoa tirou na mão, e o texto final não pode trazer de volta.
        if (mesa.partida()[c.grupo].includes(c.nome)) fez.push(k);
        return;
      }
      const recusa = pelaVoz(() => mesa.marcar(c.nome, elementoDe(c.parte), c.grupo));
      if (recusa) aviso = recusa; else fez.push(k);
      await esperar(ENTRE_NOMES_MS);
    }
    for (const c of fazer) {
      if (!vale(jogo)) return largar();
      if (c.faz === 'grupo') mesa.trocarGrupo(c.grupo);
      if (c.faz === 'marca') await marcar(c);
      if (c.faz === 'naoAchei') faltou = `Não achei “${c.texto}”.`;
      if (c.faz === 'desfaz') {
        const saiu = pelaVoz(() => mesa.desfazer());
        aviso = saiu ? `${mesa.nomePt(saiu.nome)} saiu.` : 'Nada para desfazer.';
        if (saiu) fez.push(`desfaz:${saiu.nome}`);
      }
    }

    let whisper = null;
    if (pedido) {
      const antes = usados(), desfeitasAntes = desfeitas;
      if (naFrente()) tela.aviso('Procurando o nome…');
      whisper = await pedido;
      if (!vale(jogo)) return largar();
      // Quem disse "desfaz" ou tirou um nome na mão durante a espera está corrigindo: a resposta atrasada não vale.
      if (desfeitas !== desfeitasAntes || [...antes].some((n) => !usados().has(n))) {
        registro.fala({ texto, ingles, whisper: whisper.texto, fez, procurou: true, ms: whisper.ms });
        return largar();
      }
      const doWhisper = whisper.texto ? comGrupoDe(partes, interpretar(whisper.texto)) : [];
      const trouxe = doWhisper.some((x) => x.tipo === 'nome' && !usados().has(x.nome));
      const lidas = trouxe ? doWhisper : desempatar(partes, usados(), true);
      const novos = comandos(lidas, mesa.partida().marcando).filter((c) => c.faz === 'marca' && c.parte.certeza >= CERTEZA_DO_WHISPER && !usados().has(c.nome));
      const jaTinha = fez.length;
      if (naFrente()) elementoDe = tela.frase(novos.length ? lidas : partes);
      for (const c of novos) { if (!vale(jogo)) return largar(); await marcar(c); }
      if (fez.length > jaTinha) faltou = ''; else faltou ||= 'Não achei o nome.';
    }
    registro.fala({ texto, ingles, whisper: whisper?.texto, grupo: herdado, fez, procurou: buraco, ms: whisper ? whisper.ms : demora });
    if (naFrente() && (faltou || aviso)) tela.aviso(faltou || aviso, !!faltou);
    return descansar(faltou || aviso ? 3200 : 1700);
  }

  return { parcial, final, parar() { ligado = false; cena++; } };
}
