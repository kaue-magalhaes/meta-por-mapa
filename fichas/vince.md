---
brawler: Vince
classe_oficial: dano                 # [BrawlAPI]
uso_real: dano de um contra um, jogado parado como um controle  # [vídeo SpenLC dicas 9min06s]
alcance: médio para longo            # [atributos.json] acima da mediana dos 107, abaixo do quartil de cima
vida: média                          # [atributos.json] um pouco abaixo da mediana dos 108
como_chega: andando                  # [BrawlAPI] nenhum acessório ou poder dá pulo ou corrida
escape: não                          # [vídeo SpenLC dicas 12min16s a 12min32s]
quebra_parede: não conferido; a super atravessa parede  # [vídeo Bren 3min09s; vídeo SpenLC dicas 10min48s]
controle: a super rouba munição e, no degrau mais alto, deixa lento; não empurra nem atordoa  # [vídeo Bren 3min43s e 5min14s; vídeo SpenLC dicas 11min26s]
cura: só com o Bug Bandage, ao pegar lagarta  # [BrawlAPI; vídeo Bren 9min21s]
conferida_em: 2026-11-26
patch: 2026-11-11                    # Maintenance - November 11, último no config.json; o Vince levou buff médio em 03/11 e nerf pequeno em 11/11
---

# Vince

Brawler de dano de alcance médio que fica mais forte com o tempo. Lagartas nascem perto dele, cada lagarta que ele pega vira uma mariposa na coleção, e a coleção deixa a super mais forte. O tiro normal não cresce sozinho, mas contra quem a super marcou ele cresce a cada mariposa, sem teto que o Kauê tenha achado no treino. Morrer tira metade da coleção, então ele joga parado e com cuidado. No Ranqueado é dos melhores no Caça-Estrelas e no Nocaute, e dos piores no Roubo. Não tem counter claro nos dados.

As marcas entre colchetes dizem de onde veio cada afirmação. `[dados 25/11]` é o `dados.json` do site gerado em 25/11/2026: 6 modos do Ranqueado (24 mapas) e 17 modos do Troféu em que o Vince tem confrontos.

O Kauê não tem o Vince no nível máximo e quase não joga com ele [Kauê 25/11]. Por isso esta ficha vem quase toda de quatro vídeos, transcritos em `~/.claude/spec/brawl-meta/ferramenta-meta/fichas/videos-vince/`:

- SpenLC dicas: "10 Tips To Play Vince Like A Pro!", de 25/10/2026, legenda automática do YouTube.
- Bren: "The Only Vince Guide You'll Ever Need!", de 23/10/2026.
- CryingMan: "Vince is The Best Brawler", de 22/10/2026, subindo de troféu com aleatórios.
- SpenLC Plays: "Is Vince The Best Brawler?!", de 09/11/2026, partidas de Ranqueado.

Os três de outubro são de antes do buff de 03/11, e o SpenLC dicas é de antes de o Vince entrar no Ranqueado [vídeo SpenLC dicas 2min12s]. O de 09/11 já tem o buff. Nenhum tem o nerf de 11/11. Os três últimos foram transcritos no PC com o faster-whisper, que erra nome próprio (escreve "Vins", "Vintz").

## Como joga

Lagartas nascem perto do Vince de tempos em tempos, até um limite no chão [vídeo Bren 0min11s]. Ele pega uma lagarta passando por cima dela ou atirando nela, e ela vira uma mariposa na coleção dele [vídeo Bren 0min20s]. Ao morrer, ele perde metade da coleção [vídeo Bren 0min25s; vídeo SpenLC dicas 0min59s].

O ataque é um tiro único de café, de alcance médio para longo, que a parede segura [vídeo Bren 1min37s e 2min12s]. Por isso o Bren manda atirar em corredor estreito e usar o Vince para terminar quem já está fraco.

As fontes divergiam sobre o ataque crescer com a coleção. O Bren dizia que cada mariposa aumenta o dano do tiro [vídeo Bren 1min54s], e o SpenLC dizia que só a super fica mais forte [vídeo SpenLC dicas 0min52s]. O Kauê testou no campo de treino, e os dois têm parte da razão [Kauê 26/11]. Com uma das três barras da coleção cheia, o tiro em quem não está marcado dá o mesmo dano do começo. O tiro em quem a super marcou dá bem mais, e esse a mais cresce a cada mariposa coletada.

