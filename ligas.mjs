// As ligas do ranqueado que o site mostra, da mais baixa à mais alta. A faixa é a do Brawl
// Time Ninja: 1 a 3 Bronze, 4 a 6 Prata, 7 a 9 Ouro, 10 a 12 Diamante, 13 a 15 Mítico, 16 a
// 18 Lendário, 19 a 21 Mestre e 22 Pro. ate é a primeira faixa que já não é da liga; null
// quer dizer que ela vai até o Pro. Bronze e Prata vão juntas porque o Bronze tem poucas
// partidas, e o Mestre fica no Lendário+ pelo mesmo motivo.
// fundo é a liga que apoia a cascata nos mapas com pouco dado: a de baixo, e o Ouro para
// Bronze e Prata, que não têm liga abaixo.
// Cada liga mostra só a lista dela: em 30/12/2026, prevendo as partidas de 21/12 em diante,
// ela errou de 87% a 95% menos que a do Lendário+ nas quatro de baixo. No Mítico, a média
// com o Lendário+ errou quase três vezes mais que a lista própria (2026-12-30-resultado-teste-ligas.md).
export const LIGAS = [
  { id: 'bronze-prata', nome: 'Bronze e Prata', faixa: 1, ate: 7, fundo: 'ouro' },
  { id: 'ouro', nome: 'Ouro', faixa: 7, ate: 10, fundo: 'bronze-prata' },
  { id: 'diamante', nome: 'Diamante', faixa: 10, ate: 13, fundo: 'ouro' },
  { id: 'mitico', nome: 'Mítico', faixa: 13, ate: 16, fundo: 'diamante' },
  { id: 'lendario', nome: 'Lendário+', faixa: 16, ate: null, fundo: 'mitico' },
];
