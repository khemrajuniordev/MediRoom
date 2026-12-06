import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { pool } from "../conexao";
import {
  aplicarSchema,
  criarBancoSeNecessario,
  criarUsuarioTIInicial,
} from "./bootstrap";

function raizProjeto(): string {
  const diretorioAtual = process.cwd();
  return path.basename(diretorioAtual).toLowerCase() === "server"
    ? path.resolve(diretorioAtual, "..")
    : diretorioAtual;
}

async function setup(): Promise<void> {
  await criarBancoSeNecessario();
  await aplicarSchema();

  const arquivoSeed = path.join(raizProjeto(), "db", "seed.sql");
  const seed = await readFile(arquivoSeed, "utf8");
  await pool.query(seed);
  await criarUsuarioTIInicial();

  console.log("Banco MediRoom preparado. O seed é idempotente.");
}

setup()
  .catch((erro: unknown) => {
    console.error("Não foi possível preparar o banco MediRoom:", erro);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
