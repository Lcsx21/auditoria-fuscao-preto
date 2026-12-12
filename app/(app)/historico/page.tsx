"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Cabecalho, Carregando, Spinner, Vazio } from "@/components/ui";
import { dataHora, mensagemErro } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Historico } from "@/lib/types";

const POR_PAGINA = 50;
const ACAO: Record<string, { txt: string; cls: string }> = {
  INSERT: { txt: "Criação", cls: "bg-emerald-100 text-emerald-800" },
  UPDATE: { txt: "Alteração", cls: "bg-brand-soft text-ink" },
  DELETE: { txt: "Exclusão", cls: "bg-red-100 text-red-800" },
};
const TABELA: Record<string, string> = { lojas: "Loja", auditorias: "Auditoria", minuciosos: "Minucioso" };
const CAMPOS: Record<string, string> = {
  codigo: "Código",
  nome: "Nome",
  endereco: "Endereço",
  responsavel: "Responsável",
  auditor_nome: "Auditor",
  data_inicio: "Início",
  data_fim: "Fim",
  status: "Status",
  setor: "Setor",
  chefe_setor: "Chefe do setor",
  codigo_produto: "Código do produto",
  descricao: "Descrição",
  fabricante: "Fabricante",
  custo_unitario: "Custo unitário",
  quantidade_faltante: "Qtd. faltante",
  total: "Total",
};

function diferencas(h: Historico): { campo: string; de: string; para: string }[] {
  if (h.acao !== "UPDATE" || !h.dados_antigos || !h.dados_novos) return [];
  return Object.keys(CAMPOS)
    .filter((k) => JSON.stringify(h.dados_antigos![k]) !== JSON.stringify(h.dados_novos![k]) && k in h.dados_novos!)
    .map((k) => ({
      campo: CAMPOS[k],
      de: formatar(k, h.dados_antigos![k]),
      para: formatar(k, h.dados_novos![k]),
    }));
}

function formatar(k: string, v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (k.startsWith("data_")) return dataHora(String(v));
  if (k === "status") return v === "finalizada" ? "Finalizada" : "Em andamento";
  return String(v);
}

export default function HistoricoPage() {
  const toast = useToast();
  const [itens, setItens] = useState<Historico[]>([]);
  const [tabela, setTabela] = useState("");
  const [carregando, setCarregando] = useState(true);
  const [maisCarregando, setMaisCarregando] = useState(false);
  const [temMais, setTemMais] = useState(false);

  async function buscar(offset: number) {
    let q = createClient()
      .from("historico")
      .select("*")
      .order("created_at", { ascending: false })
      .range(offset, offset + POR_PAGINA - 1);
    if (tabela) q = q.eq("tabela", tabela);
    const { data, error } = await q;
    if (error) toast.erro(mensagemErro(error));
    const novos = (data ?? []) as Historico[];
    setTemMais(novos.length === POR_PAGINA);
    return novos;
  }

  useEffect(() => {
    setCarregando(true);
    buscar(0).then((d) => {
      setItens(d);
      setCarregando(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabela]);

  return (
    <>
      <Cabecalho
        titulo="Histórico de alterações"
        sub="Registro automático de tudo o que foi criado, alterado ou excluído."
        acoes={
          <select className="input w-auto" value={tabela} onChange={(e) => setTabela(e.target.value)} aria-label="Filtrar por tipo">
            <option value="">Todos os registros</option>
            <option value="lojas">Lojas</option>
            <option value="auditorias">Auditorias</option>
            <option value="minuciosos">Minuciosos</option>
          </select>
        }
      />
      <div className="card">
        {carregando ? (
          <Carregando />
        ) : itens.length === 0 ? (
          <Vazio titulo="Nenhum registro" />
        ) : (
          <ul className="divide-y divide-zinc-100">
            {itens.map((h) => {
              const dif = diferencas(h);
              return (
                <li key={h.id} className="flex flex-col gap-1 px-5 py-3.5 sm:flex-row sm:gap-4">
                  <div className="w-40 shrink-0 text-xs text-zinc-500 tabular-nums">{dataHora(h.created_at)}</div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${ACAO[h.acao].cls}`}>
                        {ACAO[h.acao].txt}
                      </span>
                      <span className="text-[11px] font-semibold text-zinc-400 uppercase">{TABELA[h.tabela] ?? h.tabela}</span>
                      {h.auditoria_id && h.acao !== "DELETE" ? (
                        <Link href={`/auditorias/ver?id=${h.auditoria_id}`} className="text-sm hover:underline">
                          {h.descricao}
                        </Link>
                      ) : (
                        <span className="text-sm">{h.descricao}</span>
                      )}
                    </div>
                    {dif.length > 0 && (
                      <ul className="mt-1.5 space-y-0.5 text-xs text-zinc-600">
                        {dif.map((d) => (
                          <li key={d.campo}>
                            <strong>{d.campo}:</strong> <span className="line-through opacity-60">{d.de}</span> → {d.para}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  <div className="shrink-0 text-xs text-zinc-500">{h.usuario_nome ?? "Sistema"}</div>
                </li>
              );
            })}
          </ul>
        )}
        {temMais && !carregando && (
          <div className="border-t border-zinc-100 p-4 text-center">
            <button
              className="btn-outline"
              disabled={maisCarregando}
              onClick={async () => {
                setMaisCarregando(true);
                const mais = await buscar(itens.length);
                setItens((l) => [...l, ...mais]);
                setMaisCarregando(false);
              }}
            >
              {maisCarregando && <Spinner />} Carregar mais
            </button>
          </div>
        )}
      </div>
    </>
  );
}
