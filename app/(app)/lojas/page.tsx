"use client";

import { Pencil, Plus, Search, Trash } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LojaForm } from "@/components/loja-form";
import { useToast } from "@/components/toast";
import { Cabecalho, Carregando, Confirmar, Vazio } from "@/components/ui";
import { mensagemErro } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Loja } from "@/lib/types";

type LojaLista = Loja & { auditorias: { count: number }[] };

export default function LojasPage() {
  const toast = useToast();
  const [lojas, setLojas] = useState<LojaLista[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [editando, setEditando] = useState<Loja | null | "nova">(null);
  const [excluindo, setExcluindo] = useState<LojaLista | null>(null);

  async function carregar() {
    const { data, error } = await createClient().from("lojas").select("*, auditorias(count)").order("codigo");
    if (error) toast.erro(mensagemErro(error));
    setLojas((data ?? []) as LojaLista[]);
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtradas = useMemo(() => {
    const t = busca.trim().toLowerCase();
    if (!t) return lojas;
    return lojas.filter((l) => [l.codigo, l.nome, l.endereco, l.responsavel].some((v) => v.toLowerCase().includes(t)));
  }, [lojas, busca]);

  return (
    <>
      <Cabecalho
        titulo="Lojas"
        sub={`${lojas.length} loja(s) cadastrada(s)`}
        acoes={
          <button className="btn-primary" onClick={() => setEditando("nova")}>
            <Plus className="h-4 w-4" /> Nova loja
          </button>
        }
      />

      <div className="card">
        <div className="border-b border-zinc-200 p-4">
          <div className="relative max-w-sm">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              className="input pl-9"
              placeholder="Buscar por código, nome, endereço..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
        </div>
        {carregando ? (
          <Carregando />
        ) : filtradas.length === 0 ? (
          <Vazio
            titulo={lojas.length ? "Nenhuma loja encontrada" : "Nenhuma loja cadastrada"}
            texto={lojas.length ? "Tente outro termo de busca." : "Cadastre a primeira loja para abrir auditorias."}
            acao={
              !lojas.length && (
                <button className="btn-primary" onClick={() => setEditando("nova")}>
                  <Plus className="h-4 w-4" /> Cadastrar loja
                </button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Nome</th>
                  <th className="hidden md:table-cell">Endereço</th>
                  <th className="hidden sm:table-cell">Responsável</th>
                  <th className="text-right!">Auditorias</th>
                  <th className="w-24" />
                </tr>
              </thead>
              <tbody>
                {filtradas.map((l) => (
                  <tr key={l.id}>
                    <td className="font-mono font-semibold">{l.codigo}</td>
                    <td>
                      <Link href={`/lojas/ver?id=${l.id}`} className="font-semibold underline-offset-4 hover:underline">
                        {l.nome}
                      </Link>
                    </td>
                    <td className="hidden text-zinc-600 md:table-cell">{l.endereco || "—"}</td>
                    <td className="hidden text-zinc-600 sm:table-cell">{l.responsavel || "—"}</td>
                    <td className="text-right tabular-nums">{l.auditorias?.[0]?.count ?? 0}</td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <button className="btn-icon" title="Editar" aria-label={`Editar loja ${l.nome}`} onClick={() => setEditando(l)}>
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          className="btn-icon hover:text-red-600!"
                          title="Excluir"
                          aria-label={`Excluir loja ${l.nome}`}
                          onClick={() => setExcluindo(l)}
                        >
                          <Trash className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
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
          loja={editando === "nova" ? null : editando}
          onFechar={() => setEditando(null)}
          onSalvo={() => {
            setEditando(null);
            carregar();
          }}
        />
      )}

      <Confirmar
        aberto={!!excluindo}
        perigo
        titulo="Excluir loja"
        textoConfirmar="Excluir"
        mensagem={
          (excluindo?.auditorias?.[0]?.count ?? 0) > 0 ? (
            <>
              A loja <strong>{excluindo?.nome}</strong> possui auditorias registradas e por isso não pode ser excluída. O histórico
              precisa ser preservado.
            </>
          ) : (
            <>
              Excluir a loja <strong>{excluindo?.nome}</strong>? Esta ação não pode ser desfeita.
            </>
          )
        }
        onFechar={() => setExcluindo(null)}
        onConfirmar={async () => {
          if (!excluindo) return;
          const { error } = await createClient().from("lojas").delete().eq("id", excluindo.id);
          if (error) {
            toast.erro(mensagemErro(error));
          } else {
            toast.sucesso("Loja excluída.");
            carregar();
          }
          setExcluindo(null);
        }}
      />
    </>
  );
}
