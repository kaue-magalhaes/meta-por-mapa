---
brawler: Gale
classe_oficial: controle             # [BrawlAPI] Controller
uso_real: controle que segura quem chega perto; anti-tanque e anti-assassino  # [dados 26/11; vídeo Gaebe top 109 46min47s; vídeo Matsh 17min02s]
alcance: médio para longo            # [atributos.json] acima da mediana dos 107, abaixo do quartil de cima
vida: média para alta                # [atributos.json] acima da mediana dos 108, abaixo do quartil de cima
como_chega: andando; um acessório dá velocidade a quem passa pelo tornado  # [BrawlAPI; vídeo CryingMan 0min54s a 1min03s]
escape: não conferido                # nenhuma fonte fala dele fugindo
quebra_parede: não conferido         # nenhuma das fontes fala disso
controle: a super empurra; com o Blustery Blow, atordoa quem bate na parede; o Twister empurra; o Freezing Snow deixa lento  # [BrawlAPI; vídeo SpenLC Plays 25min13s e 32min02s]
cura: nenhuma citada                 # [BrawlAPI]
conferida_em: 2026-11-26
patch: 2026-11-11                    # Maintenance - November 11, último no config.json; o Gale levou buff médio em 03/11 e nerf médio em 11/11
---

# Gale

Controle de alcance médio para longo, com vida um pouco acima da média. A super empurra o outro time para longe, e um acessório novo cria uma parede de vento que desvia os tiros do inimigo. No Ranqueado ele vai bem na Zona Estratégica, no Pique-Gema e no Fute-Brawl, e mal no Caça-Estrelas e no Nocaute. Ganha de tanque e de assassino, e não tem counter claro nos dados.

As marcas entre colchetes dizem de onde veio cada afirmação. `[dados 26/11]` é uma cópia do `dados.json` do site gerado em 26/11/2026: 6 modos do Ranqueado (24 mapas) e 17 modos do Troféu em que o Gale tem confrontos.

O Kauê ainda não falou do Gale. Esta ficha vem dos dados e de três vídeos, transcritos no PC com o faster-whisper e guardados em `~/.claude/spec/brawl-meta/ferramenta-meta/fichas/videos-gale/`:

- SpenLC Plays: "Gale's Buffies Are Pretty Good! 1 Game From Masters 3", de 04/11/2026, partidas de Ranqueado; ele joga de Gale em duas.
- CryingMan: "New Gale is Breaking The Game", de 06/11/2026, subindo de troféu com aleatórios. Começa explicando o acessório novo e os buffies.
- Matsh: "O GALE ficou FORTE DEMAIS com os NOVOS BUFFIES no RANQUEADO", publicado em 13/11/2026, em português, quatro partidas de Ranqueado.

O Matsh diz que está testando os brawlers que ganharam buffies [vídeo Matsh 8min28s], então o mais provável é que o vídeo dele tenha sido gravado antes do nerf de 11/11. Não conferi a data da gravação.

Os três têm o buff de 03/11. Nenhum vídeo próprio do Gale tem o nerf de 11/11; não achei vídeo de Gale gravado depois dele. Para o que o nerf mudou, a ficha usa três vídeos de balanceamento já transcritos, em `~/.claude/spec/brawl-meta/ferramenta-meta/videos-balanceamento/`. São o SpenLC "23 EMERGENCY Nerfs" (12/11), o Gaebe sobre a manutenção de 11/11 (20/11) e o top 109 do Gaebe (22/11). O faster-whisper escreve "Gail" no lugar de Gale.

## Como joga

O ataque são bolas de neve [BrawlAPI], e a recarga é muito rápida [atributos.json]. A super é um vento que empurra o outro time para trás. O SpenLC a usa para afastar quem chega perto [vídeo SpenLC Plays 25min13s e 32min02s]. O Gaebe resume: o Gale mantém todo mundo longe o tempo todo, e isso muda completamente os brawlers de curto alcance [vídeo Gaebe top 109 46min48s a 46min56s].

O acessório novo trocou a cama elástica (o Spring Ejector) [vídeo CryingMan 0min28s]. Ele põe no chão uma parede de vento por um tempo. Os tiros do inimigo que passam por ela são desviados para o lado [vídeo CryingMan 0min32s a 0min41s]. O CryingMan o compara a uma super. Com o buffy, o tiro do Gale e dos aliados que passa pela parede fica mais rápido [vídeo CryingMan 0min44s].

O Gaebe explica por que esse acessório pesa. Antes, o Gale não conseguia trocar tiro com os melhores controles, que têm mais alcance. Com a parede, consegue, e quase anula o controle de área da maioria dos brawlers [vídeo Gaebe balanceamento 15min09s a 15min25s; vídeo Gaebe top 109 46min57s a 47min06s]. O Matsh diz que o acessório é "desleal" de tão forte [vídeo Matsh 9min40s a 9min44s]. O SpenLC fala em ficar no meio da parede ao jogá-la, porque ela faz os tiros fazerem curva [vídeo SpenLC Plays 29min43s a 29min47s]. A transcrição desse trecho é confusa e não diz se o "meio" é o do Gale ou o do inimigo.

