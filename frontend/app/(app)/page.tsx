"use client";

import { ArrowUpRight, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Cabecalho, Carregando, Folio, Vazio } from "@/components/ui";
import { dataHora, mensagemErro, moeda, tempoRelativo } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { AuditoriaResumo, DashboardStats, Historico } from "@/lib/types";

const ACAO: Record<string, { txt: string; cls: string }> = {
  INSERT: { txt: "Criou", cls: "text-zinc-500" },
  UPDATE: { txt: "Alterou", cls: "text-zinc-500" },
  DELETE: { txt: "Excluiu", cls: "text-red-700" },
};

export default function DashboardPage() {
  const toast = useToast();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [andamento, setAndamento] = useState<AuditoriaResumo[]>([]);
  const [recentes, setRecentes] = useState<AuditoriaResumo[]>([]);
  const [atividades, setAtividades] = useState<Historico[]>([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    const sb = createClient();
    Promise.all([
      sb.rpc("dashboard_stats"),
      sb.from("auditorias_resumo").select("*").eq("status", "em_andamento").order("data_inicio", { ascending: false }).limit(6),
      sb.from("auditorias_resumo").select("*").eq("status", "finalizada").order("data_fim", { ascending: false }).limit(5),
      sb.from("historico").select("id, tabela, acao, descricao, auditoria_id, usuario_nome, created_at, registro_id").order("created_at", { ascending: false }).limit(12),
    ]).then(([s, a, f, h]) => {
      const erro = s.error || a.error || f.error || h.error;
      if (erro) toast.erro(mensagemErro(erro));
      setStats(s.data as DashboardStats);
      setAndamento((a.data ?? []) as AuditoriaResumo[]);
      setRecentes((f.data ?? []) as AuditoriaResumo[]);
      setAtividades((h.data ?? []) as Historico[]);
      setCarregando(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (carregando) return <Carregando />;

  const tiles = [
    { label: "Lojas cadastradas", valor: stats?.total_lojas ?? 0, href: "/lojas" },
    { label: "Auditorias finalizadas", valor: stats?.auditorias_finalizadas ?? 0, href: "/auditorias?status=finalizada" },
    { label: "Em andamento", valor: stats?.auditorias_andamento ?? 0, href: "/auditorias?status=em_andamento" },
    { label: "Minuciosos registrados", valor: stats?.minuciosos_total ?? 0, href: "/auditorias" },
  ];

  return (
    <>
      <Cabecalho
        titulo="Dashboard"
        acoes={
          <Link href="/auditorias/nova" className="btn-dark">
            <Plus className="h-4 w-4" /> Nova auditoria
          </Link>
        }
      />

      {/* Quadro de números: uma régua só, separada por linhas finas */}
      <section className="card grid grid-cols-2 lg:grid-cols-6">
        <div className="col-span-2 border-b border-linha p-6 lg:border-r lg:border-b-0">
          <div className="mb-5 h-1 w-8 bg-brand" />
          <div className="text-sm text-zinc-600">Valor total das faltas</div>
          <div className="num mt-2 text-[44px] leading-none font-semibold">{moeda(stats?.valor_total_faltas)}</div>
          <div className="mt-3 text-xs text-zinc-500">
            Soma dos minuciosos de {stats?.auditorias_total ?? 0} {stats?.auditorias_total === 1 ? "auditoria" : "auditorias"}
          </div>
        </div>
        {tiles.map((t, i) => (
          <Link
            key={t.label}
            href={t.href}
            className={`group flex flex-col justify-between border-linha p-6 transition-colors hover:bg-zinc-50 ${
              i % 2 === 0 ? "border-r" : i === 1 ? "lg:border-r" : ""
            } ${i < 2 ? "border-b lg:border-b-0" : ""}`}
          >
            <div className="flex items-start justify-between gap-2 text-sm text-zinc-600">
              {t.label}
              <ArrowUpRight className="h-4 w-4 shrink-0 text-zinc-300 transition-colors group-hover:text-ink" />
            </div>
            <div className="num mt-6 text-[36px] leading-none font-semibold">{t.valor.toLocaleString("pt-BR")}</div>
          </Link>
        ))}
      </section>

      <section className="mt-8 grid gap-8 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-8">
          <div>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="secao-titulo">Auditorias em andamento</h2>
              <Link href="/auditorias?status=em_andamento" className="text-sm text-zinc-500 hover:text-ink">
                Ver todas
              </Link>
            </div>
            <div className="card">
              {andamento.length === 0 ? (
                <Vazio titulo="Nenhuma auditoria aberta" texto="Abra uma auditoria para começar a registrar minuciosos." />
              ) : (
                <ul className="divide-y divide-linha">
                  {andamento.map((a) => (
                    <li key={a.id}>
                      <Link href={`/auditorias/ver?id=${a.id}`} className="flex items-center gap-5 px-5 py-4 transition-colors hover:bg-zinc-50">
                        <Folio numero={a.numero} className="w-16 shrink-0 text-sm text-zinc-500" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium">
                            {a.loja_codigo} · {a.loja_nome}
                          </div>
                          <div className="mt-0.5 text-xs text-zinc-500">
                            {a.auditor_nome} · início {dataHora(a.data_inicio)} · {a.qtd_itens} {a.qtd_itens === 1 ? "item" : "itens"}
                          </div>
                        </div>
                        <div className="num text-right text-base font-semibold">{moeda(a.valor_total)}</div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="secao-titulo">Últimas finalizadas</h2>
              <Link href="/auditorias?status=finalizada" className="text-sm text-zinc-500 hover:text-ink">
                Ver todas
              </Link>
            </div>
            <div className="card">
              {recentes.length === 0 ? (
                <Vazio titulo="Nenhuma auditoria finalizada" />
              ) : (
                <div className="overflow-x-auto">
                  <table className="tabela">
                    <thead>
                      <tr>
                        <th>Auditoria</th>
                        <th>Loja</th>
                        <th>Finalizada em</th>
                        <th className="text-right!">Itens</th>
                        <th className="text-right!">Valor</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentes.map((a) => (
                        <tr key={a.id}>
                          <td>
                            <Link href={`/auditorias/ver?id=${a.id}`} className="font-medium underline-offset-4 hover:underline">
                              <Folio numero={a.numero} />
                            </Link>
                          </td>
                          <td>
                            {a.loja_codigo} · {a.loja_nome}
                          </td>
                          <td className="text-zinc-500">{dataHora(a.data_fim)}</td>
                          <td className="num text-right">{a.qtd_itens}</td>
                          <td className="num text-right font-semibold">{moeda(a.valor_total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>

        <div>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="secao-titulo">Últimas atividades</h2>
            <Link href="/historico" className="text-sm text-zinc-500 hover:text-ink">
              Ver histórico
            </Link>
          </div>
          <div className="card">
            {atividades.length === 0 ? (
              <Vazio titulo="Sem atividades ainda" />
            ) : (
              <ul className="divide-y divide-linha">
                {atividades.map((h) => (
                  <li key={h.id} className="px-5 py-3">
                    {h.auditoria_id && h.acao !== "DELETE" ? (
                      <Link href={`/auditorias/ver?id=${h.auditoria_id}`} className="block truncate text-sm hover:underline">
                        {h.descricao}
                      </Link>
                    ) : (
                      <div className="truncate text-sm">{h.descricao}</div>
                    )}
                    <div className="mt-0.5 text-xs text-zinc-500">
                      <span className={ACAO[h.acao].cls}>{ACAO[h.acao].txt}</span> · {h.usuario_nome ?? "Sistema"} ·{" "}
                      {tempoRelativo(h.created_at)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
