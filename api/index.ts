// Entrada da Vercel: cada requisição em /api/* chega aqui (veja vercel.json)
// e é atendida pelo mesmo app Express usado localmente.
// O banco não é preparado aqui: o schema e o usuário de TI inicial são criados
// uma vez com "npm --prefix server run db:setup" apontando para o Supabase.
import app from "../server/src/app";

export default app;
