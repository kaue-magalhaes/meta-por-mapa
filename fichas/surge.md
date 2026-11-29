---
brawler: Surge
classe_oficial: dano                 # [BrawlAPI] Damage Dealer
uso_real: dano de briga que cresce em níveis com a super; começa de perto e, com nível, pressiona de meia distância  # [vídeo Bren 1min04s e 7min50s; vídeo Retalha 5min13s a 5min35s]
alcance: médio, curto no começo da partida  # [atributos.json] entre o quartil de baixo e a mediana dos 107; [vídeo Retalha 5min13s] curto no nível 0, cresce no nível 2
vida: baixa                          # [atributos.json] no limite dos 25% com menos vida dos 108
como_chega: andando; a super é um pulo que passa por cima de parede  # [vídeo Bren 2min36s]
escape: sim, a super, que pula parede  # [vídeo Bren 2min45s]
quebra_parede: não conferido         # nenhuma das fontes fala nisso
controle: a super empurra quem está onde ele cai  # [vídeo Bren 1min53s e 2min27s; vídeo Retalha 6min45s]
cura: nenhuma                        # [BrawlAPI] nenhum acessório ou poder cura
conferida_em: 2026-11-26
patch: 2026-11-11                    # Maintenance - November 11, último no config.json; o Surge levou nerf pequeno em 03/11
---

# Surge

Brawler de dano que fica mais forte em níveis. Cada super que ele usa sobe um nível: primeiro fica mais rápido, depois ganha alcance, depois o tiro se divide em seis. Morrer zera os níveis, e o Nocaute zera a cada rodada. No Ranqueado está entre os primeiros no Pique-Gema, na Zona Estratégica e no Fute-Brawl, e vai mal no Nocaute. Não tem counter claro nos dados.

As marcas entre colchetes dizem de onde veio cada afirmação. `[dados 26/11]` é uma cópia do `dados.json` do site gerado em 26/11/2026: 6 modos do Ranqueado (24 mapas) e 18 modos do Troféu em que o Surge tem confrontos.

O Kauê ainda não falou do Surge. Esta ficha vem dos dados e de três vídeos, transcritos no PC com o faster-whisper e guardados em `~/.claude/spec/brawl-meta/ferramenta-meta/fichas/videos-surge/`:

- Bren: "*2026* THE ONLY SURGE GUIDE YOU'LL EVER NEED!", de 09/07/2026. É um guia: ataque, super, acessórios, poderes, hipercarga e montagem.
- Retalha: "DOMINE O SURGE!", de 04/09/2026, em português. Guia com montagem, modos, counters e dicas.
- Drage: "SURGE AND RUFFS COMBO IN RANKED IS OP!", de 14/08/2026, partidas de Ranqueado de nível alto.

Os três são de antes do nerf de 03/11, que mexeu na hipercarga, na velocidade de tiro e no Power Shield. Para essa mudança, a ficha usa também os vídeos de balanceamento já transcritos em `~/.claude/spec/brawl-meta/ferramenta-meta/videos-balanceamento/`: KairosTime (30/10), Gaebe (30/10) e a tier list de 108 brawlers do SpenLC, gravada poucos dias depois do patch. O faster-whisper erra nome próprio: escreve "Serge" e "Serger".

Buffy é uma melhoria comprada que muda um acessório, um poder de estrela ou a hipercarga. A ficha diz quando uma coisa depende de buffy.

## Como joga

O ataque é um tiro de suco que, ao acertar um inimigo, se divide em dois tiros menores para os lados [vídeo Bren 0min13s]. Os tiros dos lados podem pegar quem está perto do primeiro alvo [vídeo Bren 0min45s a 0min59s]. O tiro do meio carrega muito mais a super do que os dos lados [vídeo Bren 1min34s]. Ele atira rápido, mas recarrega devagar [vídeo Bren 0min36s].

A super é um pulo para a frente que dá dano e empurra quem está onde ele cai [vídeo Bren 1min53s]. O pulo passa por cima de parede, e serve tanto para fugir quanto para surpreender quem achava que a parede o protegia [vídeo Bren 2min36s a 2min49s].

Cada super também sobe o Surge um nível [vídeo Bren 2min03s; vídeo Retalha 1min08s a 1min38s]:

- No nível 0, o do começo da partida, ele é lento e tem alcance curto.
- No nível 1, fica mais rápido.
- No nível 2, o ataque ganha alcance.
- No nível 3, o tiro se divide em seis ao acertar, três para cada lado.