A super atravessa brawler e parede [vídeo Bren 3min09s]. Quem é acertado fica marcado por alguns segundos e toma mais dano dos tiros seguintes do Vince, tanto mais quanto maior a coleção [vídeo Bren 3min20s]. O SpenLC compara com a marca do R-T ou a super da Belle, só que vale para o próprio Vince [vídeo SpenLC dicas 10min16s].

O Kauê confirmou a marca no treino e foi juntando mariposas para ver até onde ela vai [Kauê 26/11]. O dano no marcado subiu a cada mariposa, sem parar, até a coleção não crescer mais: as lagartas pararam de nascer, e pegar uma não somava. No fim, um tiro só no marcado dava várias vezes o dano do tiro comum. Para ele, é daí que vem a força do Vince. Ele acha que, numa partida normal, a coleção não chega tão longe. A marca dura pouco: quando sai, o tiro volta ao dano normal.

A super cresce em degraus conforme a coleção [vídeo Bren 3min39s a 5min43s]:

- No primeiro degrau, um projétil.
- No segundo, três projéteis abertos, e cada acerto rouba uma munição do inimigo.
- No terceiro, cinco projéteis, e o acerto pula para um inimigo próximo.
- No último, os projéteis ficam mais juntos e deixam o inimigo lento.

O SpenLC diz que chegar ao degrau do meio já basta para pesar na partida; o último é raro, porque uma morte derruba a coleção [vídeo SpenLC dicas 6min19s a 7min36s]. O CryingMan pensa diferente: com a coleção cheia, o Vince fica "imparável" e a super é impossível de desviar [vídeo CryingMan 10min16s e 17min47s].

Os acessórios [BrawlAPI]:

- Hot Coffee: joga um capuccino que explode e dá dano.
- Metamothosis: transforma todas as lagartas próximas em mariposas e dá uma mariposa a mais por lagarta.

O Kauê leu os dois no jogo, e batem com a BrawlAPI [Kauê 26/11]. Os poderes de estrela ele não conferiu.

O Hot Coffee passa por cima da parede, não gasta munição e serve para terminar quem fugiu atrás da parede [vídeo Bren 5min47s a 7min00s]. Em 25/10, o SpenLC viu que ele carrega a super, e achou que era um defeito do jogo [vídeo SpenLC dicas 5min05s a 5min16s]. Não conferi se continua assim.

Sobre o Metamothosis, o Bren manda esperar o chão encher de lagartas antes de usar [vídeo Bren 7min09s]. O SpenLC acha que vale usar com duas ou três, porque o acessório recarrega rápido [vídeo SpenLC dicas 7min59s a 8min17s].

Os poderes de estrela [BrawlAPI]:

- Come To Papa: as lagartas vão andando até o Vince. Poupa a munição que ele gastaria atirando nelas [vídeo SpenLC Plays 9min06s a 9min18s]. A desvantagem é que as lagartas entregam onde ele está escondido [vídeo Bren 8min56s].
- Bug Bandage: pegar lagarta cura o Vince. Combina com o Metamothosis, que pega várias de uma vez [vídeo Bren 9min31s].

Não há acordo sobre a melhor combinação. O SpenLC usava Hot Coffee e Come To Papa [vídeo SpenLC dicas 3min24s]. O CryingMan diz que a melhor é Metamothosis e Bug Bandage [vídeo CryingMan 10min41s a 10min54s]. Em 09/11, no Ranqueado, o SpenLC foi de Metamothosis e Come To Papa [vídeo SpenLC Plays 9min30s].

O Vince tem hipercarga; um aliado do SpenLC a usa no vídeo de 09/11 [vídeo SpenLC Plays 4min35s e 4min47s]. Nenhuma das quatro fontes diz o que ela faz. O Kauê a usou no treino: as lagartas continuaram nascendo, e o dano no marcado subiu [Kauê 26/11]. Como a coleção também crescia na mesma hora, não dá para dizer quanto da subida veio da hipercarga.

