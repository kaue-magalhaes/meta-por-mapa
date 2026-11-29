---
brawler: Edgar
classe_oficial: assassino            # [BrawlAPI]
uso_real: criador de espaço          # [vídeo bobby 9min29s]; a PL Prodigy o chama de "dano no Roubo"
alcance: curto                       # [atributos.json] um dos menores do jogo
vida: média                          # [atributos.json] perto da mediana dos 108; [Kauê 25/11] não é frágil, mas não aguenta pular de qualquer jeito
como_chega: pulo por cima de parede, com a super e com o Let's Fly  # [guias: GameWith, Snappick; Kauê 25/11]
escape: sim, a super e o Let's Fly, mirando numa parede  # [Pinkcrow, Snappick, BrawlAPI; Kauê 25/11]
quebra_parede: não                   # [vídeo bobby 12min22s]
controle: nenhum                     # [BrawlAPI, guias]
cura: própria                        # [guias; BrawlAPI no Fisticuffs]
conferida_em: 2026-11-25
patch: 2026-11-11                    # Maintenance - November 11, último no config.json; o Edgar não mudou nos três últimos
---

# Edgar

Assassino de alcance curto que pula por cima da parede para cair em cima de quem está sozinho. A super carrega sozinha com o tempo, então ele sempre volta a ameaçar. Ganha de lançador e de brawler frágil que fica atrás; sofre contra quem segura a chegada dele.

As marcas entre colchetes dizem de onde veio cada afirmação. `[dados 24/11]` é o `dados.json` do site em 24/11/2026: 6 modos do Ranqueado (24 mapas) e 18 modos do Troféu em que o Edgar tem confrontos.

## Como joga

O ataque são dois socos rápidos, de alcance muito curto, e cada soco que acerta cura o Edgar com parte do dano [guias: GameWith, Pinkcrow, BrawlHub]. Ele precisa estar colado no alvo para fazer qualquer coisa.

A super é um pulo que passa por cima de parede e de obstáculo, e dá velocidade por alguns segundos depois que ele cai [GameWith]. Ela carrega sozinha com o tempo, sem precisar acertar ninguém [GameWith, BrawlHub, Snappick]. É isso que dá medo no outro time: o CryingMan, jogando contra ele, passa a partida conferindo se a super do Edgar está perto de carregar [vídeo CryingMan 11min09s].

Os acessórios [BrawlAPI]:

- Let's Fly: o cachecol agarra o brawler mais próximo e o Edgar pula para trás dele. Também puxa o Edgar na direção de uma parede, o que serve de fuga.
- Hardcore: um escudo que segura uma quantidade de dano e enfraquece com o tempo.

O "mais próximo" do Let's Fly vale no disparo automático. Dá para mirar numa parede ou em outro brawler, como uma super pequena, e por isso ele serve tanto para atacar quanto para fugir [Kauê 25/11]. É como se ele jogasse o cachecol: precisa prender num brawler ou numa parede, e lançado no vazio ele não pula [Kauê 25/11].

Os poderes de estrela [BrawlAPI]:

- Hard Landing: a super e o Let's Fly dão dano em quem está perto quando ele cai, e mais dano em quem leva o pulo em cheio.
- Fisticuffs: o Edgar cura mais com o dano que dá.

A hipercarga aumenta velocidade, dano e escudo por alguns segundos [GameWith, de 06/2025, não conferido em fonte mais nova].

A força dele não é a cura, é o dano em pouco tempo e a agilidade: dois pulos (acessório e super) e uma super que carrega sozinha [Kauê 25/11]. A jogada mais comum usa os dois pulos. O primeiro, com o Let's Fly, é isca: o inimigo se desespera e gasta a munição atirando nele. Logo depois vem o segundo, com a super, e o Edgar cai em cima de quem ficou sem bala, bate, e recupera a vida [Kauê 25/11].