Os níveis zeram quando ele morre, quando sai gol no Fute-Brawl e quando acaba a rodada no Nocaute [vídeo Bren 2min08s].

Por isso as duas fontes de guia dizem a mesma coisa: jogar seguro e não morrer. O Retalha chama de dica mais importante do vídeo: quem chega ao nível 3, pula no meio de três inimigos e morre volta para o começo, e o time fica sem um jogador forte [vídeo Retalha 1min54s a 2min24s]. O Bren diz que, com nível alto, vale jogar com mais cuidado [vídeo Bren 3min15s a 3min18s].

No começo da partida, a super serve mais para subir de nível do que para matar [vídeo Retalha 2min25s]. O Retalha ensina a atirar antes de pular: se o tiro acerta, a próxima super já começa a carregar [vídeo Retalha 2min32s a 2min49s]. Com alcance curto, o Surge do nível 0 joga pela lateral, perto de parede, procurando inimigo que o deixe carregar a super. Depois do nível 2 ele já disputa de mais longe, e no nível 3 pode pressionar pelo meio [vídeo Retalha 5min09s a 5min35s].

Os acessórios [BrawlAPI]:

- Power Surge: por alguns segundos, a super carrega mais rápido.
- Power Shield: por um instante, o próximo golpe que ele toma dá metade do dano, e ele recupera munição.

O Bren manda guardar o Power Surge para quando faltam poucos acertos para a próxima super, e usá-lo em alvo lento e grande, como tanque [vídeo Bren 3min37s a 4min13s]. Com o buffy, ele também recarrega mais rápido [vídeo Bren 3min34s].

O Power Shield serve para cortar pela metade um tiro grande, não uma chuva de tiros pequenos [vídeo Bren 5min10s a 5min34s]. As fontes divergem na munição que ele devolve: o Bren diz duas [vídeo Bren 5min38s a 5min45s], o Retalha diz uma barra [vídeo Retalha 3min22s]. A BrawlAPI não diz o número. O patch de 03/11 encurtou a recarga desse acessório e diminuiu o que o buffy devolve dela quando o Surge é acertado [vídeo KairosTime 11min10s a 11min33s; vídeo Gaebe 25min08s a 25min42s].

Os poderes de estrela [BrawlAPI]:

- To The Max: o tiro também quica na parede. Com o buffy, ele se divide ao quicar [vídeo Bren 6min38s a 6min45s].
- Serve Ice Cold: o Surge sempre nasce com a super cheia. Ao renascer, ele usa a super e volta logo ao nível 1 [vídeo Retalha 3min03s a 3min10s].

O To The Max serve para pegar quem se esconde atrás de parede e em mapa fechado [vídeo Bren 6min56s a 7min24s; vídeo Retalha 4min42s a 5min04s].

O Bren descreve o Serve Ice Cold de dois jeitos no mesmo trecho. Primeiro diz que o Surge nasce no nível 0 com a super cheia, depois diz que ele fica no nível 1 a partida toda [vídeo Bren 8min13s e 8min29s a 8min40s]. A BrawlAPI e o Retalha descrevem a super cheia. O buffy dá velocidade, mas as fontes divergem em quando: o Bren diz que é ao chegar no nível 2 ou mais [vídeo Bren 8min18s], o Retalha diz que é ao usar a super [vídeo Retalha 3min10s].

Para o Bren, o Serve Ice Cold é dos poderes mais fortes do jogo, porque corrige a maior fraqueza do Surge, que é o começo lento [vídeo Bren 8min23s a 9min07s].

As duas fontes de guia recomendam a mesma montagem: Power Shield e Serve Ice Cold [vídeo Bren 11min33s; vídeo Retalha 2min59s a 3min22s]. O To The Max é a troca em mapa muito fechado e no Combate [vídeo Retalha 4min42s a 5min04s].

### A hipercarga e o patch de 03/11

Até 03/11, a hipercarga levava o Surge na hora a um nível acima do 3, com mais alcance, e todo tiro se dividia, mesmo sem acertar ninguém [vídeo Bren 9min37s a 10min00s; vídeo Retalha 3min51s a 4min21s]. Isso valia de qualquer nível, até do 0 [vídeo Bren 9min49s]. O Retalha a chamava de uma das hipercargas mais fortes do jogo [vídeo Retalha 4min35s].