O jeito de jogar é o contrário do Surge e do Clancy, que também crescem durante a partida [vídeo SpenLC dicas 0min35s a 1min48s]. Com eles, o jogador avança atrás de abate. Com o Vince, o risco tem que ser quase zero: ele cresce devagar e não pode morrer. O SpenLC o descreve como dano de um contra um que joga como um controle, até a coleção crescer [vídeo SpenLC dicas 9min06s]. Quando alguém chega perto, primeiro a super, depois o tiro, porque a marca aumenta o dano [vídeo SpenLC dicas 10min24s a 10min36s].

A opinião sobre a força dele mudou com o buff. Em 25/10, o SpenLC o achava mediano, entre B baixo e C alto, e previa que seria só médio no Ranqueado [vídeo SpenLC dicas 13min03s a 13min13s]. O CryingMan, em 22/10, já o chamava de um dos melhores do jogo [vídeo CryingMan 12min31s]. Em 09/11, depois do buff, o SpenLC diz que ele é "muito forte" [vídeo SpenLC Plays 1min34s]. O Kauê confirma que o Vince está bem forte [Kauê 25/11].

## Ganha de, sofre contra

Os confrontos vêm de partidas de 09/11 a 25/11, sem peso por idade e sem correção de patch. O nerf de 11/11 cai dentro dessa janela: os dois primeiros dias são do Vince de antes, uns 12% dos dias. O buff de 03/11 fica fora. A partir de 07/12 a janela fica toda depois do nerf, e vale refazer a conta.

Mesma conta da ficha do Edgar: confronto puro do Ranqueado, por modo, tirada a força geral do adversário. Entra quem passa de 5 pontos na média e em pelo menos metade dos modos. O Troféu é conferência fraca: em quantos modos o adversário está entre os cinco mais fortes do Vince, pelo número total [dados 25/11].

Ganha de:

| Adversário | Ranqueado, puro | Troféu |
| --- | --- | --- |
| Shelly | +9,4 (3 de 3 modos) | 2 modos |
| Bibi | +7,4 (5 de 6) | 2 modos |
| Glowy | +7,0 (4 de 4) | 1 modo |
| Jessie | +6,1 (2 de 4) | 1 modo |
| Dynamike | +5,8 (4 de 6) | 2 modos |
| Draco | +5,7 (2 de 3) | nenhum |
| Jacky | +5,5 (1 de 1) | nenhum |
| Poco | +5,3 (2 de 4) | 3 modos |
| Crow | +5,2 (3 de 6) | 5 modos |

O Thunder Frogs saiu desta tabela. Ele não tem nota em nenhum mapa do Ranqueado, então a conta não tem a força geral dele para descontar, e o número dele era o total, não o puro [dados 26/11]. Por isso ele aparecia no topo de quase toda ficha.

O SpenLC diz que o melhor confronto do Vince é contra tanque: ele tem mais alcance, carrega a super em cima do tanque e ganha o um contra um [vídeo SpenLC dicas 11min16s a 11min26s]. Bibi, Draco e Jacky são tanques [BrawlAPI] e confirmam. Mas Bull, El Primo e Rosa ficam perto de zero no confronto puro [dados 25/11], então não é todo tanque.

O Crow é assassino [BrawlAPI], e as fontes dizem que assassino é a fraqueza do Vince (ver abaixo). Mesmo assim ele aparece entre os que o Vince vence, e no Troféu em 5 modos.

Jessie, Draco, Jacky e Poco entram com poucos modos e ficam no limite da regra.

Sofre contra: nenhum adversário passa do corte. Os mais perto:

| Adversário | Ranqueado, puro | Troféu |
| --- | --- | --- |
| Ziggy | −3,3 (0 de 4 modos) | nenhum |
| Sprout | −3,2 (0 de 5) | 2 modos |
| Ash | −3,1 (1 de 4) | 6 modos |
| Gigi | −2,7 (0 de 6) | nenhum |

