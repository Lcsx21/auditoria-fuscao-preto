"use client";

import { Plus, Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Botao, BotaoEditar, BotaoExcluir, BotaoVisualizar } from "@/components/botao";
import { LojaForm } from "@/components/loja-form";
import { Paginacao, ThOrdenavel, useTabela } from "@/components/tabela";
import { useToast } from "@/components/toast";
import { Cabecalho, Carregando, Confirmar, Vazio } from "@/components/ui";
import { mensagemErro } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Loja } from "@/lib/types";

type LojaLista = Loja & { auditorias: { status: string }[] };
type Situacao = "" | "andamento" | "com" | "sem";

const SITUACOES: { valor: Situacao; rotulo: string }[] = [
  { valor: "", rotulo: "Todas" },
  { valor: "andamento", rotulo: "Com auditoria aberta" },
  { valor: "com", rotulo: "Já auditadas" },
  { valor: "sem", rotulo: "Sem auditorias" },
];

const total = (l: LojaLista) => l.auditorias?.length ?? 0;
const abertas = (l: LojaLista) => l.auditorias?.filter((a) => a.status === "em_andamento").length ?? 0;

export default function LojasPage() {
  const toast = useToast();
  const router = useRouter();
  const [lojas, setLojas] = useState<LojaLista[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [situacao, setSituacao] = useState<Situacao>("");
  const [editando, setEditando] = useState<Loja | null | "nova">(null);
  const [excluindo, setExcluindo] = useState<LojaLista | null>(null);

  async function carregar() {
    const { data, error } = await createClient().from("lojas").select("*, auditorias(status)").order("codigo");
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
    return lojas.filter((l) => {
      if (situacao === "andamento" && abertas(l) === 0) return false;
      if (situacao === "com" && total(l) === 0) return false;
      if (situacao === "sem" && total(l) > 0) return false;
      return !t || [l.codigo, l.nome, l.endereco, l.responsavel].some((v) => (v ?? "").toLowerCase().includes(t));
    });
  }, [lojas, busca, situacao]);

  const tabela = useTabela(
    filtradas,
    { codigo: (l) => l.codigo, nome: (l) => l.nome, responsavel: (l) => l.responsavel || null, auditorias: total },
    { chave: "codigo", asc: true },
  );
  const th = { ordem: tabela.ordem, onOrdenar: tabela.ordenar };
  const contagem = (s: Situacao) => (s === "" ? lojas.length : lojas.filter((l) => (s === "andamento" ? abertas(l) > 0 : s === "com" ? total(l) > 0 : total(l) === 0)).length);

  return (
    <>
      <Cabecalho
        titulo="Lojas"
        sub={`${lojas.length} loja(s) cadastrada(s)`}
        acoes={
          <Botao variante="principal" icone={Plus} onClick={() => setEditando("nova")}>
            Nova loja
          </Botao>
        }
      />

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-linha p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              className="input pl-9"
              placeholder="Buscar por código, nome, endereço..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar lojas"
            />
          </div>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por situação">
            {SITUACOES.map((s) => (
              <button
                key={s.valor}
                type="button"
                aria-pressed={situacao === s.valor}
                onClick={() => setSituacao(s.valor)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm transition-colors ${
                  situacao === s.valor ? "border-ink bg-ink text-white" : "border-linha bg-white text-zinc-600 hover:border-zinc-400 hover:text-ink"
                }`}
              >
                {s.rotulo}
                <span className={`num text-xs ${situacao === s.valor ? "text-brand" : "text-zinc-400"}`}>{contagem(s.valor)}</span>
              </button>
            ))}
          </div>
        </div>
        {carregando ? (
          <Carregando />
        ) : filtradas.length === 0 ? (
          <Vazio
            titulo={lojas.length ? "Nenhuma loja encontrada" : "Nenhuma loja cadastrada"}
            texto={lojas.length ? "Tente outro termo de busca ou outro filtro." : "Cadastre a primeira loja para abrir auditorias."}
            acao={
              !lojas.length && (
                <Botao variante="principal" icone={Plus} onClick={() => setEditando("nova")}>
                  Cadastrar loja
                </Botao>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela">
              <thead>
                <tr>
                  <ThOrdenavel chave="codigo" {...th}>Código</ThOrdenavel>
                  <ThOrdenavel chave="nome" {...th}>Nome</ThOrdenavel>
                  <th className="hidden md:table-cell">Endereço</th>
                  <ThOrdenavel chave="responsavel" {...th} className="hidden sm:table-cell">Responsável</ThOrdenavel>
                  <ThOrdenavel chave="auditorias" {...th} direita>Auditorias</ThOrdenavel>
                  <th className="w-24 sm:w-32">
                    <span className="sr-only">Ações</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {tabela.linhas.map((l) => (
                  <tr key={l.id}>
                    <td className="num font-semibold">{l.codigo}</td>
                    <td>
                      <Link href={`/lojas/ver?id=${l.id}`} className="font-semibold underline-offset-4 hover:underline">
                        {l.nome}
                      </Link>
                      {abertas(l) > 0 && (
                        <span className="ml-2 inline-flex items-center gap-1 rounded bg-brand-soft px-1.5 py-0.5 text-[11px] font-medium text-ink">
                          {abertas(l)} em andamento
                        </span>
                      )}
                    </td>
                    <td className="hidden text-zinc-600 md:table-cell">{l.endereco || "—"}</td>
                    <td className="hidden text-zinc-600 sm:table-cell">{l.responsavel || "—"}</td>
                    <td className="num text-right">{total(l)}</td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <BotaoVisualizar className="max-sm:hidden!" rotulo={`Ver histórico da loja ${l.nome}`} onClick={() => router.push(`/lojas/ver?id=${l.id}`)} />
                        <BotaoEditar rotulo={`Editar loja ${l.nome}`} onClick={() => setEditando(l)} />
                        <BotaoExcluir rotulo={`Excluir loja ${l.nome}`} onClick={() => setExcluindo(l)} />
                      </div>
                    </td>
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
            rotulo={["loja", "lojas"]}
          />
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
          excluindo && total(excluindo) > 0 ? (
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
