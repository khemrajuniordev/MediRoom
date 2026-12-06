export const PERFIS = ["TI", "ENFERMEIRA", "MEDICO"] as const;

export type Perfil = (typeof PERFIS)[number];

export interface UsuarioAutenticado {
  id: string;
  nome: string;
  email: string;
  perfil: Perfil;
}

export function perfilValido(value: unknown): value is Perfil {
  return typeof value === "string" && PERFIS.includes(value as Perfil);
}
