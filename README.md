# Meta por Mapa

Quais brawlers escolher em cada mapa de Brawl Stars, no ranqueado e no troféu,
com counters, duplas e especialistas por mapa. No ranqueado, cada liga tem a
própria tier list. Do Mítico pra cima, um modo Draft recomenda o brawler conforme
os bloqueios e as escolhas digitados; no Diamante, ele só marca os bloqueios. Quem
usa digita a própria tag e a página marca quem a pessoa tem no máximo.

Os dados vêm das partidas registradas pelo [Brawl Time Ninja](https://brawltime.ninja).
As contas (vitória ajustada, tiers, duplas, counters) são deste projeto. Não é um
site oficial da Supercell.

## Como funciona

`atualizar.mjs` puxa os dados e gera `site/index.html` a partir de `modelo.html`.
`deploy/publicar.sh` espera a rede, roda os testes, gera e publica na branch `gh-pages`, que o GitHub Pages serve.
Um timer do systemd (`deploy/meta-por-mapa.timer`) roda isso a cada hora.

As estatísticas vêm da API pública do Brawl Time Ninja, a v1 (`api.brawltime.ninja`), uma
vez por dia, com o token que o dono do site cedeu, em `~/.config/brawltime-ninja/token`.
Cada pedido leva o nome do projeto e um contato, e os pedidos saem um a cada 10 segundos:
129 por coleta, pela conta com os números de 30/12/2026, uns 22 minutos, 32 deles das ligas
abaixo do Lendário+. A cota é de 3.000 créditos por dia e volta às 21h
de Brasília; o fim do log de cada rodada diz quantos sobraram. Nas outras rodadas muda só
a rotação do troféu, com um pedido para a aba Especial.

A publicação roda numa máquina de casa, e não no GitHub Actions: o Brawl Time Ninja
fica atrás do Cloudflare, que barra os servidores do GitHub.

A rotação vem da API oficial da Supercell. Ela não lista a aba Especial do jogo (os
Mega Showdown), que vem do Brawl Time Ninja: o mapa jogado por último em cada modo que
não está na API nem no Ranqueado.
O pedido passa pelo proxy da RoyaleAPI (`bsproxy.royaleapi.dev`), como o da Worker,
porque a chave fica presa a um IP e o IP de casa muda sem aviso. A chave, criada em
developer.brawlstars.com com o IP do proxy (`45.79.218.79`), fica em
`~/.config/brawlstars-api/token`. Se o Brawl Time Ninja falhar, o site sai mesmo
assim, com as estatísticas da última vez e a rotação atualizada.

Alcance, vida e recarga de cada brawler, usados na leitura da partida do Draft, vêm
da ficha dele no [wiki do Brawl Stars](https://brawlstars.fandom.com) (`wiki.mjs`). A
geração busca de novo uma vez por semana, ou quando aparece um brawler novo, e guarda
em `atributos.json`. Se o wiki falhar, ficam os números da última vez.

Os nomes em português de mapas e modos e as imagens de mapas, modos e brawlers vêm
do jogo, pela [BrawlAPI](https://brawlapi.com) e pelo CDN do Brawlify (`imagens.mjs`).
Ficam guardados em `nomes.json` e `site/img/`, e só sai pedido quando aparece mapa ou
brawler novo ou falta uma imagem.

Um robô do GitHub Actions (`.github/workflows/aviso-site-parado.yml`) confere a
cada hora a data das estatísticas e abre uma issue quando ela passa de 30 horas.

Para ligar o timer:

```bash
systemctl --user link ~/codes/personal/brawl-meta/deploy/meta-por-mapa.service
systemctl --user enable --now ~/codes/personal/brawl-meta/deploy/meta-por-mapa.timer
journalctl --user -u meta-por-mapa  # log das rodadas
```

Para gerar na sua máquina (Node 24, sem dependências):

```bash
node atualizar.mjs --parte ranqueado # coleta agora, alguns minutos (precisa do token do BTN)
node atualizar.mjs                   # coleta só se a última passou de 23 horas
node --test                   # testes das contas
```

As opções estão no começo de `atualizar.mjs`. O padrão fica em `config.json`.

## Depois de um balanceamento

Logo depois de um patch, quase todas as partidas do período são de antes dele, e a lista do ranqueado erra justamente nos brawlers alterados. Para corrigir isso, anote o patch em `patches`, no `config.json`: a data (dia do patch, em UTC) e, para cada brawler alterado, a direção (`nerf`, `buff` ou `misto`) e o tamanho (`pequena`, `media` ou `grande`), lidos nas notas.

As partidas de antes do patch andam o efeito estimado dele, igual em todos os mapas, e o dia do patch sai. A coleta pede as partidas em blocos de duas semanas, então elas são divididas igualmente pelos dias do bloco; o bloco que tem o patch no meio não entra na medida do efeito. O efeito começa no tamanho típico daquela mudança (`CHUTE_PATCH` em `calculo.mjs`) e vira o efeito medido conforme chegam os dias de depois. Brawler alterado em dois patches seguidos anda a soma dos dois. Cada efeito é medido só até o patch seguinte, então dois patches a menos de duas semanas um do outro ficam no tamanho típico até chegar um bloco inteiro depois do segundo. Patch que já saiu das 6 semanas pode ser apagado da lista.

## Virada da temporada do Ranqueado

No Ranqueado, o jogo deixa alguns brawlers no nível máximo para todo mundo até o fim da temporada. A página os trata como se a pessoa os tivesse no máximo. A cada temporada, troque `maxNoRanqueado` no `config.json`: em `brawlers`, os nomes como no jogo (em maiúsculas, como nos patches); em `ate`, a hora em que a temporada acaba, pelo contador do jogo. Depois dessa hora a página para de marcar, até a lista nova entrar.

## Perfil pela tag

A página busca o perfil numa Cloudflare Worker (`worker/`), que guarda uma chave da
API oficial só dela e chama a API pelo proxy da RoyaleAPI (`bsproxy.royaleapi.dev`,
IP `45.79.218.79` cadastrado na chave). Cada perfil fica 3 minutos em cache. O
endereço da Worker fica em `config.json` (`worker`).

Testes: `node --test` na raiz roda os da Worker junto. Deploy: `cd worker && npx
wrangler deploy`. Log ao vivo: `npx wrangler tail`. Se a busca só der "Não consegui
falar com o jogo", procure no log a linha `ATENÇÃO`: a chave ou o IP do proxy mudou.

A Worker leva junto o `perfil.mjs` e, por ele, o `nomeBonito` de `calculo.mjs`. O timer
só republica a página, nunca a Worker. Se o `nomeBonito` mudar, rode o deploy da Worker
de novo; sem isso, os nomes que ela devolve deixam de bater com os da página.

## Voz do Draft (beta)

No Chrome do computador, a pessoa marca o Draft falando ("bloqueados Bibi e Emz"). O
Chrome ouve na própria máquina. Só a frase com um nome que ele não entendeu vai para o
Whisper, um reconhecedor de voz da Cloudflare, pela Worker em `worker-voz/`. O código da
página fica em `voz/` e só é baixado quando alguém clica no microfone.

`voz`, no `config.json`, tem o endereço da Worker e `aberta`. Desde 30/12/2026 ela está
aberta para todos, com o selo "beta". Com `aberta: false`, o microfone volta a aparecer só
com `?voz=1` no endereço do site. Com `?voz=completo`, o registro
daquela aba guarda também as falas sem comando, se a caixa "Ajudar a melhorar" estiver
marcada.

Os comandos abaixo rodam dentro de `worker-voz/`:

```bash
npm install                      # uma vez
npm run dev                      # Worker nesta máquina, para a página em 127.0.0.1:8765
npx wrangler deploy              # publica a Worker; o timer nunca faz isso
npx wrangler d1 execute meta-por-mapa-voz --remote --file esquema.sql   # cria as tabelas
```

Para parar a voz:

- **Pausar na hora, sem publicar:** `npx wrangler d1 execute meta-por-mapa-voz --remote
  --command "UPDATE ajustes SET valor = 0 WHERE chave = 'ligada'"`. O próximo clique no
  microfone mostra "A voz está em pausa". Com `valor = 1` ela volta.
- **Tirar o microfone do site:** apague `voz` do `config.json`. Vale na publicação seguinte.
- **Tirar a Worker do ar:** `npx wrangler delete`. É a saída se alguém abusar dela, porque
  os 100.000 pedidos grátis por dia são da conta inteira, junto com a do perfil. A voz
  continua só com o Chrome.

O gasto do dia fica na tabela `uso`: acima de 9.000 segundos de fala, a Worker para de
chamar o Whisper até as 21h de Brasília. O registro dos erros, só em texto e só de quem
marcou a caixa, fica na tabela `lotes` por 90 dias. Para ler:

```bash
npx wrangler d1 execute meta-por-mapa-voz --remote --json --command "SELECT * FROM lotes" | node -e 'for (const l of JSON.parse(require("fs").readFileSync(0))[0].results) console.log(JSON.stringify(l))' > falas.jsonl
```

Mudou uma regra em `voz/interprete.mjs`? Antes de publicar, compare com a versão velha
em todas as falas registradas. Nenhuma fala que dava certo pode piorar:

```bash
git show HEAD:voz/interprete.mjs > /tmp/velho.mjs
node voz/replay.mjs /tmp/velho.mjs worker-voz/falas.jsonl
```
