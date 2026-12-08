// Servidor local para desenvolvimento (npm --prefix server run dev).
// Na Vercel quem atende é o api/index.ts; as tabelas ficam no Supabase (db/schema.sql).
import app from "./app";

const PORT = Number(process.env.PORT) || 3000;

if (!process.env.DATABASE_URL) {
  console.error("Configure DATABASE_URL no server/.env com a URI do Supabase.");
  process.exitCode = 1;
} else {
  app.listen(PORT, () => {
    console.log(`Servidor MediRoom rodando em http://localhost:${PORT}`);
  });
}
