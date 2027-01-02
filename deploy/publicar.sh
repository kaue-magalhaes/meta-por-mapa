#!/usr/bin/env bash
# Gera o site e publica no GitHub Pages.
#
# Roda na máquina do Kauê, e não no GitHub Actions: o Brawl Time Ninja fica atrás
# do Cloudflare, que barra os servidores do GitHub com a tela "Just a moment...".
#
# O site vai pra branch gh-pages, que guarda só a página mais recente: cada
# publicação troca o único commit dela, então o histórico não cresce.
set -euo pipefail
cd "$(dirname "$0")/.."

REMOTO=git@github.com:kaue-magalhaes/meta-por-mapa.git
# O ssh falha em vez de perguntar (senha da chave, servidor novo): debaixo do `timeout`, uma
# pergunta no terminal pararia a rodada para sempre, com a trava presa.
export GIT_SSH_COMMAND='ssh -o BatchMode=yes'

# Uma rodada por vez: se a anterior ainda está rodando, esta desiste.
exec 9>"${XDG_RUNTIME_DIR:-/tmp}/meta-por-mapa.lock"
flock -n 9 || { echo "outra rodada em andamento, saindo"; exit 0; }

# O timer dispara no segundo em que o PC acorda, antes da rede. De 15 a 29/12/2026 foram 29
# rodadas perdidas por falta de rede: em 25 o PC tinha acabado de acordar, e a rede voltou
# de 4 a 6 segundos depois (journal do timer e do NetworkManager). São 24 tentativas com 5
# segundos entre elas: 2 minutos, ou até 4 se o DNS demorar a responder. O systemd de usuário não tem o network-online.target.
espera_a_rede() {
  local i
  for ((i = 1; i <= 24; i++)); do
    if timeout 5 getent hosts github.com >/dev/null; then return 0; fi
    if ((i < 24)); then sleep 5; fi
  done
  echo "sem rede: o endereço do github.com não foi achado em 24 tentativas, fica para a próxima rodada"
  return 1
}
espera_a_rede

# O timer publica o que estiver na pasta, commitado ou não. Com teste quebrado, o site fica
# como está, inclusive a rotação, até alguém corrigir (decisão do Kauê, 30/12/2026). O aviso
# na tela existe porque o robô do GitHub só reclama com as estatísticas paradas há 30 horas.
if ! testes=$(timeout 2m node --test 2>&1); then
  printf '%s\n' "$testes"
  echo "teste quebrado ou lento demais: nada foi publicado, o site fica como estava"
  timeout 10 notify-send -u critical -a "Meta por Mapa" "O site parou de atualizar" \
    "Os testes não passaram, e nada foi publicado. Para ver o motivo: journalctl --user -u meta-por-mapa -n 80" || true
  exit 1
fi

timeout 45m node atualizar.mjs

tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
cp site/index.html site/dados.js site/dados-trofeu.js site/estado.json "$tmp/"
# A imagem que aparece quando alguém cola o link no WhatsApp ou no Discord.
cp compartilhamento.png "$tmp/"
# As ligas do Ranqueado, um arquivo cada. Se a primeira coleta delas falhou, não há nenhum.
for liga in site/dados-liga-*.js; do
  if [ -f "$liga" ]; then cp "$liga" "$tmp/"; fi
done
# Sem a pasta (a primeira rodada sem rede), a página sai com as iniciais no lugar das imagens.
if [ -d site/img ]; then cp -r site/img "$tmp/"; fi
# Os módulos da voz do Draft. Sem a voz no config.json, não há pasta nenhuma.
for pasta in site/voz-*/; do
  if [ -d "$pasta" ]; then cp -r "$pasta" "$tmp/"; fi
done
touch "$tmp/.nojekyll"
git -C "$tmp" init -q -b gh-pages
git -C "$tmp" add -A
git -C "$tmp" commit -q -m "site: $(date -u +%Y-%m-%dT%H:%MZ)"
# A rede também cai no meio da rodada (3 das 29 falhas acima).
tenta_3_vezes() {
  local i
  for i in 1 2 3; do
    if "$@"; then return 0; fi
    if [ "$i" -lt 3 ]; then echo "$1 falhou, tentando de novo em 30 segundos"; sleep 30; fi
  done
  echo "$1 falhou 3 vezes, desistindo"
  return 1
}
# Só substitui a gh-pages se ela ainda estiver como a gente viu (vazio = não existe). A
# leitura fica fora da repetição do envio: relida, ela passaria por cima do que outra máquina
# publicou no meio. Reenviar um commit que já chegou sai com sucesso.
antes=
le_a_branch() { antes=$(timeout 1m git ls-remote "$REMOTO" refs/heads/gh-pages | cut -f1); }
envia() { timeout 5m git -C "$tmp" push -q --force-with-lease="gh-pages:${antes}" "$REMOTO" gh-pages; }
tenta_3_vezes le_a_branch
tenta_3_vezes envia
echo "publicado em https://kaue-magalhaes.github.io/meta-por-mapa/"