O patch de 03/11 mudou isso. O KairosTime diz que agora é preciso chegar antes ao último nível normal [vídeo KairosTime 10min31s a 10min43s]. O Gaebe diz que agora é preciso usar a super hipercarregada para ganhar os bônus, e que antes bastava ativar a hipercarga [vídeo Gaebe 23min58s a 24min37s]. As duas descrições não são iguais, e nenhuma fonte mostra no jogo.

O patch também mexeu na velocidade com que ele solta os três tiros. Aqui as fontes se contradizem. O Gaebe diz que ela caiu, e que o Surge não vai mais conseguir pular em cima de alguém e soltar tudo de uma vez [vídeo Gaebe 24min41s a 24min56s]. O SpenLC, depois de jogar com o patch no ar, diz que entendeu errado a nota do patch: a velocidade subiu, como se desfizesse um nerf antigo [vídeo SpenLC tier 108 19min55s a 20min04s].

O SpenLC acha que a hipercarga ficou "terrible", mas que o Surge continua bom no um contra um [vídeo SpenLC tier 108 20min06s a 20min20s].

## Ganha de, sofre contra

Os confrontos vêm de partidas de 09/11 a 25/11, sem peso por idade e sem correção de patch: a parte do Ranqueado da cópia de 26/11 foi coletada em 25/11 [dados 26/11]. O nerf do Surge foi em 03/11, antes dessa janela, então os confrontos não misturam versões dele.

Mesma conta da ficha do Edgar: confronto puro do Ranqueado, por modo, tirada a força geral do adversário. Entra quem passa de 5 pontos na média e em pelo menos metade dos modos. O Troféu é conferência fraca: em quantos modos o adversário está entre os cinco mais fortes do Surge, pelo número total [dados 26/11].

Ganha de:

| Adversário | Ranqueado, puro | Troféu |
| --- | --- | --- |
| Frank | +5,9 (3 de 3) | nenhum |
| Bibi | +5,4 (3 de 5) | 1 modo |

O Thunder Frogs saiu desta tabela. Ele não tem nota em nenhum mapa do Ranqueado, então a conta não tem a força geral dele para descontar, e o número dele era o total, não o puro [dados 26/11]. Por isso ele aparecia no topo de quase toda ficha.

Frank e Bibi são tanques [BrawlAPI], e isso bate com o Retalha. Para ele, o Surge gosta de enfrentar tanque e assassino: eles precisam chegar perto, e assim o Surge acerta mais e carrega a super [vídeo Retalha 6min34s a 6min45s]. Os assassinos ficam perto, mas abaixo do corte: Edgar +4,6 e Crow +4,0. Os outros tanques ficam perto de zero, e o Ash está entre os piores do Surge (abaixo).

Sofre contra: nenhum adversário passa do corte. Os mais perto:

| Adversário | Ranqueado, puro | Troféu |
| --- | --- | --- |
| Ruffs | −4,6 (2 de 4 modos) | nenhum |
| Chuck | −3,5 (0 de 4) | 2 modos |
| Ash | −3,4 (0 de 4) | 5 modos |
| Charlie | −3,4 (1 de 3) | 1 modo |

O Retalha aponta dois tipos de counter [vídeo Retalha 6min54s a 7min06s]. O primeiro é quem tem alcance longo e não deixa o Surge chegar perto para subir de nível. Nos dados, os atiradores ficam perto de zero: Piper +1,2, Mandy −0,1, Belle −0,7, Brock 0,0. O segundo é quem invoca bicho ou torreta, que segura os tiros do Surge. Esses ficam um pouco abaixo de zero, sem passar do corte: Mr. P −2,3, Nita −2,2, Penny −1,3 [dados 26/11].

O Ruffs é o pior do Surge nos dados, mas o Retalha o cita como o melhor aliado: ele melhora os atributos do Surge [vídeo Retalha 7min27s a 7min36s]. O Drage joga o Surge junto com o Ruffs no vídeo [vídeo Drage 0min45s e 1min23s]. Nenhuma fonte fala do Ruffs como adversário.

Quem parecia counter pelo número total, mas no confronto puro não é tanto:

- Ash: puro −3,4, total −7,0.
- Chuck: puro −3,5, total −6,3.

Nos dois, perto de metade do total vem da força geral do adversário.

## Onde brilha, onde sofre

