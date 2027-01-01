// Um navegador de mentira, só com o que o modelo.html usa, para o pagina-inteira.test.mjs
// rodar a página fora do Chrome. Lê o HTML de verdade e acha os elementos pelos seletores.
// Não desenha nada: tamanho, cor e posição só se conferem no navegador. Falta alguma coisa
// que a página passou a usar? Ela quebra com "is not a function": acrescente aqui.

const SEM_FIM = new Set(['area', 'br', 'hr', 'img', 'input', 'link', 'meta', 'circle', 'path', 'rect']);
const ENTIDADES = { amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' };
const semEntidade = (t) => t.replace(/&(#39|\w+);/g, (tudo, e) => ENTIDADES[e] ?? tudo);
const comEntidade = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const emData = (nome) => `data-${nome.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

class Elemento {
  constructor(doc, tag) {
    Object.assign(this, { doc, tag, atributos: new Map(), nos: [], parentElement: null, ouvintes: {}, scrollTop: 0 });
    this.style = { setProperty() {}, removeProperty() {} };
    this.dataset = new Proxy({}, {
      get: (_, k) => (typeof k === 'string' ? this.getAttribute(emData(k)) ?? undefined : undefined),
      set: (_, k, v) => { this.setAttribute(emData(k), v); return true; },
      has: (_, k) => this.hasAttribute(emData(k)),
      deleteProperty: (_, k) => { this.removeAttribute(emData(k)); return true; },
    });
    const classes = () => new Set((this.getAttribute('class') ?? '').split(/\s+/).filter(Boolean));
    const troca = (f) => { const s = classes(); f(s); this.setAttribute('class', [...s].join(' ')); };
    this.classList = {
      add: (...n) => troca((s) => n.forEach((x) => s.add(x))),
      remove: (...n) => troca((s) => n.forEach((x) => s.delete(x))),
      contains: (n) => classes().has(n),
      toggle: (n, liga = !classes().has(n)) => { troca((s) => (liga ? s.add(n) : s.delete(n))); return liga; },
    };
    // Teste que compara um elemento e falha escreve na mensagem tudo o que ele mostra. Com as
    // ligações à vista, o Node escrevia a árvore inteira, ida e volta, até passar de 6 GB de
    // memória (01/01/2027). Escondidas, sai só a etiqueta.
    for (const k of Object.keys(this)) if (k !== 'tag') Object.defineProperty(this, k, { enumerable: false });
  }
  getAttribute(n) { return this.atributos.get(n) ?? null; }
  setAttribute(n, v) { this.atributos.set(n, String(v)); }
  removeAttribute(n) { this.atributos.delete(n); }
  hasAttribute(n) { return this.atributos.has(n); }
  toggleAttribute(n, liga = !this.hasAttribute(n)) { liga ? this.setAttribute(n, '') : this.removeAttribute(n); return liga; }
  get children() { return this.nos.filter((n) => n instanceof Elemento); }
  get firstElementChild() { return this.children[0] ?? null; }
  *dentro() { for (const f of this.children) { yield f; yield* f.dentro(); } }
  get textContent() { return this.nos.map((n) => (typeof n === 'string' ? n : n.textContent)).join(''); }
  set textContent(t) { this.esvazia(); this.nos = [String(t ?? '')]; }
  get innerHTML() { return this.nos.map((n) => (typeof n === 'string' ? comEntidade(n) : n.outerHTML)).join(''); }
  set innerHTML(html) { this.esvazia(); ler(String(html), this); }
  get outerHTML() {
    const atributos = [...this.atributos].map(([n, v]) => ` ${n}="${comEntidade(v)}"`).join('');
    return `<${this.tag}${atributos}>${SEM_FIM.has(this.tag) ? '' : `${this.innerHTML}</${this.tag}>`}`;
  }
  esvazia() { for (const f of this.children) f.parentElement = null; this.nos = []; }
  remove() { if (this.parentElement) this.parentElement.nos = this.parentElement.nos.filter((n) => n !== this); this.parentElement = null; }
  recebe(itens, onde) {
    for (const i of itens) if (i instanceof Elemento) { i.remove(); i.parentElement = this; }
    this.nos.splice(onde(), 0, ...itens);
  }
  append(...itens) { this.recebe(itens, () => this.nos.length); for (const i of itens) if (i.tag === 'script') this.doc.pedidos.push(i); }
  after(...itens) { this.parentElement.recebe(itens, () => this.parentElement.nos.indexOf(this) + 1); }
  contains(outro) { for (let e = outro; e; e = e.parentElement) if (e === this) return true; return false; }
  matches(seletor) { return combina(this, seletor); }
  closest(seletor) { for (let e = this; e; e = e.parentElement) if (combina(e, seletor)) return e; return null; }
  querySelectorAll(seletor) { return [...this.dentro()].filter((e) => combina(e, seletor)); }
  querySelector(seletor) { for (const e of this.dentro()) if (combina(e, seletor)) return e; return null; }
  addEventListener(nome, f) { (this.ouvintes[nome] ??= []).push(f); }
  avisa(nome, extra = {}) {
    const e = { type: nome, target: this, preventDefault() {}, stopPropagation() { this.parou = true; }, ...extra };
    for (let alvo = this; alvo && !e.parou; alvo = alvo.parentElement) for (const f of alvo.ouvintes[nome] ?? []) f.call(alvo, e);
    if (!e.parou) for (const f of this.doc.ouvintes[nome] ?? []) f(e);
  }
  click() { this.avisa('click'); }
  focus() { this.doc.activeElement = this; }
  blur() { this.doc.activeElement = this.doc.body; }
  showModal() { this.open = true; }
  close() { if (this.open) { this.open = false; this.avisa('close'); } }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
  scrollIntoView() {}
  scrollTo() {}
  select() {}
  animate() { return { finished: Promise.resolve(), cancel() {}, addEventListener() {} }; }
}
// Propriedades que espelham um atributo do HTML.
for (const p of ['hidden', 'open', 'disabled', 'checked']) {
  Object.defineProperty(Elemento.prototype, p, { get() { return this.hasAttribute(p); }, set(v) { this.toggleAttribute(p, !!v); } });
}
for (const [p, a] of [['id', 'id'], ['className', 'class'], ['src', 'src'], ['type', 'type'], ['value', 'value'], ['title', 'title'], ['href', 'href']]) {
  Object.defineProperty(Elemento.prototype, p, { get() { return this.getAttribute(a) ?? ''; }, set(v) { this.setAttribute(a, v); } });
}

// Põe em raiz os elementos do html. Etiqueta que fecha fora de ordem é erro: o navegador
// conserta sozinho, e a página sairia torta sem aviso.
function ler(html, raiz) {
  let pai = raiz;
  const marca = /<!--[\s\S]*?-->|<!doctype[^>]*>|<\/([\w-]+)\s*>|<([\w-]+)((?:"[^"]*"|[^>"])*?)(\/?)>|[^<]+|</gi;
  for (let m; (m = marca.exec(html));) {
    const [tudo, fecha, abre, atributos, sozinho] = m;
    if (fecha) {
      if (pai === raiz || pai.tag !== fecha.toLowerCase()) throw new Error(`HTML torto: </${fecha}> fecha <${pai.tag}>, perto de ${html.slice(Math.max(0, m.index - 80), m.index + 20)}`);
      pai = pai.parentElement;
    } else if (abre) {
      const e = new Elemento(raiz.doc, abre.toLowerCase());
      for (const [, n, v = ''] of atributos.matchAll(/([^\s=/]+)(?:\s*=\s*"([^"]*)")?/g)) e.setAttribute(n, semEntidade(v));
      e.parentElement = pai;
      pai.nos.push(e);
      if (sozinho || SEM_FIM.has(e.tag)) continue;
      if (e.tag === 'script' || e.tag === 'style') {
        const fim = html.indexOf(`</${e.tag}>`, marca.lastIndex);
        // Sem este erro, a leitura voltaria ao começo do arquivo e não acabaria mais.
        if (fim < 0) throw new Error(`HTML torto: <${e.tag}> não fecha`);
        e.nos = [html.slice(marca.lastIndex, fim)];
        marca.lastIndex = fim + e.tag.length + 3;
      } else pai = e;
    } else if (!tudo.startsWith('<!')) pai.nos.push(semEntidade(tudo));
  }
  if (pai !== raiz) throw new Error(`HTML torto: <${pai.tag}> não fecha`);
}

// Seletores: etiqueta, #id, .classe, [atributo], [atributo="valor"], :not(), :disabled,
// descendente e filho direto, com vírgula. Qualquer outro é erro, para não achar errado calado.
const PEDACO = /^(?:([\w-]+)|#([\w-]+)|\.([\w-]+)|\[([\w-]+)(?:="((?:\\.|[^"\\])*)")?\]|:not\(([^)]*)\)|:(disabled))/;
function combinaSimples(e, simples) {
  for (let resto = simples; resto;) {
    const m = resto.match(PEDACO);
    if (!m) throw new Error(`seletor que o navegador de mentira não conhece: ${simples}`);
    const [tudo, tag, id, classe, atributo, valor, nao, desligado] = m;
    const serve = tag ? e.tag === tag : id ? e.id === id : classe ? e.classList.contains(classe)
      : atributo ? e.hasAttribute(atributo) && (valor === undefined || e.getAttribute(atributo) === valor.replace(/\\(.)/g, '$1'))
      : desligado ? e.disabled : !combina(e, nao);
    if (!serve) return false;
    resto = resto.slice(tudo.length);
  }
  return true;
}
const separa = (texto, onde) => texto.split(new RegExp(`${onde}(?=(?:[^"]*"[^"]*")*[^"]*$)`)).map((s) => s.trim()).filter(Boolean);
function combina(e, seletor) {
  return separa(seletor, ',').some((um) => {
    const partes = separa(um.replace(/\s*>\s*/g, ' > '), '\\s+');
    const sobe = (el, i) => {
      if (!combinaSimples(el, partes[i])) return false;
      if (i === 0) return true;
      if (partes[i - 1] === '>') return !!el.parentElement && sobe(el.parentElement, i - 2);
      for (let p = el.parentElement; p; p = p.parentElement) if (sobe(p, i - 1)) return true;
      return false;
    };
    return sobe(e, partes.length - 1);
  });
}

const deposito = (inicial = {}) => {
  const d = Object.create({
    getItem(k) { return Object.hasOwn(d, k) ? d[k] : null; },
    setItem(k, v) { d[k] = String(v); },
    removeItem(k) { delete d[k]; },
  });
  return Object.assign(d, inicial);
};

// O objeto global onde o script da página roda. guardado e hash são o que a pessoa já tinha
// no navegador e no endereço. Os relógios não disparam sozinhos.
export function criarNavegador(html, { guardado = {}, hash = '', largura = 1280, fetch }) {
  const document = new Elemento(null, '#document');
  Object.assign(document, { doc: document, pedidos: [], hidden: false });
  ler(html, document);
  document.documentElement = document.querySelector('html');
  document.head = document.querySelector('head');
  document.body = document.activeElement = document.querySelector('body');
  document.getElementById = (id) => { for (const e of document.dentro()) if (e.id === id) return e; return null; };
  document.createElement = (tag) => new Elemento(document, tag);
  const ouvintes = {};
  const janela = {
    document, fetch, console, URL, URLSearchParams, AbortController, AbortSignal,
    localStorage: deposito(guardado), sessionStorage: deposito(),
    location: { hash, search: '', href: `https://exemplo.test/${hash}`, reload() {} },
    navigator: { userAgent: '', language: 'pt-BR' },
    history: { state: null, pushState(s) { this.state = s; }, replaceState(s) { this.state = s; },
      // Uma entrada só: é o que o sair do Draft usa.
      back() { this.state = null; setImmediate(() => { for (const f of ouvintes.popstate ?? []) f({ type: 'popstate' }); }); } },
    matchMedia: (q) => ({ matches: /min-width/.test(q) && largura >= parseInt(q.match(/\d+/)[0], 10), addEventListener() {} }),
    getComputedStyle: () => ({ getPropertyValue: () => '0', gridTemplateColumns: '' }),
    IntersectionObserver: class { observe() {} disconnect() {} },
    CSS: { escape: (t) => t.replace(/["\\]/g, '\\$&') },
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
    requestAnimationFrame: () => 0, scrollTo() {}, scrollX: 0, scrollY: 0, innerWidth: largura, innerHeight: 800,
    addEventListener: (nome, f) => { (ouvintes[nome] ??= []).push(f); }, removeEventListener() {},
  };
  return Object.assign(janela, { window: janela });
}
