/** Subcaminho onde o site está publicado (ex.: "/auditoria-fuscao-preto" no GitHub Pages). */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || "";

/** URL absoluta de uma rota do sistema, usada em links enviados por e-mail. */
export function urlAbsoluta(rota: string): string {
  return `${window.location.origin}${BASE_PATH}${rota}`;
}