Os acessórios [BrawlAPI]:

- Spring Ejector: uma cama elástica que joga para o alto quem pisar, aliado ou inimigo.
- Twister: um tornado que empurra o inimigo que tentar passar.

A BrawlAPI está atrasada: ainda traz o Spring Ejector, que virou a parede de vento [vídeo CryingMan 0min28s]. O nome do acessório novo não aparece em nenhuma fonte. O Twister continua igual; com o buffy, quem passa pelo tornado ganha velocidade, e vale para o aliado também [vídeo CryingMan 0min54s a 1min03s].

A parede de vento é o acessório de quase todo jogo. O Matsh troca para o outro contra assassino e tanque [vídeo Matsh 8min53s a 8min57s]. O SpenLC fez o mesmo contra um time com Mortis e Edgar: foi de Twister [vídeo SpenLC Plays 21min37s a 21min39s].

Os poderes de estrela [BrawlAPI]:

- Blustery Blow: a super atordoa quem for empurrado contra a parede.
- Freezing Snow: as bolas de neve também deixam lento.

Com os buffies, o Blustery Blow dá dano a mais em quem bate na parede, e o Freezing Snow deixa mais lento quem está mais perto do Gale [vídeo CryingMan 1min05s a 1min24s]. O CryingMan acha o segundo bom contra tanque. O SpenLC usou os dois: Blustery Blow contra os dois assassinos, e depois o Freezing Snow, que ele achou "muito bom" na primeira vez que usou [vídeo SpenLC Plays 21min40s e 28min58s].

O Gale tem hipercarga, e as três fontes a usam. O SpenLC diz que o buffy da hipercarga é muito bom e dá muito dano [vídeo SpenLC 23 nerfs 9min51s a 9min54s]. Nenhuma fonte diz o que ela faz.

### O nerf de 11/11

As três mudanças de 11/11 foram todas na parede de vento [vídeo SpenLC 23 nerfs 7min27s a 7min51s; vídeo Gaebe balanceamento 15min27s a 15min48s]:

- Ela demora mais para recarregar.
- Desvia menos os tiros do inimigo.
- O tiro que passa por ela ganha menos velocidade.

As fontes divergem sobre o tamanho do estrago. O SpenLC acha que o nerf pesa, porque a parede era o que mantinha o Gale no topo [vídeo SpenLC 23 nerfs 7min58s a 8min02s]. Para ele, o Gale cai para o fim do S ou o topo do A [vídeo SpenLC 23 nerfs 10min05s]. O Gaebe acha que ele continua quase igual: a recarga é a única mudança que se sente, porque a parede continua tornando inviável trocar tiro com ele [vídeo Gaebe balanceamento 16min21s a 16min31s e 18min26s]. Em 22/11, o Gaebe põe o Gale em 3º lugar no top 109 do jogo [vídeo Gaebe top 109 46min40s a 46min47s].

### A força dele nos vídeos

O SpenLC acha o Gale superestimado desde os buffies. Em 04/11, depois de jogar com ele, achou que o Gale é mais fraco que o Lou e talvez que o Chester [vídeo SpenLC Plays 30min22s a 30min26s]. Em 12/11 disse que nunca teve muito problema contra o Gale, e que ele é forte só em mapa aberto [vídeo SpenLC 23 nerfs 8min07s a 8min13s]. Ele também acha que o Gale é fácil de counterar no draft, mas que vai bem no Troféu [vídeo SpenLC 23 nerfs 9min56s a 10min03s]. O CryingMan, no Troféu com aleatórios, o achou "insano" e não perdeu as primeiras partidas [vídeo CryingMan 2min16s e 5min13s].

## Ganha de, sofre contra

Os confrontos vêm de partidas de 09/11 a 25/11, sem peso por idade e sem correção de patch: a parte do Ranqueado da cópia de 26/11 foi coletada em 25/11 [dados 26/11]. O nerf de 11/11 cai dentro dessa janela: os dois primeiros dias são do Gale de antes, uns 12% dos dias. O buff de 03/11 fica fora. A partir de 07/12 a janela fica toda depois do nerf, e vale refazer a conta.

Mesma conta da ficha do Edgar: confronto puro do Ranqueado, por modo, tirada a força geral do adversário. Entra quem passa de 5 pontos na média e em pelo menos metade dos modos. O Troféu é conferência fraca: em quantos modos o adversário está entre os cinco mais fortes do Gale, pelo número total [dados 26/11].

Ganha de:

| Adversário | Ranqueado, puro | Troféu |
| --- | --- | --- |
| Bibi | +7,9 (4 de 4) | 1 modo |
| Jacky | +7,6 (2 de 2) | nenhum |
| Doug | +6,9 (4 de 5) | nenhum |
| Frank | +6,9 (3 de 3) | 1 modo |
| Clancy | +6,0 (2 de 3) | nenhum |
| Fang | +5,4 (2 de 3) | 1 modo |
| Edgar | +5,3 (4 de 6) | 5 modos |
| Shelly | +5,3 (2 de 3) | nenhum |
| Bolt | +5,1 (2 de 4) | 1 modo |

