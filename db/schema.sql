CREATE TABLE IF NOT EXISTS recursos_hospitalares (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  patrimonio VARCHAR(50) NOT NULL UNIQUE,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('SALA', 'EQUIPAMENTO')),
  disponivel BOOLEAN NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS reservas (
  id SERIAL PRIMARY KEY,
  recurso_id INTEGER NOT NULL REFERENCES recursos_hospitalares(id),
  responsavel VARCHAR(120) NOT NULL,
  procedimento VARCHAR(160) NOT NULL,
  data_retirada TIMESTAMP NOT NULL DEFAULT now(),
  data_devolucao TIMESTAMP NULL
);

CREATE UNIQUE INDEX IF NOT EXISTS protecao_de_reserva
  ON reservas (recurso_id)
  WHERE data_devolucao IS NULL;

CREATE TABLE IF NOT EXISTS usuarios (
  id BIGSERIAL PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  email VARCHAR(254) NOT NULL UNIQUE,
  perfil VARCHAR(16) NOT NULL CHECK (perfil IN ('TI', 'ENFERMEIRA', 'MEDICO')),
  senha_hash TEXT NOT NULL,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sessoes (
  token_hash CHAR(64) PRIMARY KEY,
  usuario_id BIGINT NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  expira_em TIMESTAMPTZ NOT NULL,
  criada_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS sessoes_expira_em_idx ON sessoes (expira_em);

-- No Supabase, a API automática (PostgREST) expõe o schema public.
-- Com RLS ligado e sem políticas, essa API não lê nem grava nenhuma linha.
-- O MediRoom conecta como dono das tabelas (postgres) e não é afetado.
ALTER TABLE recursos_hospitalares ENABLE ROW LEVEL SECURITY;
ALTER TABLE reservas ENABLE ROW LEVEL SECURITY;
ALTER TABLE usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessoes ENABLE ROW LEVEL SECURITY;
