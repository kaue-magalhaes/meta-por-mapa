---
brawler: Bo
classe_oficial: controle             # [BrawlAPI] Controller
uso_real: controle de área com minas; o melhor do Pique-Gema  # [dados 26/11; vídeo Bren 3min04s]
alcance: médio para longo            # [atributos.json] acima da mediana dos 107, um pouco abaixo do quartil de cima
vida: média para alta                # [atributos.json] acima da mediana dos 108, abaixo do quartil de cima
como_chega: andando                  # [BrawlAPI] nenhum acessório ou poder dá pulo ou corrida
escape: não; as minas empurram quem pisa, mas não movem o Bo  # [vídeo Bren 2min01s]
quebra_parede: sim, as minas destroem obstáculos perto  # [vídeo Bren 2min01s; Gaebe, Mapa de Funções]
controle: as minas empurram; com o Snare A Bear, atordoam  # [vídeo Bren 2min01s e 7min49s]
cura: nenhuma; a hipercarga dá escudo  # [BrawlAPI; vídeo Bren 9min30s]
conferida_em: 2026-11-29
patch: 2026-11-11                    # Maintenance - November 11, último no config.json; o Bo não aparece em nenhum dos três patches listados
---

# Bo

Controle de alcance médio para longo. O tiro são três flechas abertas que explodem, e a super joga três minas por cima da parede, que explodem quando alguém pisa. No Ranqueado é o 1º ou o 2º nos quatro mapas de Pique-Gema e vai bem na Zona Estratégica, mas é dos piores no Nocaute. Os pros o acham fraco, e os dados o põem em 4º no Ranqueado. Não tem counter claro nos dados.

As marcas entre colchetes dizem de onde veio cada afirmação. `[dados 26/11]` é uma cópia do `dados.json` do site gerado em 26/11/2026: 6 modos do Ranqueado (24 mapas) e 18 modos do Troféu em que o Bo tem confrontos.

O Kauê joga de Bo e respondeu as perguntas desta ficha em 29/11, com o texto da hipercarga lido no jogo. O resto vem dos dados e de quatro vídeos, transcritos no PC com o faster-whisper e guardados em `~/.claude/spec/brawl-meta/ferramenta-meta/fichas/videos-bo/`:

- Bren: "THE ONLY BO GUIDE YOU'LL EVER NEED!", de 17/03/2026. É um guia: explica o tiro, a super, cada acessório, poder e buffy, e a montagem.
- CryingMan: "New Bo is...", de 02/04/2026, subindo troféu. Quase só partida; fala pouco do Bo.
- CryingMan: "Bo Gives You Free Wins Now", de 15/09/2026, partidas de Ranqueado.
- Fael: "Como Pegar o BO Prestígio 2 no Combate Solo?", de 30/10/2026, em português. É Combate Solo, não Ranqueado.

Entram também falas de vídeos de 25 e 26/11, já transcritos para outro estudo em `~/.claude/spec/brawl-meta/ferramenta-meta/videos-balanceamento/novos-26-11/`. São a tier list do SpenLC (25/11), o vídeo de balanceamento do SpenLC (26/11), as montagens do Bren (26/11) e o mapa de funções do Gaebe (25/11). E o guia de draft do bobby, de 09/04/2026, em `~/.claude/spec/brawl-meta/ferramenta-meta/videos-subir-solo/`.

O faster-whisper erra o nome dele: escreve "Bow", "Bose" e "Moe".

## Como joga

O tiro são três flechas que explodem e dão dano alto numa área pequena, e saem abertas, da esquerda para a direita [vídeo Bren 0min09s a 0min19s]. A recarga é lenta. Cada flecha dá o próprio dano, então o Bo fica perigoso quando duas ou três acertam o mesmo alvo [vídeo Bren 0min46s a 0min58s]. O Bren manda mirar um pouco à esquerda e atirar onde o inimigo vai passar: corredor estreito, entrada de rota, quina de parede [vídeo Bren 0min23s a 0min35s e 1min27s a 1min38s]. Para ele, o leque das flechas já fecha a rota mesmo sem a super [vídeo Bren 1min07s a 1min19s].