No Ranqueado, a posição média dele na tier list, entre uns 108 brawlers [dados 26/11]: Pique-Gema 3,3; Zona Estratégica 7,8; Fute-Brawl 9,3; Caça-Estrelas 25,5; Roubo 33; Nocaute 45,8.

Isso bate com o Retalha, que põe o Fute-Brawl em primeiro, depois o Pique-Gema e a Zona Estratégica, e o Caça-Estrelas só dependendo do mapa [vídeo Retalha 5min53s a 6min24s]. O motivo dele: no Fute-Brawl aparecem muito tanque e brawler agressivo, os inimigos que o Surge quer enfrentar. No Pique-Gema, o Surge evolui durante a partida inteira e depois controla as áreas importantes do mapa [vídeo Retalha 5min58s a 6min08s]. O Bren diz que a hipercarga rende mais no Pique-Gema e na Zona Estratégica, com inimigo agrupado [vídeo Bren 11min09s a 11min27s]. O SpenLC o pôs no nível B da tier list depois do patch [vídeo SpenLC tier 108 19min51s]. Os profissionais Joker e Luki o puseram no A, em 10/11 [2026-11-03-opiniao-criadores-balanceamento.md, linha 163].

O Retalha prefere mapa fechado [vídeo Retalha 5min35s a 5min49s]. O Caça-Estrelas varia muito por mapa: ele é o 5º no Layer Cake e o 44º no Shooting Star [dados 26/11]. Se a diferença é mapa fechado contra aberto, nenhuma fonte fala desses mapas.

O Drage escolhe o Surge numa partida de Zona Estratégica no Open Business, junto com o Ruffs [vídeo Drage 1min18s a 1min23s]. Ainda na escolha, ele diz que só precisa chegar ao primeiro nível uma vez e que o outro time não tem como escolher brawler agressivo contra essa composição [vídeo Drage 1min32s a 1min38s]. Ele chega ao nível 3, solta a hipercarga e ganha a partida [vídeo Drage 2min59s e 3min45s a 4min17s].

O Nocaute é o pior modo dele. Os níveis do Surge zeram a cada rodada [vídeo Bren 2min08s]. Nenhuma fonte fala mais do Nocaute. O pior mapa é o Out in the Open, 64º [dados 26/11]. Se o motivo é a rodada que zera ou o mapa, nenhuma fonte diz. No Fute-Brawl os níveis zeram a cada gol, e lá ele vai bem.

## Erro comum

Pular no meio do outro time com nível alto e morrer: o Surge volta para o começo, e o time perde o jogador mais forte [vídeo Retalha 1min45s a 2min24s; vídeo Bren 3min15s].

Usar a super só porque ela está cheia. O Retalha resume a diferença: o Surge ruim pensa "tenho a super, vou usar"; o bom pensa "como uso a super para subir de nível sem morrer" [vídeo Retalha 7min39s a 7min51s]. Pular sem atirar antes, e perder a carga da próxima super [vídeo Retalha 2min32s].

Disputar o meio no nível 0 contra quem tem alcance longo [vídeo Retalha 5min13s a 5min22s].

A dica do outro lado: manter distância e não deixar o Surge carregar a super [vídeo Retalha 6min54s].

## Perguntas para o Kauê

Quase todas dá para responder no campo de treino ou lendo o jogo.

1. Os acessórios no jogo são Power Surge e Power Shield, e os poderes de estrela são To The Max e Serve Ice Cold? A BrawlAPI está atrasada (a do Lou trazia um acessório que já mudou).
2. No campo de treino: quantas munições o Power Shield devolve quando o Surge é acertado, uma ou duas?
3. No campo de treino, com a hipercarga: ela leva o Surge ao nível mais alto na hora, só depois da super ou só a partir do nível 3? As fontes descrevem o patch de 03/11 de jeitos diferentes.
4. A super do Surge quebra parede? Nenhuma fonte fala disso.
5. Com o Serve Ice Cold, o Surge renasce com a super cheia, ou já no nível 1? O Bren diz as duas coisas.
6. Os dados põem o Ruffs como o adversário mais difícil do Surge, mas os vídeos o tratam só como aliado. No seu jogo, o Ruffs do outro lado atrapalha o Surge?
7. O Surge vai mal no Nocaute (45º em média, 64º no Out in the Open). Você acha que é a rodada que zera os níveis ou o tipo de mapa?
