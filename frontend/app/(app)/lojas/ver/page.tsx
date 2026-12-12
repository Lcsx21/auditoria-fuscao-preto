"use client";

import { ArrowLeft, Pencil, Plus } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { LojaForm } from "@/components/loja-form";
import { useToast } from "@/components/toast";
import { Carregando, StatusBadge, Vazio, folio } from "@/components/ui";
import { dataHora, mensagemErro, moeda, toNumber } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { AuditoriaResumo, Loja } from "@/lib/types";

export default function LojaDetalhePage() {
  return (
    <Suspense fallback={<Carregando />}>
      <LojaDetalhe />
    </Suspense>
  );
}

function LojaDetalhe() {
  const id = useSearchParams().get("id") ?? "";
  const toast = useToast();
  const [loja, setLoja] = useState<Loja | null>(null);
  const [auditorias, setAuditorias] = useState<AuditoriaResumo[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [editando, setEditando] = useState(false);

  useEffect(() => {
    const sb = createClient();
    Promise.all([
      sb.from("lojas").select("*").eq("id", id).maybeSingle<Loja>(),
      sb.from("auditorias_resumo").select("*").eq("loja_id", id).order("data_inicio", { ascending: false }),
    ]).then(([l, a]) => {
      if (l.error || a.error) toast.erro(mensagemErro(l.error || a.error));
      setLoja(l.data);
      setAuditorias((a.data ?? []) as AuditoriaResumo[]);
      setCarregando(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (carregando) return <Carregando />;
  if (!loja) return <Vazio titulo="Loja não encontrada" acao={<Link href="/lojas" className="btn-outline">Voltar</Link>} />;

  const totalFaltas = auditorias.reduce((s, a) => s + toNumber(a.valor_total), 0);

  return (
    <>
      <Link href="/lojas" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Lojas
      </Link>

      <div className="mb-8 border-b border-linha pb-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="num text-sm font-medium text-zinc-500">Loja {loja.codigo}</div>
            <h1 className="page-title mt-1">{loja.nome}</h1>
          </div>
          <div className="flex gap-2">
            <button className="btn-outline" onClick={() => setEditando(true)}>
              <Pencil className="h-4 w-4" /> Editar
            </button>
            <Link href={`/auditorias/nova?loja=${loja.id}`} className="btn-primary">
              <Plus className="h-4 w-4" /> Nova auditoria
            </Link>
          </div>
        </div>
        <dl className="card mt-6 grid sm:grid-cols-4">
          <div className="border-b border-linha px-5 py-4 sm:border-r sm:border-b-0">
            <dt className="text-xs text-zinc-500">Endereço</dt>
            <dd className="mt-1.5 text-sm">{loja.endereco || "—"}</dd>
          </div>
          <div className="border-b border-linha px-5 py-4 sm:border-r sm:border-b-0">
            <dt className="text-xs text-zinc-500">Responsável</dt>
            <dd className="mt-1.5 text-sm">{loja.responsavel || "—"}</dd>
          </div>
          <div className="border-b border-linha px-5 py-4 sm:border-r sm:border-b-0">
            <dt className="text-xs text-zinc-500">Auditorias</dt>
            <dd className="num mt-1.5 text-2xl leading-none font-semibold">{auditorias.length}</dd>
          </div>
          <div className="px-5 py-4">
            <dt className="text-xs text-zinc-500">Total de faltas</dt>
            <dd className="num mt-1.5 text-2xl leading-none font-semibold">{moeda(totalFaltas)}</dd>
          </div>
        </dl>
      </div>

      <h2 className="secao-titulo mb-3">Auditorias desta loja</h2>
      <div className="card">
        {auditorias.length === 0 ? (
          <Vazio titulo="Nenhuma auditoria nesta loja" />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Nº</th>
                  <th>Auditor</th>
                  <th>Início</th>
                  <th className="hidden sm:table-cell">Fim</th>
                  <th>Status</th>
                  <th className="text-right!">Itens</th>
                  <th className="text-right!">Valor</th>
                </tr>
              </thead>
              <tbody>
                {auditorias.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <Link href={`/auditorias/ver?id=${a.id}`} className="font-semibold underline-offset-4 hover:underline">
                        {folio(a.numero)}
                      </Link>
                    </td>
                    <td>{a.auditor_nome}</td>
                    <td className="text-zinc-600">{dataHora(a.data_inicio)}</td>
                    <td className="hidden text-zinc-600 sm:table-cell">{dataHora(a.data_fim)}</td>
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
      </div>

      {editando && (
        <LojaForm
          aberto
          loja={loja}
          onFechar={() => setEditando(false)}
          onSalvo={(l) => {
            setLoja(l);
            setEditando(false);
          }}
        />
      )}
    </>
  );
}
