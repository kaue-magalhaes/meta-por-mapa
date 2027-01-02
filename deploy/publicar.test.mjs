// O publicar.sh numa pasta temporária, com `node`, `git`, `getent`, `sleep` e
// `notify-send` falsos na frente do PATH: nenhum teste fala com o GitHub nem com o BTN, mostra
// aviso na tela ou espera de verdade.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const SCRIPT = join(import.meta.dirname, 'publicar.sh')

// Cada comando falso anota a chamada e falha nas primeiras `falhas[nome]` vezes. `extras` são
// arquivos a mais na pasta site; `publicados` são os que estavam na pasta enviada.
function publicar(falhas = {}, extras = []) {
  const raiz = mkdtempSync(join(tmpdir(), 'publicar-teste-'))
  try {
    const bin = join(raiz, 'bin')
    for (const pasta of ['bin', 'deploy', 'site', 'tmp']) mkdirSync(join(raiz, pasta))
    for (const arquivo of ['index.html', 'dados.js', 'dados-trofeu.js', 'estado.json', ...extras]) writeFileSync(join(raiz, 'site', arquivo), '')
    copyFileSync(SCRIPT, join(raiz, 'deploy', 'publicar.sh'))
    writeFileSync(join(raiz, 'compartilhamento.png'), '')

    const falso = (nome, corpo) => {
      writeFileSync(join(bin, nome), `#!/usr/bin/env bash
passo() {
  echo "$1" >> "${raiz}/chamadas"
  [ "$(grep -cx "$1" "${raiz}/chamadas")" -gt "$2" ]
}
${corpo}
`)
      chmodSync(join(bin, nome), 0o755)
    }
    falso('getent', `passo rede ${falhas.rede ?? 0}`)
    falso('node', `if [ "$*" = --test ]; then
  passo testes ${falhas.testes ?? 0} || { echo '✖ conta errada'; exit 1; }
else
  passo gerador ${falhas.gerador ?? 0}
fi`)
    falso('notify-send', `passo aviso ${falhas.aviso ?? 0}`)
    falso('sleep', 'passo espera 0')
    falso('git', `case " $* " in
  *" ls-remote "*) passo ls-remote ${falhas.lsRemote ?? 0} && printf 'visto%s\\trefs/heads/gh-pages\\n' "$(grep -cx ls-remote "${raiz}/chamadas")" ;;
  *" push "*) echo "$*" >> "${raiz}/push"; ls "$2" > "${raiz}/publicados"; passo push ${falhas.push ?? 0} ;;
esac`)

    const { status, stdout } = spawnSync('bash', [join(raiz, 'deploy', 'publicar.sh')], {
      encoding: 'utf8',
      timeout: 20_000,
      env: { PATH: `${bin}:/usr/local/bin:/usr/bin:/bin`, HOME: raiz, TMPDIR: join(raiz, 'tmp'), XDG_RUNTIME_DIR: raiz },
    })
    const ler = (arquivo) => existsSync(join(raiz, arquivo)) ? readFileSync(join(raiz, arquivo), 'utf8').trim().split('\n') : []
    const chamadas = ler('chamadas')
    return { status, stdout, chamadas, pushes: ler('push'), publicados: ler('publicados'), vezes: (nome) => chamadas.filter((c) => c === nome).length }
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
}

test('com rede, publica de primeira e sem esperar', () => {
  const r = publicar()
  assert.equal(r.status, 0)
  assert.deepEqual(r.chamadas, ['rede', 'testes', 'gerador', 'ls-remote', 'push'])
  assert.match(r.pushes[0], /--force-with-lease=gh-pages:visto1 /)
  assert.match(r.stdout, /publicado em/)
})

test('publica os arquivos das ligas quando eles existem, e sai igual sem eles', () => {
  const sempre = ['compartilhamento.png', 'dados-trofeu.js', 'dados.js', 'estado.json', 'index.html']
  const ligas = ['dados-liga-bronze-prata.js', 'dados-liga-ouro.js']
  const com = publicar({}, ligas)
  assert.equal(com.status, 0)
  assert.deepEqual(com.publicados.sort(), [...ligas, ...sempre].sort())
  const sem = publicar()
  assert.equal(sem.status, 0)
  assert.deepEqual(sem.publicados.sort(), sempre)
})

// O WhatsApp e o Discord buscam a imagem pelo endereço completo: nome trocado num lado só
// deixa o link sem imagem, sem erro em lugar nenhum.
test('a imagem de compartilhamento do modelo.html é a que o publicar.sh copia, no tamanho declarado', () => {
  const pagina = readFileSync(join(import.meta.dirname, '..', 'modelo.html'), 'utf8')
  const meta = (nome) => pagina.match(new RegExp(`<meta property="${nome}" content="([^"]*)">`))?.[1]
  const site = 'https://kaue-magalhaes.github.io/meta-por-mapa/'
  assert.equal(meta('og:url'), site)
  assert.ok(pagina.includes(`<link rel="canonical" href="${site}">`))
  const nome = meta('og:image').slice(site.length)
  assert.equal(meta('og:image'), site + nome)
  assert.ok(publicar().publicados.includes(nome))
  // Largura e altura ficam nos bytes 16 a 23 de todo PNG.
  const png = readFileSync(join(import.meta.dirname, '..', nome))
  assert.equal(String(png.readUInt32BE(16)), meta('og:image:width'))
  assert.equal(String(png.readUInt32BE(20)), meta('og:image:height'))
})

test('PC que acabou de acordar: só gera depois que a rede volta', () => {
  const r = publicar({ rede: 2 })
  assert.equal(r.status, 0)
  assert.deepEqual(r.chamadas, ['rede', 'espera', 'rede', 'espera', 'rede', 'testes', 'gerador', 'ls-remote', 'push'])
})

test('sem rede nenhuma, desiste com erro e não gera nem publica', () => {
  const r = publicar({ rede: 999 })
  assert.notEqual(r.status, 0)
  assert.equal(r.vezes('rede'), 24)
  assert.equal(r.vezes('espera'), 23)
  assert.equal(r.vezes('gerador'), 0)
  assert.equal(r.vezes('push'), 0)
  assert.match(r.stdout, /sem rede/)
})

test('rede que cai na hora do envio: tenta de novo sem gerar outra vez', () => {
  for (const [falhas, visto] of [[{ lsRemote: 2 }, 'visto3'], [{ push: 2 }, 'visto1']]) {
    const r = publicar(falhas)
    assert.equal(r.status, 0, JSON.stringify(falhas))
    assert.equal(r.vezes('gerador'), 1)
    assert.equal(r.vezes('espera'), 2)
    // Todo envio usa a mesma leitura: relida, ela apagaria o que outra máquina publicou.
    for (const push of r.pushes) assert.ok(push.includes(`--force-with-lease=gh-pages:${visto} `), push)
    assert.match(r.stdout, /publicado em/)
  }
})

test('ls-remote que falha nunca vira um push', () => {
  const r = publicar({ lsRemote: 999 })
  assert.notEqual(r.status, 0)
  assert.equal(r.vezes('ls-remote'), 3)
  assert.equal(r.vezes('push'), 0)
  assert.doesNotMatch(r.stdout, /publicado em/)
})

test('envio que falha nas 3 vezes termina com erro', () => {
  const r = publicar({ push: 999 })
  assert.notEqual(r.status, 0)
  assert.equal(r.vezes('push'), 3)
  assert.doesNotMatch(r.stdout, /publicado em/)
})

test('teste quebrado: não gera nem publica, mostra qual foi e avisa na tela', () => {
  const r = publicar({ testes: 1 })
  assert.notEqual(r.status, 0)
  assert.deepEqual(r.chamadas, ['rede', 'testes', 'aviso'])
  assert.match(r.stdout, /conta errada/)
})

test('sem ambiente gráfico para o aviso, o teste quebrado continua barrando e explicando', () => {
  const r = publicar({ testes: 1, aviso: 1 })
  assert.notEqual(r.status, 0)
  assert.equal(r.vezes('push'), 0)
  assert.match(r.stdout, /teste quebrado/)
})

test('gerador que falha não publica', () => {
  const r = publicar({ gerador: 1 })
  assert.notEqual(r.status, 0)
  assert.equal(r.vezes('push'), 0)
})
