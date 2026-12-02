INSERT INTO recursos_hospitalares (nome, patrimonio, tipo, disponivel) VALUES
  ('Sala Cirúrgica 1',   'SALA-001', 'SALA',        true),
  ('Sala Cirúrgica 2',   'SALA-002', 'SALA',        true),
  ('Desfibrilador A',    'EQP-001',  'EQUIPAMENTO', true),
  ('Ultrassom Portátil', 'EQP-002',  'EQUIPAMENTO', false);


INSERT INTO reservas (recurso_id, responsavel, procedimento, data_retirada, data_devolucao)
SELECT id, 'Equipe Enfermagem 1', 'Desfibrilação de teste',
       now() - interval '3 hours', now() - interval '2 hours'
FROM recursos_hospitalares WHERE patrimonio = 'EQP-001';


INSERT INTO reservas (recurso_id, responsavel, procedimento, data_retirada, data_devolucao)
SELECT id, 'Equipe Enfermagem 2', 'Ultrassom abdominal',
       now() - interval '1 hour', NULL
FROM recursos_hospitalares WHERE patrimonio = 'EQP-002';