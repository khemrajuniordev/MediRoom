INSERT INTO recursos_hospitalares (nome, patrimonio, tipo, disponivel) VALUES
  ('Sala Cirúrgica 1',   'SALA-001', 'SALA',        true),
  ('Sala Cirúrgica 2',   'SALA-002', 'SALA',        true),
  ('Desfibrilador A',    'EQP-001',  'EQUIPAMENTO', true),
  ('Ultrassom Portátil', 'EQP-002',  'EQUIPAMENTO', false)
ON CONFLICT (patrimonio) DO NOTHING;


INSERT INTO reservas (recurso_id, responsavel, procedimento, data_retirada, data_devolucao)
SELECT id, 'Equipe Enfermagem 1', 'Desfibrilação de teste',
       now() - interval '3 hours', now() - interval '2 hours'
FROM recursos_hospitalares
WHERE patrimonio = 'EQP-001'
  AND NOT EXISTS (
    SELECT 1 FROM reservas
    WHERE recurso_id = recursos_hospitalares.id
      AND responsavel = 'Equipe Enfermagem 1'
      AND procedimento = 'Desfibrilação de teste'
      AND data_devolucao IS NOT NULL
  );


INSERT INTO reservas (recurso_id, responsavel, procedimento, data_retirada, data_devolucao)
SELECT id, 'Equipe Enfermagem 2', 'Ultrassom abdominal',
       now() - interval '1 hour', NULL
FROM recursos_hospitalares
WHERE patrimonio = 'EQP-002'
  AND NOT EXISTS (
    SELECT 1 FROM reservas
    WHERE recurso_id = recursos_hospitalares.id
      AND data_devolucao IS NULL
  );