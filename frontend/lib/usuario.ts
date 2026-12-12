/**
 * Login por nome de usuário.
 * O Supabase Auth exige e-mail, então cada usuário recebe um endereço interno
 * "<usuario>@auditoria.invalid" (domínio reservado: nunca recebe mensagens e
 * nunca aparece na tela).
 */
const DOMINIO_INTERNO = "auditoria.invalid";

export const REGRA_USUARIO = "3 a 30 caracteres: letras, números, ponto, hífen ou sublinhado, sem espaços nem acentos.";

/** Padroniza o que foi digitado: minúsculas, sem acentos, sem espaços nas pontas. */
export function normalizarUsuario(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .toLowerCase();
}

export function usuarioValido(usuario: string): boolean {
  return /^[a-z0-9._-]{3,30}$/.test(usuario);
}

export function emailInterno(usuario: string): string {
  return `${normalizarUsuario(usuario)}@${DOMINIO_INTERNO}`;
}