A super joga uma flecha por cima da parede, e ela deixa três minas no chão em volta de onde cai [vídeo Bren 1min48s a 1min56s]. A mina explode pouco depois de alguém pisar: dá dano, destrói os obstáculos perto e empurra o inimigo [vídeo Bren 1min56s a 2min05s]. Como a explosão demora, jogar a mina em cima de alguém não adianta, porque ele sai antes [vídeo Bren 2min26s a 2min41s]. O Bren resume a super como controle primeiro e dano depois: as minas mudam por onde o outro time pode andar, mesmo sem explodir [vídeo Bren 3min04s a 3min21s].

O Kauê usa o movimento para mudar o leque. Atirando e andando para a esquerda, as flechas saem mais juntas, e às vezes as três acertam o mesmo alvo. Andando para a direita, saem mais abertas [Kauê 29/11]. Bate com o que o Bren diz, de as flechas saírem da esquerda para a direita e de mirar um pouco à esquerda.

O Kauê diz também que o outro time não vê onde a mina caiu, e por isso dá para deixá-la em lugar estratégico [Kauê 29/11].

Os acessórios, confirmados no jogo pelo Kauê em 29/11 [BrawlAPI; Kauê 29/11]:

- Super Totem: um totem que acelera a carga da super de quem está perto e perde vida com o tempo.
- Tripwire: as minas explodem sozinhas pouco depois, e ficam invisíveis para o outro time durante a espera.

O Super Totem mudou: antes carregava a super sozinho, e hoje só acelera a carga de quem acerta tiro perto dele [vídeo Bren 5min14s a 5min33s]. Por isso o Bren manda ficar no círculo atirando, com o totem atrás de parede [vídeo Bren 5min35s a 5min46s]. O CryingMan diz que com ele a hipercarga enche rápido [vídeo CryingMan abril 0min09s]. Ele também põe o totem na frente para segurar tiros [vídeo CryingMan setembro 2min32s e 13min05s].

O Tripwire tem que ser apertado antes de o inimigo chegar na mina, e não quando ele já está em cima, por causa da espera [vídeo Bren 3min50s a 4min07s]. O Bren o usa como jogo de cabeça: deixa o inimigo esquecer das minas e explode quando ele passa [vídeo Bren 4min28s a 4min41s].

Os poderes de estrela, também confirmados [BrawlAPI; Kauê 29/11]:

- Circling Eagle: o Bo enxerga mais longe dentro do mato. O Bren diz que o time dele também enxerga [vídeo Bren 6min31s a 6min37s].
- Snare A Bear: as minas atordoam, em vez de empurrar.

As fontes concordam na montagem: Super Totem e Snare A Bear [vídeo Bren 10min44s; vídeo Bren montagens 26/11 5min02s; vídeo Fael 0min34s a 0min46s]. As engrenagens são a de dano e a de escudo [vídeo Bren 10min44s a 10min58s; vídeo Bren montagens 26/11 5min02s]. O Circling Eagle entra em mapa com muito mato [vídeo Bren 7min26s a 7min36s; vídeo Fael 0min48s a 0min56s]. O Bren cita Double Swoosh, Sneaky Fields, Undermine e Dueling Beetles.

A hipercarga, segundo o Bren, faz a super soltar cinco minas em vez de três, abertas um pouco mais, e dá velocidade, dano e escudo [vídeo Bren 9min16s a 9min35s]. O texto do jogo confirma as cinco minas e diz que as minas novas não substituem as que já estão no chão, então dá para ter mais de sete no mapa [Kauê 29/11, texto da hipercarga]. Na conta do Kauê, as três da super normal mais as cinco da hipercarga dão oito. O bobby põe o Bo entre os brawlers de hipercarga muito boa [vídeo bobby 39min26s]. Para o CryingMan, o tiro da hipercarga é quase impossível de desviar [vídeo CryingMan abril 0min06s].

