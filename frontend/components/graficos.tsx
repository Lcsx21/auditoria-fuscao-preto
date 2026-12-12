"use client";

import { useState } from "react";

export type Ponto = { chave: string; rotulo: string; valor: number; detalhe?: string; href?: string };

function teto(max: number) {
  if (max <= 4) return 4;
  const mag = 10 ** Math.floor(Math.log10(max));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => max / p <= 4) ?? mag * 10;
  return Math.ceil(max / passo) * passo;
}

/** Tabela só para leitores de tela: mesma informação do gráfico. */
function TabelaAcessivel({ titulo, pontos, coluna }: { titulo: string; pontos: Ponto[]; coluna: string }) {
  return (
    <table className="sr-only">
      <caption>{titulo}</caption>
      <thead>
        <tr>
          <th>Período ou loja</th>
          <th>{coluna}</th>
        </tr>
      </thead>
      <tbody>
        {pontos.map((p) => (
          <tr key={p.chave}>
            <td>{p.rotulo}</td>
            <td>
              {p.valor}
              {p.detalhe ? ` (${p.detalhe})` : ""}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Colunas verticais (série única). Usado para contagens por período. */
export function GraficoColunas({ titulo, pontos, unidade }: { titulo: string; pontos: Ponto[]; unidade: [string, string] }) {
  const [ativo, setAtivo] = useState<number | null>(null);
  const max = teto(Math.max(0, ...pontos.map((p) => p.valor)));
  const linhas = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(max * f));
  const nome = (v: number) => `${v.toLocaleString("pt-BR")} ${v === 1 ? unidade[0] : unidade[1]}`;

  return (
    <figure className="relative">
      <TabelaAcessivel titulo={titulo} pontos={pontos} coluna={unidade[1]} />
      <div aria-hidden className="flex h-52 gap-2">
        <div className="num flex w-6 flex-col-reverse justify-between pb-6 text-right text-[11px] text-zinc-400">
          {linhas.map((l) => (
            <span key={l} className="leading-none">
              {l}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col-reverse justify-between">
            {linhas.map((l, i) => (
              <div key={l} className={`border-t ${i === 0 ? "border-zinc-300" : "border-dashed border-zinc-100"}`} />
            ))}
          </div>
          <div className="absolute inset-0 flex gap-1 sm:gap-1.5" onMouseLeave={() => setAtivo(null)}>
            {pontos.map((p, i) => (
              <div
                key={p.chave}
                className="relative flex flex-1 cursor-default flex-col items-center"
                onMouseEnter={() => setAtivo(i)}
              >
                <div className="relative w-full flex-1">
                  <div
                    className={`anim-barra-y absolute bottom-0 left-1/2 w-[min(60%,22px)] -translate-x-1/2 rounded-t-[4px] transition-colors ${
                      ativo === i ? "bg-brand" : "bg-ink"
                    }`}
                    style={{ height: `${(p.valor / max) * 100}%`, animationDelay: `${i * 25}ms` }}
                  />
                </div>
                <span className={`h-6 pt-1.5 text-[11px] leading-none ${ativo === i ? "text-ink" : "text-zinc-500"}`}>{p.rotulo}</span>
                {ativo === i && (
                  <div
                    className={`pointer-events-none absolute z-10 ${i < 2 ? "left-0" : i > pontos.length - 3 ? "right-0" : ""} rounded-md bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg`}
                    style={{ bottom: `calc((100% - 24px) * ${p.valor / max} + 30px)` }}
                  >
                    <div className="text-zinc-400">{p.detalhe ?? p.rotulo}</div>
                    <div className="num font-semibold">{nome(p.valor)}</div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}

/** Barras horizontais (série única), ordenadas pelo maior valor. */
export function GraficoBarras({
  titulo,
  pontos,
  unidade,
  onSelecionar,
}: {
  titulo: string;
  pontos: Ponto[];
  unidade: [string, string];
  onSelecionar?: (p: Ponto) => void;
}) {
  const max = Math.max(1, ...pontos.map((p) => p.valor));
  const nome = (v: number) => `${v.toLocaleString("pt-BR")} ${v === 1 ? unidade[0] : unidade[1]}`;

  return (
    <figure>
      <TabelaAcessivel titulo={titulo} pontos={pontos} coluna={unidade[1]} />
      <ul className="space-y-1">
        {pontos.map((p, i) => {
          const conteudo = (
            <>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate">{p.rotulo}</span>
                <span className="num shrink-0 text-zinc-500">
                  <span className="font-semibold text-ink">{nome(p.valor)}</span>
                  {p.detalhe && <span className="ml-2 hidden sm:inline">{p.detalhe}</span>}
                </span>
              </div>
              <div className="mt-1.5 h-2 rounded-full bg-zinc-100">
                <div
                  className="anim-barra-x h-full rounded-full bg-ink transition-colors group-hover:bg-brand"
                  style={{ width: `${Math.max((p.valor / max) * 100, p.valor > 0 ? 2 : 0)}%`, animationDelay: `${i * 40}ms` }}
                />
              </div>
            </>
          );
          return (
            <li key={p.chave}>
              {onSelecionar ? (
                <button
                  type="button"
                  onClick={() => onSelecionar(p)}
                  title={`Ver auditorias de ${p.rotulo}`}
                  className="group block w-full rounded-md px-2 py-2 text-left transition-colors hover:bg-zinc-50"
                >
                  {conteudo}
                </button>
              ) : (
                <div className="group px-2 py-2">{conteudo}</div>
              )}
            </li>
          );
        })}
      </ul>
    </figure>
  );
}
