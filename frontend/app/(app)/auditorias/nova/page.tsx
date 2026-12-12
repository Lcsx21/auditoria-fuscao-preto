"use client";

import { ArrowLeft, Plus } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { LojaForm } from "@/components/loja-form";
import { useToast } from "@/components/toast";
import { Cabecalho, Campo, Carregando, Spinner } from "@/components/ui";
import { useUsuario } from "@/components/usuario-context";
import { fromDateTimeLocal, mensagemErro, toDateTimeLocal } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Loja } from "@/lib/types";

function Formulario() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const usuario = useUsuario();
  const [lojas, setLojas] = useState<Loja[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [lojaId, setLojaId] = useState(params.get("loja") ?? "");
  const [auditor, setAuditor] = useState(usuario.nome);
  const [inicio, setInicio] = useState(toDateTimeLocal(new Date()));
  const [ocupado, setOcupado] = useState(false);
  const [novaLoja, setNovaLoja] = useState(false);
  const [abertas, setAbertas] = useState<{ id: string; numero: number }[]>([]);

  useEffect(() => {
    createClient()
      .from("lojas")
      .select("*")
      .order("codigo")
      .then(({ data, error }) => {
        if (error) toast.erro(mensagemErro(error));
        setLojas(data ?? []);
        setCarregando(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!lojaId) return setAbertas([]);
    createClient()
      .from("auditorias")
      .select("id, numero")
      .eq("loja_id", lojaId)
      .eq("status", "em_andamento")
      .then(({ data }) => setAbertas(data ?? []));
  }, [lojaId]);

  async function abrir(e: React.FormEvent) {
    e.preventDefault();
    if (!lojaId) return toast.erro("Selecione a loja.");
    if (!auditor.trim()) return toast.erro("Informe o auditor responsável.");
    setOcupado(true);
    const { data, error } = await createClient()
      .from("auditorias")
      .insert({ loja_id: lojaId, auditor_nome: auditor.trim(), data_inicio: fromDateTimeLocal(inicio) })
      .select("id, numero")
      .single();
    if (error) {
      setOcupado(false);
      return toast.erro(mensagemErro(error));
    }
    toast.sucesso(`Auditoria nº ${data.numero} aberta.`);
    router.push(`/auditorias/ver?id=${data.id}`);
  }

  if (carregando) return <Carregando />;

  return (
    <>
      <Link href="/auditorias" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Auditorias
      </Link>
      <Cabecalho titulo="Nova auditoria" sub="Escolha a loja, confirme o auditor e o horário de início." />

      <form onSubmit={abrir} className="card max-w-2xl space-y-5 p-6">
        <Campo label="Loja *">
          <div className="flex gap-2">
            <select className="input" value={lojaId} onChange={(e) => setLojaId(e.target.value)} required autoFocus>
              <option value="">Selecione a loja...</option>
              {lojas.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.codigo} — {l.nome}
                </option>
              ))}
            </select>
            <button type="button" className="btn-outline" onClick={() => setNovaLoja(true)} title="Cadastrar loja">
              <Plus className="h-4 w-4" /> <span className="hidden sm:inline">Loja</span>
            </button>
          </div>
        </Campo>

        {abertas.length > 0 && (
          <div className="border-l-4 border-brand bg-white px-4 py-3 text-sm ring-1 ring-linha">
            Esta loja já tem auditoria em andamento:{" "}
            {abertas.map((a, i) => (
              <span key={a.id}>
                {i > 0 && ", "}
                <Link href={`/auditorias/ver?id=${a.id}`} className="font-semibold underline">
                  nº {a.numero}
                </Link>
              </span>
            ))}
            . Você pode continuar nela ou abrir outra.
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <Campo label="Auditor responsável *">
            <input className="input" value={auditor} onChange={(e) => setAuditor(e.target.value)} required maxLength={120} />
          </Campo>
          <Campo label="Data e horário de início *">
            <input className="input" type="datetime-local" value={inicio} onChange={(e) => setInicio(e.target.value)} required />
          </Campo>
        </div>

        <div className="flex justify-end gap-2 border-t border-zinc-100 pt-5">
          <Link href="/auditorias" className="btn-outline">
            Cancelar
          </Link>
          <button className="btn-primary px-6" disabled={ocupado}>
            {ocupado && <Spinner />} Abrir auditoria
          </button>
        </div>
      </form>

      {novaLoja && (
        <LojaForm
          aberto
          loja={null}
          onFechar={() => setNovaLoja(false)}
          onSalvo={(l) => {
            setLojas((ls) => [...ls, l].sort((a, b) => a.codigo.localeCompare(b.codigo)));
            setLojaId(l.id);
            setNovaLoja(false);
          }}
        />
      )}
    </>
  );
}

export default function NovaAuditoriaPage() {
  return (
    <Suspense fallback={<Carregando />}>
      <Formulario />
    </Suspense>
  );
}