O Bren descreve um buffy para cada acessório, poder e para a hipercarga [vídeo Bren 3min45s, 5min10s, 6min43s, 7min56s e 9min36s]. O da hipercarga dá uma flecha a mais no tiro. O texto do jogo diz que o tiro solta uma quarta flecha e que todas ganham alcance; o Bren falava em explosão maior, e o jogo não diz isso [Kauê 29/11, texto da hipercarga; vídeo Bren 9min36s]. O Kauê tem todos os buffies do Bo: o dos acessórios, o dos poderes e o da hipercarga [Kauê 29/11]. O SpenLC diz que, quando o Bo ganhou os buffies, perdeu a engrenagem de recarga, e que é por isso que ele caiu [vídeo SpenLC balanceamento 26/11 11min21s a 11min55s].

A opinião sobre a força dele divide. O CryingMan, em 15/09, diz que ele levou um buff grande de dano, joga como dano, e que ninguém o bane no Ranqueado [vídeo CryingMan setembro 0min03s a 0min29s]. O SpenLC, em 25/11, o põe no D: subestimado como counter, mas "fácil demais de counterar para um pro" [vídeo SpenLC tier 25/11 2min17s a 2min26s]. Em 26/11 ele pede buff na recarga, porque o Bo não é escolhido no jogo profissional [vídeo SpenLC balanceamento 26/11 12min05s]. O site o põe em 4º no Ranqueado [dados 26/11]. O SpenLC fala do nível profissional, e o site mede todas as ligas do Ranqueado. O Kauê joga de Bo no Pique-Gema e na Zona Estratégica e acha que joga bem com ele, sem ser o melhor [Kauê 29/11]. O jeito dele: ficar um pouco atrás, carregar a super, jogar as minas nos lugares certos e ir enchendo o mapa de minas.

## Ganha de, sofre contra

Os confrontos vêm de partidas de 09/11 a 25/11, sem peso por idade e sem correção de patch: a parte do Ranqueado da cópia de 26/11 foi coletada em 25/11 [dados 26/11]. O Bo não aparece em nenhum patch do `config.json`, então os confrontos não misturam versões dele.

Mesma conta da ficha do Edgar: confronto puro do Ranqueado, por modo, tirada a força geral do adversário. Entra quem passa de 5 pontos na média e em pelo menos metade dos modos. O Troféu é conferência fraca: em quantos modos o adversário está entre os cinco mais fortes do Bo, pelo número total [dados 26/11].

Ganha de:

| Adversário | Ranqueado, puro | Troféu |
| --- | --- | --- |
| R-T | +7,2 (1 de 1) | nenhum |

O Thunder Frogs saiu desta tabela. Ele não tem nota em nenhum mapa do Ranqueado, então a conta não tem a força geral dele para descontar, e o número dele era o total, não o puro [dados 26/11]. Por isso ele aparecia no topo de quase toda ficha.

O R-T entra com um modo só e fica no limite da regra. A Shelly dá +5,3 na média, mas passa de 5 em só 1 de 3 modos, e fica fora.

Sofre contra: nenhum adversário passa do corte. Os mais perto:

| Adversário | Ranqueado, puro | Troféu |
| --- | --- | --- |
| Mina | −4,5 (1 de 5 modos) | 2 modos |
| Chuck | −3,9 (1 de 3) | 2 modos |
| Janet | −3,6 (0 de 2) | 1 modo |
| Moe | −3,0 (0 de 3) | 1 modo |

O Fael diz que o perigo para o Bo é o assassino, que chega rápido e mata [vídeo Fael 1min35s a 1min51s e 9min35s a 9min42s]. Ele cita Mortis, Edgar, Lily, Shade, Buzz, Tick e Alli, e o Buster, que puxa [vídeo Fael 3min38s, 4min53s, 7min25s e 9min53s]. Mas o vídeo é de Combate Solo. Nos dados do Ranqueado, nenhum deles passa de −2,5 [dados 26/11]: Mortis −2,4; Alli −2,2; Shade −1,5; Edgar −0,8; Buzz −0,4; Lily +1,9; Tick +2,5.

O que mais dá trabalho para o Kauê de Bo é o time que vê o Bo e escolhe um assassino só para ir em cima dele, como o Edgar ou o Nori [Kauê 29/11]. Para ele, o Bo se defende mal sozinho, e um Edgar acaba com ele se ninguém ajudar. Os dados do Ranqueado não mostram isso: o Edgar dá −0,8 no puro, e o Nori dá +0,7, a favor do Bo [dados 26/11]. A conta mistura todas as ligas e todos os jeitos de jogar o Edgar, e o assassino que vem caçar o Bo de propósito pode se perder no meio.

