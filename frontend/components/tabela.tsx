"use client";

import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

type Valor = string | number | null | undefined;
export type Ordem<K extends string> = { chave: K; asc: boolean };

/**
 * Ordenação e paginação no cliente para listas já carregadas.
 * `campos` diz como extrair o valor de cada coluna ordenável.
 */
export function useTabela<T, K extends string>(
  itens: T[],
  campos: Record<K, (t: T) => Valor>,
  inicial: Ordem<NoInfer<K>>,
  porPagina = 20,
) {
  const [ordem, setOrdem] = useState<Ordem<K>>(inicial);
  const [pagina, setPagina] = useState(1);

  const ordenados = useMemo(() => {
    const ext = campos[ordem.chave];
    const col = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });
    return [...itens].sort((a, b) => {
      const va = ext(a);
      const vb = ext(b);
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      const r = typeof va === "number" && typeof vb === "number" ? va - vb : col.compare(String(va), String(vb));
      return ordem.asc ? r : -r;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [itens, ordem]);

  const paginas = Math.max(1, Math.ceil(ordenados.length / porPagina));
  // Volta para a primeira página quando a lista muda (busca, filtros).
  useEffect(() => setPagina(1), [itens]);
  const atual = Math.min(pagina, paginas);

  return {
    linhas: ordenados.slice((atual - 1) * porPagina, atual * porPagina),
    ordem,
    ordenar: (chave: K) => setOrdem((o) => ({ chave, asc: o.chave === chave ? !o.asc : true })),
    pagina: atual,
    paginas,
    setPagina,
    total: ordenados.length,
    porPagina,
  };
}

export function ThOrdenavel<K extends string>({
  chave,
  ordem,
  onOrdenar,
  children,
  className = "",
  direita,
}: {
  chave: K;
  ordem: Ordem<K>;
  onOrdenar: (k: K) => void;
  children: React.ReactNode;
  className?: string;
  direita?: boolean;
}) {
  const ativo = ordem.chave === chave;
  const Icone = !ativo ? ArrowUpDown : ordem.asc ? ArrowUp : ArrowDown;
  return (
    <th className={`${direita ? "text-right!" : ""} ${className}`} aria-sort={ativo ? (ordem.asc ? "ascending" : "descending") : "none"}>
      <button
        type="button"
        onClick={() => onOrdenar(chave)}
        className={`-mx-1 inline-flex items-center gap-1 rounded px-1 transition-colors hover:text-ink ${direita ? "flex-row-reverse" : ""} ${
          ativo ? "text-ink" : ""
        }`}
      >
        {children}
        <Icone className={`h-3.5 w-3.5 ${ativo ? "" : "text-zinc-300"}`} />
      </button>
    </th>
  );
}

export function Paginacao({
  pagina,
  paginas,
  total,
  porPagina,
  onPagina,
  rotulo,
}: {
  pagina: number;
  paginas: number;
  total: number;
  porPagina: number;
  onPagina: (p: number) => void;
  rotulo: [string, string];
}) {
  if (total === 0) return null;
  const de = (pagina - 1) * porPagina + 1;
  const ate = Math.min(total, pagina * porPagina);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-linha px-4 py-3 text-sm text-zinc-500">
      <span>
        <span className="num text-ink">
          {de}–{ate}
        </span>{" "}
        de <span className="num text-ink">{total}</span> {total === 1 ? rotulo[0] : rotulo[1]}
      </span>
      {paginas > 1 && (
        <nav className="flex items-center gap-1" aria-label="Paginação">
          <button type="button" className="btn-icon" disabled={pagina <= 1} onClick={() => onPagina(pagina - 1)} aria-label="Página anterior">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="num px-2">
            Página {pagina} de {paginas}
          </span>
          <button
            type="button"
            className="btn-icon"
            disabled={pagina >= paginas}
            onClick={() => onPagina(pagina + 1)}
            aria-label="Próxima página"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </nav>
      )}
    </div>
  );
}
