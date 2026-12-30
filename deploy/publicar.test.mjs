// O publicar.sh numa pasta temporária, com `node`, `git`, `getent` e `sleep` falsos na frente
// do PATH: nenhum teste fala com o GitHub nem com o BTN, e nenhuma espera acontece de verdade.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const SCRIPT = join(import.meta.dirname, 'publicar.sh')

// Cada comando falso anota a chamada e falha nas primeiras `falhas[nome]` vezes.
function publicar(falhas = {}) {
  const raiz = mkdtempSync(join(tmpdir(), 'publicar-teste-'))
  try {
    const bin = join(raiz, 'bin')
    for (const pasta of ['bin', 'deploy', 'site', 'tmp']) mkdirSync(join(raiz, pasta))
    for (const arquivo of ['index.html', 'dados.js', 'dados-trofeu.js', 'estado.json']) writeFileSync(join(raiz, 'site', arquivo), '')
    copyFileSync(SCRIPT, join(raiz, 'deploy', 'publicar.sh'))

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
    falso('node', `passo gerador ${falhas.gerador ?? 0}`)
    falso('sleep', 'passo espera 0')
    falso('git', `case " $* " in
  *" ls-remote "*) passo ls-remote ${falhas.lsRemote ?? 0} && printf 'visto%s\\trefs/heads/gh-pages\\n' "$(grep -cx ls-remote "${raiz}/chamadas")" ;;
  *" push "*) echo "$*" >> "${raiz}/push"; passo push ${falhas.push ?? 0} ;;
esac`)

    const { status, stdout } = spawnSync('bash', [join(raiz, 'deploy', 'publicar.sh')], {
      encoding: 'utf8',
      timeout: 20_000,
      env: { PATH: `${bin}:/usr/local/bin:/usr/bin:/bin`, HOME: raiz, TMPDIR: join(raiz, 'tmp'), XDG_RUNTIME_DIR: raiz },
    })
    const ler = (arquivo) => existsSync(join(raiz, arquivo)) ? readFileSync(join(raiz, arquivo), 'utf8').trim().split('\n') : []
    const chamadas = ler('chamadas')
    return { status, stdout, chamadas, pushes: ler('push'), vezes: (nome) => chamadas.filter((c) => c === nome).length }
  } finally {
    rmSync(raiz, { recursive: true, force: true })
  }
}

test('com rede, publica de primeira e sem esperar', () => {
  const r = publicar()
  assert.equal(r.status, 0)
  assert.deepEqual(r.chamadas, ['rede', 'gerador', 'ls-remote', 'push'])
  assert.match(r.pushes[0], /--force-with-lease=gh-pages:visto1 /)
  assert.match(r.stdout, /publicado em/)
})

test('PC que acabou de acordar: só gera depois que a rede volta', () => {
  const r = publicar({ rede: 2 })
  assert.equal(r.status, 0)
  assert.deepEqual(r.chamadas, ['rede', 'espera', 'rede', 'espera', 'rede', 'gerador', 'ls-remote', 'push'])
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
  for (const falhas of [{ lsRemote: 2 }, { push: 2 }]) {
    const r = publicar(falhas)
    assert.equal(r.status, 0, JSON.stringify(falhas))
    assert.equal(r.vezes('gerador'), 1)
    assert.equal(r.vezes('espera'), 2)
    // Cada tentativa olha a branch de novo.
    assert.match(r.pushes.at(-1), /--force-with-lease=gh-pages:visto3 /)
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

test('gerador que falha não publica', () => {
  const r = publicar({ gerador: 1 })
  assert.notEqual(r.status, 0)
  assert.equal(r.vezes('push'), 0)
})
