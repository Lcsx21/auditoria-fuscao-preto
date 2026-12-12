"use client";

import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/toast";
import { Cabecalho, Carregando, StatusBadge, Vazio } from "@/components/ui";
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
                  <th>Nº</th>
                  <th>Loja</th>
                  <th className="hidden md:table-cell">Auditor</th>
                  <th>Início</th>
                  <th className="hidden lg:table-cell">Fim</th>
                  <th>Status</th>
                  <th className="text-right!">Itens</th>
                  <th className="text-right!">Valor</th>
                </tr>
              </thead>
              <tbody>
                {filtradas.map((a) => (
                  <tr key={a.id} className="cursor-pointer" onClick={() => router.push(`/auditorias/ver?id=${a.id}`)}>
                    <td>
                      <Link href={`/auditorias/ver?id=${a.id}`} className="font-semibold underline-offset-4 hover:underline" onClick={(e) => e.stopPropagation()}>
                        #{a.numero}
                      </Link>
                    </td>
                    <td>
                      <span className="font-mono text-xs text-zinc-500">{a.loja_codigo}</span> {a.loja_nome}
                    </td>
                    <td className="hidden md:table-cell">{a.auditor_nome}</td>
                    <td className="text-zinc-600">{dataHora(a.data_inicio)}</td>
                    <td className="hidden text-zinc-600 lg:table-cell">{dataHora(a.data_fim)}</td>
                    <td>
                      <StatusBadge status={a.status} />
                    </td>
                    <td className="text-right tabular-nums">{a.qtd_itens}</td>
                    <td className="text-right font-semibold tabular-nums">{moeda(a.valor_total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
