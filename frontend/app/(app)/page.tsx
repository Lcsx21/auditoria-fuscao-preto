"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Cabecalho, Carregando, Vazio } from "@/components/ui";
import { useUsuario } from "@/components/usuario-context";
import { dataHora, mensagemErro, moeda, tempoRelativo } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { AuditoriaResumo, DashboardStats, Historico } from "@/lib/types";

const ACAO: Record<string, { txt: string; cls: string }> = {
  INSERT: { txt: "Criou", cls: "bg-emerald-100 text-emerald-800" },
  UPDATE: { txt: "Alterou", cls: "bg-brand-soft text-ink" },
  DELETE: { txt: "Excluiu", cls: "bg-red-100 text-red-800" },
};

export default function DashboardPage() {
  const toast = useToast();
  const usuario = useUsuario();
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
    { label: "Total de lojas", valor: stats?.total_lojas ?? 0, href: "/lojas" },
    { label: "Auditorias realizadas", valor: stats?.auditorias_finalizadas ?? 0, href: "/auditorias?status=finalizada" },
    { label: "Auditorias em andamento", valor: stats?.auditorias_andamento ?? 0, href: "/auditorias?status=em_andamento" },
    { label: "Minuciosos registrados", valor: stats?.minuciosos_total ?? 0, href: "/auditorias" },
  ];

  return (
    <>
      <Cabecalho titulo="Dashboard" sub={`Olá, ${usuario.nome.split(" ")[0]}. Este é o panorama das auditorias.`} />

      <section className="grid gap-4 lg:grid-cols-[1.25fr_2fr]">
        <div className="relative overflow-hidden rounded-xl bg-ink p-6 text-white">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{ backgroundImage: "repeating-linear-gradient(135deg, #f5c400 0 2px, transparent 2px 18px)" }}
          />
          <div className="relative">
            <div className="text-sm text-zinc-400">Valor total das faltas</div>
            <div className="mt-2 font-display text-5xl leading-none font-bold text-brand tabular-nums sm:text-6xl">
              {moeda(stats?.valor_total_faltas)}
            </div>
            <div className="mt-4 text-sm text-zinc-400">
              Soma de todos os minuciosos de {stats?.auditorias_total ?? 0} auditoria(s)
            </div>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4">
          {tiles.map((t) => (
            <Link key={t.label} href={t.href} className="card group p-5 transition hover:border-ink">
              <div className="flex items-start justify-between text-sm text-zinc-500">
                {t.label}
                <ChevronRight className="h-4 w-4 text-zinc-300 transition group-hover:text-ink" />
              </div>
              <div className="mt-2 text-4xl font-semibold tabular-nums">{t.valor.toLocaleString("pt-BR")}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <div className="card">
            <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
              <h2 className="font-display text-lg font-bold uppercase">Em andamento</h2>
              <Link href="/auditorias/nova" className="btn-primary py-1.5 text-xs">
                Nova auditoria
              </Link>
            </div>
            {andamento.length === 0 ? (
              <Vazio titulo="Nenhuma auditoria aberta" texto="Abra uma auditoria para começar a registrar minuciosos." />
            ) : (
              <ul className="divide-y divide-zinc-100">
                {andamento.map((a) => (
                  <li key={a.id}>
                    <Link href={`/auditorias/ver?id=${a.id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-brand-soft/40">
                      <div className="font-display text-2xl font-bold text-zinc-300">#{a.numero}</div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-semibold">
                          {a.loja_codigo} — {a.loja_nome}
                        </div>
                        <div className="text-xs text-zinc-500">
                          {a.auditor_nome} · início {dataHora(a.data_inicio)} · {a.qtd_itens} item(ns)
                        </div>
                      </div>
                      <div className="text-right font-semibold tabular-nums">{moeda(a.valor_total)}</div>
                      <ChevronRight className="h-4 w-4 text-zinc-400" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card">
            <div className="border-b border-zinc-200 px-5 py-4">
              <h2 className="font-display text-lg font-bold uppercase">Últimas finalizadas</h2>
            </div>
            {recentes.length === 0 ? (
              <Vazio titulo="Nenhuma auditoria finalizada" />
            ) : (
              <div className="overflow-x-auto">
                <table className="tabela">
                  <thead>
                    <tr>
                      <th>Nº</th>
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
                          <Link href={`/auditorias/ver?id=${a.id}`} className="font-semibold underline-offset-4 hover:underline">
                            #{a.numero}
                          </Link>
                        </td>
                        <td>
                          {a.loja_codigo} — {a.loja_nome}
                        </td>
                        <td className="text-zinc-500">{dataHora(a.data_fim)}</td>
                        <td className="text-right tabular-nums">{a.qtd_itens}</td>
                        <td className="text-right font-semibold tabular-nums">{moeda(a.valor_total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="card h-fit">
          <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-4">
            <h2 className="font-display text-lg font-bold uppercase">Últimas atividades</h2>
            <Link href="/historico" className="text-xs font-semibold text-zinc-500 hover:text-ink">
              Ver tudo
            </Link>
          </div>
          {atividades.length === 0 ? (
            <Vazio titulo="Sem atividades ainda" />
          ) : (
            <ul className="divide-y divide-zinc-100">
              {atividades.map((h) => (
                <li key={h.id} className="flex gap-3 px-5 py-3">
                  <span className={`mt-0.5 h-fit shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${ACAO[h.acao].cls}`}>
                    {ACAO[h.acao].txt}
                  </span>
                  <div className="min-w-0 flex-1">
                    {h.auditoria_id && h.acao !== "DELETE" ? (
                      <Link href={`/auditorias/ver?id=${h.auditoria_id}`} className="block truncate text-sm hover:underline">
                        {h.descricao}
                      </Link>
                    ) : (
                      <div className="truncate text-sm">{h.descricao}</div>
                    )}
                    <div className="text-xs text-zinc-500">
                      {h.usuario_nome ?? "Sistema"} · {tempoRelativo(h.created_at)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
