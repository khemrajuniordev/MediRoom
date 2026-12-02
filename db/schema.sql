DROP TABLE IF EXISTS reservas;
DROP TABLE IF EXISTS recursos_hospitalares;

CREATE TABLE recursos_hospitalares (
id SERIAL PRIMARY KEY,
nome VARCHAR(120) NOT NULL,
patrimonio VARCHAR(50) NOT NULL UNIQUE,
tipo VARCHAR(20) NOT NULL CHECK(tipo IN ('SALA', 'EQUIPAMENTO')),
disponivel BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE reservas (
id SERIAL PRIMARY KEY,
recurso_id INTEGER NOT NULL REFERENCES recursos_hospitalares(id),
responsavel VARCHAR(120) NOT NULL, 
procedimento VARCHAR(160) NOT NULL,
data_retirada TIMESTAMP NOT NULL DEFAULT now(),
data_devolucao TIMESTAMP NULL
);

CREATE UNIQUE INDEX protecao_de_reserva
  ON reservas (recurso_id)
  WHERE data_devolucao IS NULL;
