"use client";

import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { Paginacao, ThOrdenavel, useTabela } from "@/components/tabela";
import { useToast } from "@/components/toast";
import { Cabecalho, Carregando, StatusBadge, Vazio, folio } from "@/components/ui";
import { dataHora, mensagemErro, moeda, toNumber } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { AuditoriaResumo, Loja } from "@/lib/types";

function Lista() {
  const toast = useToast();
  const router = useRouter();
  const params = useSearchParams();
  const [auditorias, setAuditorias] = useState<AuditoriaResumo[]>([]);
  const [lojas, setLojas] = useState<Pick<Loja, "id" | "codigo" | "nome">[]>([]);
  const [carregando, setCarregando] = useState(true);
  const status = params.get("status") ?? "";
  const lojaId = params.get("loja") ?? "";
  const [busca, setBusca] = useState("");
  const [de, setDe] = useState("");
  const [ate, setAte] = useState("");

  function setParam(k: string, v: string) {
    const p = new URLSearchParams(params.toString());
    if (v) p.set(k, v);
    else p.delete(k);
    router.replace(`/auditorias${p.size ? `?${p}` : ""}`);
  }

  useEffect(() => {
    createClient()
      .from("lojas")
      .select("id, codigo, nome")
      .order("codigo")
      .then(({ data }) => setLojas(data ?? []));
  }, []);

  useEffect(() => {
    setCarregando(true);
    let q = createClient().from("auditorias_resumo").select("*").order("data_inicio", { ascending: false }).limit(1000);
    if (status) q = q.eq("status", status);
    if (lojaId) q = q.eq("loja_id", lojaId);
    if (de) q = q.gte("data_inicio", new Date(`${de}T00:00:00`).toISOString());
    if (ate) q = q.lte("data_inicio", new Date(`${ate}T23:59:59`).toISOString());
    q.then(({ data, error }) => {
      if (error) toast.erro(mensagemErro(error));
      setAuditorias((data ?? []) as AuditoriaResumo[]);
      setCarregando(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, lojaId, de, ate]);

  const filtradas = useMemo(() => {
    const t = busca.trim().toLowerCase();
    if (!t) return auditorias;
    return auditorias.filter((a) =>
      [String(a.numero), a.loja_codigo, a.loja_nome, a.auditor_nome].some((v) => v.toLowerCase().includes(t)),
    );
  }, [auditorias, busca]);

  const soma = filtradas.reduce((s, a) => s + toNumber(a.valor_total), 0);
  const tabela = useTabela(
    filtradas,
    {
      numero: (a) => a.numero,
      loja: (a) => a.loja_codigo,
      auditor: (a) => a.auditor_nome,
      inicio: (a) => a.data_inicio,
      fim: (a) => a.data_fim,
      status: (a) => a.status,
      itens: (a) => a.qtd_itens,
      valor: (a) => toNumber(a.valor_total),
    },
    { chave: "inicio", asc: false },
  );
  const th = { ordem: tabela.ordem, onOrdenar: tabela.ordenar };
  const temFiltro = !!(status || lojaId || de || ate || busca);

  return (
    <>
      <Cabecalho
        titulo="Auditorias"
        sub={`${filtradas.length} auditoria(s) · ${moeda(soma)} em faltas`}
        acoes={
          <Link href="/auditorias/nova" className="btn-primary">
            <Plus className="h-4 w-4" /> Nova auditoria
          </Link>
        }
      />

      <div className="card">
        <div className="grid gap-3 border-b border-zinc-200 p-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_auto_auto]">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              className="input pl-9"
              placeholder="Nº, loja ou auditor..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <select className="input" value={lojaId} onChange={(e) => setParam("loja", e.target.value)} aria-label="Filtrar por loja">
            <option value="">Todas as lojas</option>
            {lojas.map((l) => (
              <option key={l.id} value={l.id}>
                {l.codigo} — {l.nome}
              </option>
            ))}
          </select>
          <select className="input" value={status} onChange={(e) => setParam("status", e.target.value)} aria-label="Filtrar por status">
            <option value="">Todos os status</option>
            <option value="em_andamento">Em andamento</option>
            <option value="finalizada">Finalizadas</option>
          </select>
          <input className="input" type="date" value={de} onChange={(e) => setDe(e.target.value)} aria-label="De" title="Início a partir de" />
          <input className="input" type="date" value={ate} onChange={(e) => setAte(e.target.value)} aria-label="Até" title="Início até" />
        </div>
        {temFiltro && (
          <div className="flex items-center justify-between border-b border-linha bg-zinc-50 px-4 py-2 text-sm text-zinc-600">
            <span>Filtros aplicados</span>
            <button
              type="button"
              className="font-medium text-ink underline-offset-4 hover:underline"
              onClick={() => {
                setBusca("");
                setDe("");
                setAte("");
                router.replace("/auditorias");
              }}
            >
              Limpar filtros
            </button>
          </div>
        )}

        {carregando ? (
          <Carregando />
        ) : filtradas.length === 0 ? (
          <Vazio
            titulo="Nenhuma auditoria encontrada"
            texto="Ajuste os filtros ou abra uma nova auditoria."
            acao={
              <Link href="/auditorias/nova" className="btn-primary">
                <Plus className="h-4 w-4" /> Nova auditoria
              </Link>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela">
              <thead>
                <tr>
                  <ThOrdenavel chave="numero" {...th}>Nº</ThOrdenavel>
                  <ThOrdenavel chave="loja" {...th}>Loja</ThOrdenavel>
                  <ThOrdenavel chave="auditor" {...th} className="hidden md:table-cell">Auditor</ThOrdenavel>
                  <ThOrdenavel chave="inicio" {...th}>Início</ThOrdenavel>
                  <ThOrdenavel chave="fim" {...th} className="hidden lg:table-cell">Fim</ThOrdenavel>
                  <ThOrdenavel chave="status" {...th}>Status</ThOrdenavel>
                  <ThOrdenavel chave="itens" {...th} direita>Itens</ThOrdenavel>
                  <ThOrdenavel chave="valor" {...th} direita>Valor</ThOrdenavel>
                </tr>
              </thead>
              <tbody>
                {tabela.linhas.map((a) => (
                  <tr key={a.id} className="cursor-pointer" onClick={() => router.push(`/auditorias/ver?id=${a.id}`)}>
                    <td>
                      <Link href={`/auditorias/ver?id=${a.id}`} className="font-semibold underline-offset-4 hover:underline" onClick={(e) => e.stopPropagation()}>
                        {folio(a.numero)}
                      </Link>
                    </td>
                    <td>
                      <span className="num text-zinc-500">{a.loja_codigo}</span> · {a.loja_nome}
                    </td>
                    <td className="hidden md:table-cell">{a.auditor_nome}</td>
                    <td className="text-zinc-600">{dataHora(a.data_inicio)}</td>
                    <td className="hidden text-zinc-600 lg:table-cell">{dataHora(a.data_fim)}</td>
                    <td>
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="num text-right">{a.qtd_itens}</td>
                    <td className="num text-right font-semibold">{moeda(a.valor_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!carregando && (
          <Paginacao
            pagina={tabela.pagina}
            paginas={tabela.paginas}
            total={tabela.total}
            porPagina={tabela.porPagina}
            onPagina={tabela.setPagina}
            rotulo={["auditoria", "auditorias"]}
          />
        )}
      </div>
    </>
  );
}

export default function AuditoriasPage() {
  return (
    <Suspense fallback={<Carregando />}>
      <Lista />
    </Suspense>
  );
}