O CryingMan diz que o Bo é um bom counter da Bea [vídeo CryingMan setembro 8min34s]; nos dados dá −0,7. Para ele, o Bull é um confronto perfeito [vídeo CryingMan abril 7min44s]; nos dados dá +2,0. O bobby põe o Bo entre os controles favoritos dele, que castigam os antitanques. Para ele, num um contra um puro, esses controles venceriam Lou, Crow, Otis e Chester umas três vezes em quatro, mas ele mesmo avisa que a partida não é um contra um [vídeo bobby 19min12s a 19min31s].

Quem parecia counter pelo número total, mas no confronto puro não é:

- Mr. P: puro −1,4, total −7,1. O Bo perde para ele porque o Mr. P é forte em geral.
- Bolt: puro −2,5, total −6,9. Mesmo caso.
- Edgar: puro −0,8, total −4,8. Mesmo caso.
- Chuck: puro −3,9, total −8,2. Perde um pouco no puro, mas a maior parte vem da força geral do Chuck.

## Onde brilha, onde sofre

No Ranqueado, a posição média dele na tier list, entre uns 108 brawlers [dados 26/11]: Pique-Gema 1,8; Zona Estratégica 11; Caça-Estrelas 21,3; Roubo 23; Fute-Brawl 25; Nocaute 40,5.

No Pique-Gema ele é o 1º no Gem Fort e o 2º no Double Swoosh, no Hard Rock Mine e no Undermine. Na Zona Estratégica é o 1º no Dueling Beetles e no Ring of Fire, e o 35º no Parallel Plays. O pior mapa é o Belle's Rock, no Nocaute, em 56º [dados 26/11].

Nenhum vídeo explica por que ele é tão bom no Pique-Gema. Para o Kauê, a força do Bo é o controle de área, e no Pique-Gema quem pega o Bo fica no meio [Kauê 29/11]. A super com o Snare A Bear atordoa: três minas no caminho deixam o outro time parado, e quem cai nelas morre. O Super Totem acelera a super e a hipercarga, e o Bo solta minas mais vezes. O Bren diz que o Super Totem rende em modo em que o time fica parado na mesma área [vídeo Bren 6min04s a 6min24s], e o Pique-Gema e a Zona Estratégica são assim. Três dos mapas de mato que o Bren cita para o Circling Eagle (Double Swoosh, Undermine e Dueling Beetles) estão entre os melhores dele. Não conferi se isso explica alguma coisa.

O Nocaute é o contrário do que as fontes dizem. O Bren recomenda o Snare A Bear justamente para Nocaute e Caça-Estrelas, em que uma morte pesa muito [vídeo Bren 8min47s a 9min01s]. O bobby diz que a hipercarga do Bo é boa no Nocaute [vídeo bobby 39min26s a 39min34s]. Nos dados, o Nocaute é o pior modo dele.

O Kauê vê três motivos [Kauê 29/11]. No Nocaute quem morre não volta, e o Bo depende da super para começar a jogar: se o time morre antes de ela carregar, ou se ele morre, a super não chega a contar. Ele também se defende mal contra assassino. E o tiro não é fácil de acertar com as três flechas, e mesmo acertando, o alvo com muita vida não morre. Num modo de matar, o Bo não tem a força de ir para cima e matar.

## Erro comum

Jogar a mina em cima do inimigo esperando dano na hora: a mina demora para explodir, e ele sai [vídeo Bren 2min26s a 2min41s]. O lugar é a rota por onde ele vai passar.

Apertar o Tripwire quando o inimigo já está em cima da mina, em vez de antes [vídeo Bren 3min50s a 4min07s]. Ficar parado no Super Totem sem atirar: ele só acelera a carga de quem acerta [vídeo Bren 5min29s a 5min35s].

A dica do outro lado: chegar rápido no Bo com assassino [vídeo Fael 9min35s].

## Perguntas para o Kauê

O Kauê respondeu as cinco perguntas em 29/11. Nenhuma ficou aberta.