O bobby põe o Edgar na turma dos "criadores de espaço": brawlers que fecham a distância com pulo, corrida ou teleporte e por isso impedem o outro time de escolher atirador, lançador ou brawler de pouco dano [vídeo bobby 11min56s]. Segundo ele, quase sempre são precisos dois inimigos para matar um desses, e quem é pego sozinho por eles morre [vídeo bobby 12min11s].

## Ganha de, sofre contra

O número aqui é o confronto puro: quanto o Edgar ganha ou perde contra aquele adversário, tirada a força geral do adversário no mapa. O número que a página mostra soma as duas coisas, e por isso contra um brawler muito forte todo mundo parece sofrer. O `calculo.mjs` separa as duas partes no `confrontosEmCascata`; o confronto puro é o efeito da `tabela` somado à `forca` do adversário no mesmo mapa.

A conta é por modo, e não por mapa, porque no Ranqueado o número de cada mapa é puxado para o do modo e, com poucas partidas no mapa, é quase todo do modo. O Troféu não guarda a força de cada brawler, então lá não dá para separar as duas partes. Ele fica como conferência fraca: em quantos modos o adversário está entre os cinco mais fortes do Edgar, pelo número total.

Entra quem tem confronto puro médio além de 5 pontos e passa disso em pelo menos metade dos modos do Ranqueado [dados 24/11].

Ganha de:

| Adversário | Ranqueado, puro | Troféu |
| --- | --- | --- |
| Ziggy | +8,4 (4 de 4) | 2 modos |
| Sprout | +7,8 (5 de 5) | 2 modos |
| Barley | +7,0 (5 de 5) | 2 modos |
| Frank | +6,5 (6 de 6) | 1 modo |
| Larry & Lawrie | +6,5 (5 de 5) | nenhum |
| Grom | +6,3 (4 de 5) | 7 modos |
| Dynamike | +5,9 (5 de 6) | 3 modos |
| Meg | +5,9 (5 de 5) | 4 modos |

O Thunder Frogs saiu desta tabela. Ele não tem nota em nenhum mapa do Ranqueado, então a conta não tem a força geral dele para descontar, e o número dele era o total, não o puro [dados 26/11]. Por isso ele aparecia no topo de quase toda ficha.

Sprout, Barley, Larry & Lawrie, Grom e Dynamike são lançadores [BrawlAPI]. Isso bate com o bobby: lançador precisa de distância, e o Edgar tira a distância pulando a parede [vídeo bobby 11min56s]. O Kauê resume do mesmo jeito: ele é bom contra os brawlers frágeis [Kauê 25/11]. Frank e Meg são tanques [BrawlAPI], o que foge da regra.

O lançador não está perdido, mas depende de habilidade [Kauê 25/11]. Enquanto o Edgar o ignora, ele vai minando a vida dele, e o Edgar chega já fraco. O Dynamike tem um acessório que paralisa: jogado no ponto onde o Edgar vai cair, na hora certa, prende o Edgar e o Dynamike mata. O Grom não tem defesa; se o Edgar pula nele e ninguém ajuda, ele morre. O acessório de três tiros do Grom às vezes leva o Edgar junto, mas conta com sorte. Para o jogador comum, o lançador sofre.

A Meg tem pouco dano fora do robô, e dá para desviar dos tiros dela [Kauê 25/11]. A super dela tira uma espada grande que dá muito dano, mas demora a sair. Destruído o robô, ela fica sozinha no mapa e é muito frágil; o Edgar mata rápido [Kauê 25/11].

Sofre contra:

| Adversário | Ranqueado, puro | Troféu |
| --- | --- | --- |
| R-T | −8,0 (6 de 6 modos) | 6 modos |
| Maisie | −6,2 (5 de 6) | nenhum |
| Berry | −5,6 (4 de 6) | 1 modo |
| Hank | −4,9 (3 de 5), perto do corte | 5 modos |

