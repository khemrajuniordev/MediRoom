import { pool } from "./conexao";

async function main() {
  const resultado = await pool.query(
    "SELECT id, nome, patrimonio, disponivel FROM recursos_hospitalares ORDER BY id"
  );
  console.log("Conexão OK! Recursos encontrados no banco:");
  console.table(resultado.rows);
  await pool.end();
}

main().catch((erro) => {
  console.error("Falhou:", erro.message);
  process.exit(1);
});