O Thunder Frogs saiu desta tabela. Ele não tem nota em nenhum mapa do Ranqueado, então a conta não tem a força geral dele para descontar, e o número dele era o total, não o puro [dados 26/11]. Por isso ele aparecia no topo de quase toda ficha.

O resto da lista bate com o que os vídeos dizem: quase todos chegam perto para bater. Bibi, Jacky, Frank e Shelly são tanques, e Fang e Edgar são assassinos [BrawlAPI]. O Matsh diz que o Gale serve para counterar brawler agressivo [vídeo Matsh 17min02s a 17min06s]. O SpenLC, contra Mortis e Edgar, disse que o Gale vai muito bem nesse confronto e que tem "duas formas de parar" o Edgar [vídeo SpenLC Plays 23min01s e 23min15s]. O Gaebe diz que usar o Buzz contra o Gale é uma das piores ideias possíveis [vídeo Gaebe top 109 10min09s]; nos dados, Buzz não passa do corte.

Sofre contra: nenhum adversário passa do corte. Os mais perto:

| Adversário | Ranqueado, puro | Troféu |
| --- | --- | --- |
| Sprout | −4,9 (2 de 5 modos) | 3 modos |
| Barley | −4,1 (0 de 4) | 3 modos |
| Sirius | −3,5 (1 de 6) | 1 modo |
| Meeple | −3,4 (0 de 5) | nenhum |

Sprout e Barley são arremessadores [BrawlAPI]. Nenhum vídeo fala deles contra o Gale, nem diz se a parede de vento desvia arremesso.

O SpenLC diz que o Gale tem counters no draft, mas não diz quais [vídeo SpenLC 23 nerfs 10min01s a 10min03s]. O CryingMan diz que o Buzz pode matá-lo [vídeo CryingMan 7min34s], o contrário do Gaebe.

## Onde brilha, onde sofre

No Ranqueado, a posição média dele na tier list, entre uns 108 brawlers [dados 26/11]: Pique-Gema 21,5; Zona Estratégica 22,3; Fute-Brawl 23; Roubo 33,5; Caça-Estrelas 51,5; Nocaute 53,3.

O melhor mapa é o Ring of Fire, na Zona Estratégica (5º), seguido do Center Stage, no Fute-Brawl (11º). Os piores são o Belle's Rock, no Nocaute (76º), e o Dry Season, no Caça-Estrelas (70º) [dados 26/11]. O Matsh joga de Gale nos dois melhores e diz que ele é muito bom no Center Stage [vídeo Matsh 0min25s e 8min41s a 9min01s].

Os vídeos não explicam o Caça-Estrelas e o Nocaute. O SpenLC diz o contrário dos dados: para ele, o Gale é forte em mapa aberto [vídeo SpenLC 23 nerfs 8min10s a 8min13s]. Ele jogou de Gale no Layer Cake, de Caça-Estrelas, e ganhou, mas disse que poderia ter ido de outro brawler [vídeo SpenLC Plays 30min36s a 30min42s]. Nos dados, o Gale é o 45º no Layer Cake.

No Roubo, o Matsh foi de Gale para segurar os tiros com a parede de vento contra um time de alcance médio para longo [vídeo Matsh 14min03s a 14min09s e 16min44s a 16min50s]. Ganhou, mas avisou para não copiar, porque o Gale não carrega a partida no Roubo; para ele, o Gale serve no Roubo para counterar brawler agressivo. O SpenLC também jogou um Roubo de Gale, defendendo o cofre [vídeo SpenLC Plays 31min47s a 31min56s].

## Erro comum

Usar a parede de vento contra time de assassino e tanque, onde o Twister rende mais [vídeo Matsh 8min53s a 8min57s; vídeo SpenLC Plays 21min37s].

No Roubo, escolher o Gale para atacar o cofre: o Matsh avisa que ele não carrega a partida ali [vídeo Matsh 16min50s a 17min02s].

A dica do outro lado: o SpenLC acha o Gale fácil de counterar no draft [vídeo SpenLC 23 nerfs 9min56s a 10min01s]. Os vídeos não dizem com quem.

## Perguntas para o Kauê

Quase todas dá para responder lendo o jogo ou no campo de treino.

1. Os acessórios no jogo são a parede de vento e o Twister, e os poderes de estrela são Blustery Blow e Freezing Snow? Qual é o nome da parede de vento? A BrawlAPI ainda traz o Spring Ejector.
2. O que diz o texto da hipercarga do Gale no jogo? Nenhuma fonte explica.
3. No campo de treino: a parede de vento desvia arremesso (Sprout, Barley), ou só tiro? Os dois são os que chegam mais perto de counter nos dados.
4. A super do Gale quebra parede? Nenhuma fonte fala disso.
5. Por que ele vai tão mal no Caça-Estrelas e no Nocaute? O SpenLC diz que o Gale é forte em mapa aberto, e os dados dizem o contrário. Você tem ideia?
6. No seu jogo, quem dá trabalho para o Gale? O SpenLC diz que ele tem counters, sem dizer quais.
7. O Buzz dá trabalho para o Gale? O CryingMan diz que sim; o Gaebe diz que é péssima ideia.