O R-T atira de longe, e o tiro marca o alvo: os próximos tiros dão mais dano [Kauê 25/11]. A super o transforma: ele deixa uma torreta, anda mais rápido, e o ataque passa a ser uma área de muito dano ao redor dele. A torreta também dá dano quando ele ataca, então em cima dela o dano dobra. Pular num R-T com a super pronta é suicídio: uma ou duas pancadas e o Edgar some. Ele ainda pode voltar à torreta e recuperar um pouco de vida.

O Hank ataca com uma bolha que dá muito dano e alcança o Edgar de longe [Kauê 25/11]. A super atira para todos os lados e recupera quase toda a vida dele, então ele a guarda para quando está quase morrendo. Como no R-T, pular num Hank com a super pronta mata o Edgar na hora.

A Berry vai mal contra quase todo mundo, mas contra o Edgar vai bem: pelo número total da página, ela nem aparece como problema (+1,0). Por que Maisie e Berry ganham dele ainda não tem fonte.

Quem parecia counter pelo número total, mas no confronto puro fica abaixo do corte:

- Rosa: puro −3,2, total −6,5. O Edgar perde para ela, mas principalmente porque ela é forte em geral. Na troca de socos ela aguenta mais e mata o Edgar primeiro [Kauê 25/11].
- Lou: puro −3,9. O ataque normal dele congela, e é de longe; quando o Edgar pula, já chega congelado e morre para o time inteiro. O Edgar só ganha se cair no Lou sem gelo acumulado, e quem joga de Lou sabe disso e joga seguro [Kauê 25/11].
- Angelo: puro −3,4, em só 3 modos com partidas suficientes. O Angelo também pula [vídeo bobby 23min31s], e o CryingMan, com um Angelo no time contra Mandy, Piper e Edgar, diz que não existe confronto mais fácil para o Angelo [vídeo CryingMan 10min37s e 12min26s].
- Shelly: puro −2,9. A super dela deixa lento e isso trava o Edgar [Snappick; Kauê 24/11].

Duas versões anteriores desta ficha usaram contas que inflavam os counters: a primeira contava mapas, a segunda usava o número total. A Pearl saiu na segunda; a Rosa e o Lou saíram nesta.

Os guias da internet citam outros counters, e quase nenhum se repete entre eles (ver `~/.claude/spec/brawl-meta/ferramenta-meta/fichas/2026-11-24-pesquisa-formato.md`). R-T e Maisie aparecem tanto nos guias quanto nos dados.

## Onde brilha, onde sofre

No Ranqueado ele está entre os primeiros da tier list em todos os modos. A posição média dele por modo, entre uns 108 brawlers [dados 24/11]: Fute-Brawl 2,8; Nocaute 3,3; Pique-Gema 4,8; Roubo 8,3; Caça-Estrelas 9,8; Zona Estratégica 15.

Os guias concordam que ele precisa de parede e moita para chegar perto sem ser visto, e que mapa aberto o deixa exposto [Pinkcrow]. A pior posição na Zona Estratégica combina com isso, mas não conferi o desenho dos mapas.

Em mapa aberto, o atirador tem vantagem [Kauê 25/11]. O pulo tem distância máxima; quem fica de olho no Edgar e mantém essa distância vê ele chegando e acerta antes. O Edgar, por sua vez, fica escondido esperando a super carregar.

## Erro comum

Pular assim que a super carrega, ou pular sozinho em cima de vários inimigos [PL Prodigy, Pinkcrow]. Sem tempo de bater, ele não cura e morre. Pular em R-T ou Hank com a super pronta é o mesmo erro [Kauê 25/11].

O outro time sabe disso e prepara a isca. No vídeo do CryingMan, ele fica a um tiro da super de propósito para atrair o pulo do Edgar, e depois comemora a isca. Diz que ajudou o Edgar não saber que ele já tinha a super [vídeo CryingMan 12min03s a 12min26s].

## Perguntas para o Kauê

1. Por que Maisie e Berry ganham do Edgar? No confronto puro, as duas são counters dele; a Berry até vai mal contra quase todo mundo.
2. Por que o Edgar ganha do Frank? É tanque, e foge da regra de que o Edgar ganha de quem é frágil.
