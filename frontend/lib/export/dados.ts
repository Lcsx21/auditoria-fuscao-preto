import type { Auditoria, Loja, Minucioso } from "@/lib/types";
import { toNumber } from "@/lib/format";

export interface DadosRelatorio {
  auditoria: Auditoria;
  loja: Loja;
  minuciosos: Minucioso[];
}

export interface GrupoSetor {
  setor: string;
  chefes: string[];
  itens: Minucioso[];
  quantidade: number;
  total: number;
}

/** Agrupa por setor (ordem alfabética) mantendo a ordem de cadastro dentro do setor. */
export function agruparPorSetor(minuciosos: Minucioso[]): GrupoSetor[] {
  const mapa = new Map<string, GrupoSetor>();
  const ordenados = [...minuciosos].sort((a, b) => a.created_at.localeCompare(b.created_at));
  for (const m of ordenados) {
    const chave = m.setor.trim();
    let g = mapa.get(chave);
    if (!g) {
      g = { setor: chave, chefes: [], itens: [], quantidade: 0, total: 0 };
      mapa.set(chave, g);
    }
    g.itens.push(m);
    g.quantidade += toNumber(m.quantidade_faltante);
    g.total += toNumber(m.total);
    const chefe = m.chefe_setor.trim();
    if (chefe && !g.chefes.includes(chefe)) g.chefes.push(chefe);
  }
  return [...mapa.values()].sort((a, b) => a.setor.localeCompare(b.setor, "pt-BR"));
}

export function nomeArquivo(d: DadosRelatorio, sufixo: string, ext: string): string {
  const base = `auditoria-${d.auditoria.numero}-loja-${d.loja.codigo}`.replace(/[^a-zA-Z0-9-]+/g, "-");
  return `${base}-${sufixo}.${ext}`;
}

export function baixarBlob(blob: Blob, nome: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
