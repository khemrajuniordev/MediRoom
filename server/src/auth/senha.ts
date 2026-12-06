import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";

const TAMANHO_CHAVE = 64;

function derivarChave(senha: string, salt: string): Promise<Buffer> {
  return new Promise(function (resolve, reject) {
    scryptCallback(senha, salt, TAMANHO_CHAVE, function (erro, chave) {
      if (erro) {
        reject(erro);
        return;
      }
      resolve(chave);
    });
  });
}

export async function gerarHashSenha(senha: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const chave = await derivarChave(senha, salt);
  return `scrypt$${salt}$${chave.toString("hex")}`;
}

export async function verificarSenha(senha: string, hash: string): Promise<boolean> {
  const [algoritmo, salt, valor, extra] = hash.split("$");
  if (
    algoritmo !== "scrypt" ||
    extra !== undefined ||
    !/^[a-f0-9]{32}$/i.test(salt) ||
    !/^[a-f0-9]{128}$/i.test(valor)
  ) {
    return false;
  }

  const esperado = Buffer.from(valor, "hex");
  const obtido = await derivarChave(senha, salt);
  return timingSafeEqual(obtido, esperado);
}
