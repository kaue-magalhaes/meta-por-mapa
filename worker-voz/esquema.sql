-- O banco da voz (D1). Só texto: nunca som, nome de jogador, tag ou IP.
CREATE TABLE IF NOT EXISTS lotes (
  id INTEGER PRIMARY KEY,
  recebido_em TEXT NOT NULL,
  partida TEXT NOT NULL,   -- código sorteado, novo a cada partida
  versao TEXT NOT NULL,
  mapa TEXT NOT NULL,
  eventos TEXT NOT NULL    -- JSON
);
CREATE INDEX IF NOT EXISTS lotes_recebido_em ON lotes (recebido_em);
-- O gasto de cada dia UTC: é a trava do limite grátis.
CREATE TABLE IF NOT EXISTS uso (dia TEXT PRIMARY KEY, segundos INTEGER NOT NULL DEFAULT 0, bytes INTEGER NOT NULL DEFAULT 0);
CREATE TABLE IF NOT EXISTS ajustes (chave TEXT PRIMARY KEY, valor INTEGER NOT NULL);
-- 0 pausa a voz na hora, sem deploy. Rodar este arquivo de novo não religa.
INSERT OR IGNORE INTO ajustes (chave, valor) VALUES ('ligada', 1);
