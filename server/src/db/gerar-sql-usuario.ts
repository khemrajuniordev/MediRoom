// Gera o SQL que cria (ou atualiza) um usuário com a senha no formato do MediRoom (scrypt).
// A senha é digitada sem aparecer na tela e não é salva em lugar nenhum: só o hash vai no SQL.
//
// Uso: npm --prefix server run usuario:sql -- <email> [nome] [perfil]
//   perfil: TI (padrão), ENFERMEIRA ou MEDICO
// Depois cole o SQL no SQL Editor do Supabase (ou rode com: npx supabase db query --remote=<ref> "<sql>").
import { gerarHashSenha } from "../auth/senha";

const PERFIS = ["TI", "ENFERMEIRA", "MEDICO"];

// No terminal: lê tecla por tecla e mostra * no lugar de cada caractere (Backspace apaga, Ctrl+C cancela).
function lerSenhaNoTerminal(pergunta: string): Promise<string> {
  return new Promise(function (resolve, reject) {
    const entrada = process.stdin;
    let senha = "";
    process.stderr.write(pergunta);
    entrada.setRawMode(true);
    entrada.resume();
    entrada.setEncoding("utf8");

    function aoDigitar(teclas: string): void {
      for (const tecla of teclas) {
        if (tecla === "\r" || tecla === "\n") {
          encerrar();
          process.stderr.write("\n");
          resolve(senha);
          return;
        }
        if (tecla === "\u0003") {
          encerrar();
          reject(new Error("Cancelado."));
          return;
        }
        if (tecla === "\u007f" || tecla === "\b") {
          if (senha.length > 0) {
            senha = senha.slice(0, -1);
            process.stderr.write("\b \b");
          }
          continue;
        }
        senha += tecla;
        process.stderr.write("*");
      }
    }

    function encerrar(): void {
      entrada.setRawMode(false);
      entrada.pause();
      entrada.removeListener("data", aoDigitar);
    }

    entrada.on("data", aoDigitar);
  });
}

// Sem terminal (entrada por pipe): as senhas chegam uma por linha.
let linhasDaEntrada: Promise<string[]> | null = null;
async function lerLinhaDaEntrada(): Promise<string> {
  if (!linhasDaEntrada) {
    linhasDaEntrada = new Promise(function (resolve) {
      let texto = "";
      process.stdin.setEncoding("utf8");
      process.stdin.on("data", (parte) => (texto += parte));
      process.stdin.on("end", () => resolve(texto.split(/\r?\n/)));
    });
  }
  const linhas = await linhasDaEntrada;
  return linhas.shift() ?? "";
}

function perguntarSenha(pergunta: string): Promise<string> {
  return process.stdin.isTTY ? lerSenhaNoTerminal(pergunta) : lerLinhaDaEntrada();
}

// Texto entre aspas simples para SQL ('' escapa a aspa).
function textoSql(valor: string): string {
  return "'" + valor.replace(/'/g, "''") + "'";
}

async function principal(): Promise<void> {
  const [email, nome = "Equipe de TI", perfil = "TI"] = process.argv.slice(2);

  if (!email || !email.includes("@")) {
    throw new Error("Informe o e-mail. Exemplo: npm --prefix server run usuario:sql -- ti@mediroom.local");
  }
  if (!PERFIS.includes(perfil)) {
    throw new Error("Perfil inválido. Use TI, ENFERMEIRA ou MEDICO.");
  }

  const senha = await perguntarSenha("Senha (mínimo 8 caracteres): ");
  if (senha.length < 8) {
    throw new Error("A senha precisa ter pelo menos 8 caracteres.");
  }
  const confirmacao = await perguntarSenha("Repita a senha: ");
  if (senha !== confirmacao) {
    throw new Error("As senhas não são iguais.");
  }

  const hash = await gerarHashSenha(senha);
  const sql =
    "INSERT INTO usuarios (nome, email, perfil, senha_hash)\n" +
    `VALUES (${textoSql(nome.trim())}, ${textoSql(email.trim().toLowerCase())}, ${textoSql(perfil)}, ${textoSql(hash)})\n` +
    "ON CONFLICT (email) DO UPDATE\n" +
    "  SET nome = EXCLUDED.nome, perfil = EXCLUDED.perfil, senha_hash = EXCLUDED.senha_hash;";

  process.stderr.write("\nSQL pronto. Copie e rode no SQL Editor do Supabase:\n\n");
  process.stdout.write(sql + "\n");
}

principal().catch(function (erro: unknown) {
  process.stderr.write("\n" + (erro instanceof Error ? erro.message : String(erro)) + "\n");
  process.exitCode = 1;
});
