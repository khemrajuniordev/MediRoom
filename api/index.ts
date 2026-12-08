// Entrada da Vercel: cada requisição em /api/* chega aqui (veja vercel.json)
// e é atendida pelo mesmo app Express usado localmente.
//
// As tabelas são criadas uma vez no Supabase (db/schema.sql e db/seed.sql).
// O primeiro usuário de TI é criado pela tela de "Primeiro acesso" do login,
// que só aparece enquanto o banco não tem nenhum usuário.
import app from "../server/src/app";

export default app;
