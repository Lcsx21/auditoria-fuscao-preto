const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const num = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });

export function toNumber(v: number | string | null | undefined): number {
  if (v === null || v === undefined || v === "") return 0;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

export function moeda(v: number | string | null | undefined): string {
  return brl.format(toNumber(v));
}

export function quantidade(v: number | string | null | undefined): string {
  return num.format(toNumber(v));
}

/** Converte texto digitado no padrão brasileiro ("1.234,56" ou "20,5") em número. */
export function parseDecimalBR(texto: string): number | null {
  const t = texto.trim().replace(/\s|R\$/g, "");
  if (!t) return null;
  let normal: string;
  if (t.includes(",")) {
    normal = t.replace(/\./g, "").replace(",", ".");
  } else {
    normal = t;
  }
  if (!/^-?\d*\.?\d+$/.test(normal)) return null;
  const n = Number(normal);
  return Number.isFinite(n) ? n : null;
}

/** Arredonda como o banco: round(custo × qtd, 2). */
export function calcTotal(custo: number, qtd: number): number {
  return Math.round((custo * qtd + Number.EPSILON) * 100) / 100;
}

export function dataHora(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function data(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("pt-BR");
}

/** ISO → valor para <input type="datetime-local"> no fuso local. */
export function toDateTimeLocal(iso: string | Date): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromDateTimeLocal(v: string): string {
  return new Date(v).toISOString();
}

export function tempoRelativo(iso: string): string {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "agora mesmo";
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `há ${Math.floor(diff / 3600)} h`;
  if (diff < 86400 * 7) return `há ${Math.floor(diff / 86400)} dia(s)`;
  return dataHora(iso);
}

export function slug(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
}

/** Mensagem amigável para erros vindos do Supabase/Postgres. */
export function mensagemErro(err: unknown): string {
  const e = err as { code?: string; message?: string } | null;
  if (!e) return "Erro desconhecido.";
  if (e.code === "23505") return "Já existe um registro com esse código.";
  if (e.code === "23503") return "Este registro está vinculado a outros dados e não pode ser excluído.";
  if (e.code === "42501") return "Você não tem permissão para esta ação.";
  if (e.code === "23514") return "Algum valor informado é inválido.";
  if (e.message?.includes("Failed to fetch")) return "Sem conexão com o servidor. Verifique sua internet.";
  return e.message || "Erro ao processar a solicitação.";
}