As fontes apontam dois tipos de counter. O primeiro é o assassino, que chega na cara do Vince, e ele não tem como fugir nem empurrar [vídeo SpenLC dicas 11min37s a 12min32s; vídeo CryingMan 15min31s]. O segundo é o time que avança junto ou que invoca bicho, como Ruffs, Squeak, Nita e Spike, e principalmente com o Vince abaixo do degrau do meio [vídeo SpenLC dicas 11min45s a 12min13s]. Nos dados de agora, nenhum dos citados passa de −2 no confronto puro. A Gigi, que é assassina [BrawlAPI], é a que chega mais perto.

Quem parecia counter pelo número total, mas no confronto puro não é:

- Mr. P: puro −0,8, total −6,2. O Vince perde para ele porque o Mr. P é forte em geral.
- Edgar: puro −1,9, total −5,7. Mesmo caso.
- Bolt: puro −1,4, total −5,5. Mesmo caso.
- Ash: puro −3,1, total −6,7. Perde um pouco no puro, mas a maior parte vem da força geral do Ash.

## Onde brilha, onde sofre

No Ranqueado, a posição média dele na tier list, entre uns 108 brawlers [dados 25/11]: Caça-Estrelas 6,3; Nocaute 9,3; Fute-Brawl 31,8; Pique-Gema 32; Zona Estratégica 33; Roubo 72.

Isso bate com o SpenLC, que diz que os melhores modos dele são Nocaute, Caça-Estrelas e Duelo [vídeo SpenLC dicas 2min01s]. O motivo é o mesmo do jeito de jogar: nesses modos o time fica parado, e ficar parado é o que deixa o Vince juntar lagarta sem morrer [vídeo SpenLC dicas 2min24s a 2min31s]. No Nocaute, com parede no mapa, ele espera atrás da parede até a coleção crescer, e no fim da rodada solta a super através da parede [vídeo SpenLC dicas 2min33s a 2min56s]. O CryingMan mostra outro motivo no Nocaute: a coleção passa de uma rodada para a outra sem zerar [vídeo CryingMan 6min02s].

O CryingMan diz que, quanto mais o outro time joga parado, mais o Vince cresce e pior para eles [vídeo CryingMan 12min53s a 13min02s].

O Roubo é o pior modo dele, e o SpenLC mostra por quê. Em 09/11, no Ranqueado, ele perdeu uma partida de Roubo jogando de Vince, e disse que já era a segunda tentativa naquele mapa sem dar certo [vídeo SpenLC Plays 13min09s a 13min40s]. Para ele, o Vince não defende bem o cofre e não tem dano para atacar: o outro time pode simplesmente ignorá-lo, e ele não consegue fazer nada. O SpenLC acha que ele pode funcionar num mapa de Roubo em que dá para segurar o meio. O CryingMan, subindo troféu com aleatórios, foi bem no Roubo [vídeo CryingMan 8min43s], mas é um nível de jogo bem mais baixo.

## Erro comum

Jogar de Vince como se joga de Surge ou Clancy, avançando atrás de abate [vídeo SpenLC dicas 0min35s a 1min48s]. Uma morte tira metade da coleção e trava o Vince por um bom tempo, porque com coleção pequena ele é fraco [vídeo SpenLC dicas 9min35s a 9min46s].

Atirar antes da super quando alguém chega perto: a super primeiro marca o inimigo, e o tiro depois dá mais dano [vídeo SpenLC dicas 10min24s a 10min36s]. Gastar munição atirando em lagarta [vídeo CryingMan 2min35s; vídeo SpenLC Plays 9min11s].

A dica do outro lado: no Roubo, ignorar o Vince e ir para o cofre [vídeo SpenLC Plays 13min35s]. Contra ele, assassino e time que avança junto [vídeo SpenLC dicas 11min37s].

## Perguntas para o Kauê

Ficam para quando você quiser abrir o jogo; nenhuma pede partida com o Vince.

1. Os poderes de estrela no jogo são Come To Papa e Bug Bandage? Os acessórios você já conferiu em 26/11; a BrawlAPI está atrasada (a do Lou trazia um acessório que já mudou).
