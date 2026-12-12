"use client";

import {
  ArrowLeft,
  CircleCheck,
  Copy,
  FileSpreadsheet,
  FileText,
  Lock,
  Pencil,
  Printer,
  RotateCcw,
  Search,
  Trash,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { MinuciosoForm } from "@/components/minucioso-form";
import { useToast } from "@/components/toast";
import { Campo, Carregando, Confirmar, Modal, Spinner, StatusBadge, Vazio, Folio } from "@/components/ui";
import { useUsuario } from "@/components/usuario-context";
import { agruparPorSetor, type DadosRelatorio } from "@/lib/export/dados";
import {
  dataHora,
  fromDateTimeLocal,
  mensagemErro,
  moeda,
  quantidade,
  toDateTimeLocal,
  toNumber,
} from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Auditoria, Loja, Minucioso, MinuciosoInput } from "@/lib/types";

type Ordem = "recentes" | "setor" | "valor";

export default function AuditoriaPage() {
  return (
    <Suspense fallback={<Carregando />}>
      <AuditoriaDetalhe />
    </Suspense>
  );
}

function AuditoriaDetalhe() {
  const id = useSearchParams().get("id") ?? "";
  const router = useRouter();
  const toast = useToast();
  const usuario = useUsuario();

  const [auditoria, setAuditoria] = useState<Auditoria | null>(null);
  const [loja, setLoja] = useState<Loja | null>(null);
  const [itens, setItens] = useState<Minucioso[]>([]);
  const [sugestoes, setSugestoes] = useState<{ setor: string; chefe: string }[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<Ordem>("recentes");
  const [editando, setEditando] = useState<Minucioso | null>(null);
  const [excluindo, setExcluindo] = useState<Minucioso | null>(null);
  const [confirmarFinalizar, setConfirmarFinalizar] = useState(false);
  const [confirmarReabrir, setConfirmarReabrir] = useState(false);
  const [confirmarExcluirAud, setConfirmarExcluirAud] = useState(false);
  const [editandoCab, setEditandoCab] = useState(false);
  const [exportando, setExportando] = useState<string | null>(null);

  const aberta = auditoria?.status === "em_andamento";

  const carregarItens = useCallback(async () => {
    const { data, error } = await createClient()
      .from("minuciosos")
      .select("*")
      .eq("auditoria_id", id)
      .order("created_at", { ascending: false });
    if (error) toast.erro(mensagemErro(error));
    setItens((data ?? []) as Minucioso[]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  useEffect(() => {
    (async () => {
      const sb = createClient();
      const { data: a, error } = await sb.from("auditorias").select("*").eq("id", id).maybeSingle<Auditoria>();
      if (error) toast.erro(mensagemErro(error));
      if (!a) {
        setCarregando(false);
        return;
      }
      setAuditoria(a);
      const [l] = await Promise.all([sb.from("lojas").select("*").eq("id", a.loja_id).single<Loja>(), carregarItens()]);
      setLoja(l.data);
      setCarregando(false);

      // Sugestões de setor/chefe usadas anteriormente nesta loja
      const { data: hist } = await sb
        .from("minuciosos")
        .select("setor, chefe_setor, created_at, auditorias!inner(loja_id)")
        .eq("auditorias.loja_id", a.loja_id)
        .order("created_at", { ascending: false })
        .limit(3000);
      const vistos = new Map<string, { setor: string; chefe: string }>();
      for (const h of (hist ?? []) as { setor: string; chefe_setor: string }[]) {
        const k = h.setor.trim().toLowerCase();
        if (!vistos.has(k)) vistos.set(k, { setor: h.setor.trim(), chefe: h.chefe_setor });
      }
      setSugestoes([...vistos.values()].sort((x, y) => x.setor.localeCompare(y.setor, "pt-BR")));
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Atualiza sugestões com os itens desta auditoria
  const sugestoesAtuais = useMemo(() => {
    const m = new Map(sugestoes.map((s) => [s.setor.toLowerCase(), s]));
    for (const it of [...itens].reverse()) m.set(it.setor.trim().toLowerCase(), { setor: it.setor.trim(), chefe: it.chefe_setor });
    return [...m.values()].sort((x, y) => x.setor.localeCompare(y.setor, "pt-BR"));
  }, [sugestoes, itens]);

  const filtrados = useMemo(() => {
    const t = busca.trim().toLowerCase();
    let l = t
      ? itens.filter((m) =>
          [m.setor, m.chefe_setor, m.codigo_produto, m.descricao, m.fabricante].some((v) => v.toLowerCase().includes(t)),
        )
      : itens;
    if (ordem === "setor") l = agruparPorSetor(l).flatMap((g) => g.itens);
    if (ordem === "valor") l = [...l].sort((a, b) => toNumber(b.total) - toNumber(a.total));
    return l;
  }, [itens, busca, ordem]);

  const grupos = useMemo(() => agruparPorSetor(itens), [itens]);
  const totalGeral = grupos.reduce((s, g) => s + g.total, 0);
  const qtdGeral = grupos.reduce((s, g) => s + g.quantidade, 0);
  const totalFiltrado = filtrados.reduce((s, m) => s + toNumber(m.total), 0);

  async function adicionar(dados: MinuciosoInput): Promise<boolean> {
    const { data, error } = await createClient()
      .from("minuciosos")
      .insert({ ...dados, auditoria_id: id })
      .select("*")
      .single<Minucioso>();
    if (error) {
      toast.erro(mensagemErro(error));
      return false;
    }
    setItens((l) => [data, ...l]);
    toast.sucesso(`Item ${data.codigo_produto} salvo — ${moeda(data.total)}`);
    return true;
  }

  async function atualizar(dados: MinuciosoInput): Promise<boolean> {
    if (!editando) return false;
    const { data, error } = await createClient()
      .from("minuciosos")
      .update(dados)
      .eq("id", editando.id)
      .select("*")
      .single<Minucioso>();
    if (error) {
      toast.erro(mensagemErro(error));
      return false;
    }
    setItens((l) => l.map((m) => (m.id === data.id ? data : m)));
    setEditando(null);
    toast.sucesso("Alterações salvas.");
    return true;
  }

  async function duplicar(m: Minucioso) {
    const { data, error } = await createClient()
      .from("minuciosos")
      .insert({
        auditoria_id: id,
        setor: m.setor,
        chefe_setor: m.chefe_setor,
        codigo_produto: m.codigo_produto,
        descricao: m.descricao,
        fabricante: m.fabricante,
        custo_unitario: toNumber(m.custo_unitario),
        quantidade_faltante: toNumber(m.quantidade_faltante),
      })
      .select("*")
      .single<Minucioso>();
    if (error) return toast.erro(mensagemErro(error));
    setItens((l) => [data, ...l]);
    toast.sucesso("Registro duplicado. Ajuste o que for necessário.");
    setEditando(data);
  }

  async function mudarStatus(status: "finalizada" | "em_andamento") {
    const { data, error } = await createClient()
      .from("auditorias")
      .update({ status })
      .eq("id", id)
      .select("*")
      .single<Auditoria>();
    if (error) return toast.erro(mensagemErro(error));
    setAuditoria(data);
    toast.sucesso(status === "finalizada" ? `Auditoria nº ${data.numero} finalizada.` : "Auditoria reaberta.");
  }

  async function exportar(tipo: "excel" | "pdf" | "individuais" | string, item?: Minucioso) {
    if (!auditoria || !loja) return;
    const d: DadosRelatorio = { auditoria, loja, minuciosos: itens };
    setExportando(item ? item.id : tipo);
    try {
      if (tipo === "excel") {
        const { exportarExcel } = await import("@/lib/export/excel");
        await exportarExcel(d);
      } else if (tipo === "pdf") {
        const { exportarPdfConsolidado } = await import("@/lib/export/pdf");
        await exportarPdfConsolidado(d);
      } else {
        const { exportarPdfIndividual } = await import("@/lib/export/pdf");
        await exportarPdfIndividual(d, item ? [item] : itens);
      }
      toast.sucesso("Arquivo gerado.");
    } catch (e) {
      console.error(e);
      toast.erro("Não foi possível gerar o arquivo.");
    } finally {
      setExportando(null);
    }
  }

  if (carregando) return <Carregando />;
  if (!auditoria || !loja)
    return (
      <Vazio
        titulo="Auditoria não encontrada"
        acao={
          <Link href="/auditorias" className="btn-outline">
            Voltar
          </Link>
        }
      />
    );

  const semItens = itens.length === 0;

  const acoes = (m: Minucioso) => (
    <>
      <button
        className="btn-icon"
        title="PDF individual"
        aria-label="Gerar PDF individual"
        disabled={!!exportando}
        onClick={() => exportar("individual", m)}
      >
        {exportando === m.id ? <Spinner /> : <FileText className="h-4 w-4" />}
      </button>
      {aberta && (
        <>
          <button className="btn-icon" title="Duplicar" aria-label="Duplicar registro" onClick={() => duplicar(m)}>
            <Copy className="h-4 w-4" />
          </button>
          <button className="btn-icon" title="Editar" aria-label="Editar registro" onClick={() => setEditando(m)}>
            <Pencil className="h-4 w-4" />
          </button>
          <button className="btn-icon hover:text-red-600!" title="Excluir" aria-label="Excluir registro" onClick={() => setExcluindo(m)}>
            <Trash className="h-4 w-4" />
          </button>
        </>
      )}
    </>
  );

  return (
    <>
      <Link href="/auditorias" className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Auditorias
      </Link>

      {/* Cabeçalho da auditoria */}
      <section className="mb-6 border-b border-linha pb-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <Folio numero={auditoria.numero} className="text-sm font-medium text-zinc-500" />
            <h1 className="page-title mt-1">
              <Link href={`/lojas/ver?id=${loja.id}`} className="hover:underline">
                {loja.nome}
              </Link>
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-zinc-600">
              <span>Loja {loja.codigo}</span>
              <span>Auditor: {auditoria.auditor_nome}</span>
              <StatusBadge status={auditoria.status} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button className="btn-outline" disabled={semItens || !!exportando} onClick={() => exportar("excel")}>
              {exportando === "excel" ? <Spinner /> : <FileSpreadsheet className="h-4 w-4" strokeWidth={1.75} />} Excel
            </button>
            <button className="btn-outline" disabled={semItens || !!exportando} onClick={() => exportar("pdf")}>
              {exportando === "pdf" ? <Spinner /> : <FileText className="h-4 w-4" strokeWidth={1.75} />} PDF consolidado
            </button>
            <button
              className="btn-outline"
              disabled={semItens || !!exportando}
              onClick={() => exportar("individuais")}
              title="Um PDF com uma página por minucioso, no modelo do relatório individual"
            >
              {exportando === "individuais" ? <Spinner /> : <Printer className="h-4 w-4" strokeWidth={1.75} />} PDFs individuais
            </button>
            {aberta ? (
              <button className="btn-primary" onClick={() => setConfirmarFinalizar(true)}>
                <CircleCheck className="h-4 w-4" strokeWidth={1.75} /> Finalizar
              </button>
            ) : (
              usuario.isAdmin && (
                <button className="btn-dark" onClick={() => setConfirmarReabrir(true)}>
                  <RotateCcw className="h-4 w-4" strokeWidth={1.75} /> Reabrir
                </button>
              )
            )}
          </div>
        </div>

        <dl className="card mt-6 grid grid-cols-2 md:grid-cols-6">
          {(
            [
              ["Início", dataHora(auditoria.data_inicio), false],
              ["Fim", dataHora(auditoria.data_fim), false],
              ["Itens", String(itens.length), true],
              ["Qtd. faltante", quantidade(qtdGeral), true],
            ] as const
          ).map(([rotulo, valor, numero], i) => (
            <div key={rotulo} className={`border-linha px-5 py-4 ${i % 2 === 0 ? "border-r" : "md:border-r"} border-b md:border-b-0`}>
              <dt className="text-xs text-zinc-500">{rotulo}</dt>
              <dd className={`mt-1.5 ${numero ? "num text-2xl leading-none font-semibold" : "text-sm"}`}>{valor}</dd>
            </div>
          ))}
          <div className="col-span-2 flex items-end justify-between gap-4 px-5 py-4">
            <div>
              <dt className="text-xs text-zinc-500">Valor total das faltas</dt>
              <dd className="num mt-1.5 text-[32px] leading-none font-semibold">{moeda(totalGeral)}</dd>
            </div>
            <span className="mb-1 h-1 w-8 shrink-0 bg-brand" aria-hidden />
          </div>
        </dl>

        <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
          {aberta && (
            <button className="inline-flex items-center gap-1.5 text-zinc-600 hover:text-ink" onClick={() => setEditandoCab(true)}>
              <Pencil className="h-3.5 w-3.5" /> Editar auditor / horário
            </button>
          )}
          {usuario.isAdmin && (
            <button className="inline-flex items-center gap-1.5 text-red-700 hover:text-red-800" onClick={() => setConfirmarExcluirAud(true)}>
              <Trash className="h-3.5 w-3.5" /> Excluir auditoria
            </button>
          )}
          {!aberta && (
            <span className="inline-flex items-center gap-1.5 text-zinc-500">
              <Lock className="h-3.5 w-3.5" /> Auditoria finalizada: registros bloqueados para edição
              {usuario.isAdmin ? " (reabra para alterar)." : ". Somente um administrador pode reabrir."}
            </span>
          )}
        </div>
      </section>

      {/* Cadastro rápido */}
      {aberta && (
        <section className="mb-8">
          <h2 className="secao-titulo mb-3">Registrar minucioso</h2>
          <div className="card border-t-2 border-t-ink p-5">
            <MinuciosoForm modo="rapido" sugestoes={sugestoesAtuais} rascunhoKey={`fp:rascunho:${id}`} onSalvar={adicionar} />
          </div>
        </section>
      )}

      {/* Subtotais por setor */}
      {grupos.length > 0 && (
        <section className="mb-8">
          <h2 className="secao-titulo mb-3">Subtotal por setor</h2>
          <div className="card flex overflow-x-auto">
            {grupos.map((g) => (
              <button
                key={g.setor}
                onClick={() => setBusca(busca === g.setor ? "" : g.setor)}
                aria-pressed={busca === g.setor}
                className={`min-w-48 shrink-0 border-r border-linha px-5 py-4 text-left transition-colors last:border-r-0 hover:bg-zinc-50 ${
                  busca === g.setor ? "bg-brand-soft shadow-[inset_0_-2px_0_var(--color-brand)]" : ""
                }`}
              >
                <div className="truncate text-sm font-medium">{g.setor}</div>
                <div className="num mt-2 text-xl leading-none font-semibold">{moeda(g.total)}</div>
                <div className="mt-1.5 truncate text-xs text-zinc-500">
                  {g.itens.length} {g.itens.length === 1 ? "item" : "itens"}
                  {g.chefes.length ? ` · ${g.chefes.join(", ")}` : ""}
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Lista */}
      <h2 className="secao-titulo mb-3">Minuciosos registrados</h2>
      <section className="card">
        <div className="flex flex-col gap-3 border-b border-linha p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full max-w-sm">
            <Search className="absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              className="input pl-9"
              placeholder="Pesquisar código, descrição, setor..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className="text-zinc-500">Ordenar</span>
            <select className="input w-auto" value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)}>
              <option value="recentes">Mais recentes</option>
              <option value="setor">Por setor</option>
              <option value="valor">Maior valor</option>
            </select>
          </div>
        </div>

        {semItens ? (
          <Vazio titulo="Nenhum minucioso registrado" texto={aberta ? "Use o formulário acima para registrar os produtos faltantes." : undefined} />
        ) : filtrados.length === 0 ? (
          <Vazio titulo="Nada encontrado" texto="Nenhum registro corresponde à pesquisa." />
        ) : (
          <>
            {/* Desktop/tablet: tabela */}
            <div className="hidden overflow-x-auto md:block">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Setor</th>
                    <th className="hidden lg:table-cell">Chefe</th>
                    <th>Código</th>
                    <th>Descrição</th>
                    <th className="hidden xl:table-cell">Fabricante</th>
                    <th className="text-right!">Custo</th>
                    <th className="text-right!">Qtd.</th>
                    <th className="text-right!">Total</th>
                    <th className="w-36" />
                  </tr>
                </thead>
                <tbody>
                  {filtrados.map((m) => (
                    <tr key={m.id}>
                      <td className="font-medium">{m.setor}</td>
                      <td className="hidden text-zinc-600 lg:table-cell">{m.chefe_setor || "—"}</td>
                      <td className="num font-medium">{m.codigo_produto}</td>
                      <td className="max-w-xs truncate" title={m.descricao}>
                        {m.descricao || "—"}
                      </td>
                      <td className="hidden text-zinc-600 xl:table-cell">{m.fabricante || "—"}</td>
                      <td className="num text-right">{moeda(m.custo_unitario)}</td>
                      <td className="num text-right font-semibold text-red-700">{quantidade(m.quantidade_faltante)}</td>
                      <td className="num text-right font-semibold">{moeda(m.total)}</td>
                      <td>
                        <div className="flex justify-end gap-0.5">{acoes(m)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Celular: cartões */}
            <ul className="divide-y divide-linha md:hidden">
              {filtrados.map((m) => (
                <li key={m.id} className="px-4 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="num text-sm font-semibold">{m.codigo_produto}</div>
                      <div className="truncate text-sm">{m.descricao || "—"}</div>
                      <div className="text-xs text-zinc-500">
                        {m.setor}
                        {m.chefe_setor ? ` · ${m.chefe_setor}` : ""}
                        {m.fabricante ? ` · ${m.fabricante}` : ""}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-semibold tabular-nums">{moeda(m.total)}</div>
                      <div className="text-xs text-zinc-500 tabular-nums">
                        {moeda(m.custo_unitario)} × <span className="font-semibold text-red-700">{quantidade(m.quantidade_faltante)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-1 -mr-1 flex justify-end gap-0.5">{acoes(m)}</div>
                </li>
              ))}
            </ul>

            <div data-testid="total-lista" className="flex items-center justify-between gap-6 border-t-2 border-ink px-4 py-3.5 font-semibold md:justify-end">
              <span className="text-sm font-medium text-zinc-600">
                {busca ? `Total filtrado (${filtrados.length} itens)` : `Total geral (${itens.length} itens)`}
              </span>
              <span className="num text-xl">{moeda(totalFiltrado)}</span>
            </div>
          </>
        )}
      </section>

      {/* Modais */}
      <Modal aberto={!!editando} titulo="Editar minucioso" onFechar={() => setEditando(null)} largura="max-w-5xl">
        {editando && (
          <MinuciosoForm
            key={editando.id}
            modo="editar"
            inicial={editando}
            sugestoes={sugestoesAtuais}
            onSalvar={atualizar}
            onCancelar={() => setEditando(null)}
          />
        )}
      </Modal>

      <Confirmar
        aberto={!!excluindo}
        perigo
        titulo="Excluir minucioso"
        textoConfirmar="Excluir"
        mensagem={
          <>
            Excluir o item <strong>{excluindo?.codigo_produto}</strong> — {excluindo?.descricao || "sem descrição"} (
            {moeda(excluindo?.total)})?
          </>
        }
        onFechar={() => setExcluindo(null)}
        onConfirmar={async () => {
          if (!excluindo) return;
          const { error } = await createClient().from("minuciosos").delete().eq("id", excluindo.id);
          if (error) toast.erro(mensagemErro(error));
          else {
            setItens((l) => l.filter((m) => m.id !== excluindo.id));
            toast.sucesso("Registro excluído.");
          }
          setExcluindo(null);
        }}
      />

      <Confirmar
        aberto={confirmarFinalizar}
        titulo="Finalizar auditoria"
        textoConfirmar="Finalizar auditoria"
        mensagem={
          <div className="space-y-3">
            <p>Confira os valores antes de finalizar. Depois de finalizada, os minuciosos ficam bloqueados para edição.</p>
            <div className="rounded-lg bg-zinc-50 p-3">
              <div className="flex justify-between">
                <span>Itens</span>
                <strong>{itens.length}</strong>
              </div>
              <div className="flex justify-between">
                <span>Setores</span>
                <strong>{grupos.length}</strong>
              </div>
              <div className="flex justify-between">
                <span>Valor total</span>
                <strong>{moeda(totalGeral)}</strong>
              </div>
            </div>
          </div>
        }
        onFechar={() => setConfirmarFinalizar(false)}
        onConfirmar={async () => {
          await mudarStatus("finalizada");
          setConfirmarFinalizar(false);
        }}
      />

      <Confirmar
        aberto={confirmarReabrir}
        titulo="Reabrir auditoria"
        textoConfirmar="Reabrir"
        mensagem="A auditoria voltará para 'em andamento' e os minuciosos poderão ser alterados novamente."
        onFechar={() => setConfirmarReabrir(false)}
        onConfirmar={async () => {
          await mudarStatus("em_andamento");
          setConfirmarReabrir(false);
        }}
      />

      <Confirmar
        aberto={confirmarExcluirAud}
        perigo
        titulo="Excluir auditoria"
        textoConfirmar="Excluir definitivamente"
        mensagem={
          <>
            Excluir a auditoria <strong>nº {auditoria.numero}</strong> e seus <strong>{itens.length}</strong> minucioso(s)? A exclusão
            fica registrada no histórico, mas os dados não poderão ser recuperados pelo sistema.
          </>
        }
        onFechar={() => setConfirmarExcluirAud(false)}
        onConfirmar={async () => {
          const { error } = await createClient().from("auditorias").delete().eq("id", id);
          if (error) return toast.erro(mensagemErro(error));
          toast.sucesso("Auditoria excluída.");
          router.replace("/auditorias");
        }}
      />

      {editandoCab && (
        <EditarCabecalho
          auditoria={auditoria}
          onFechar={() => setEditandoCab(false)}
          onSalvo={(a) => {
            setAuditoria(a);
            setEditandoCab(false);
          }}
        />
      )}
    </>
  );
}

function EditarCabecalho({
  auditoria,
  onFechar,
  onSalvo,
}: {
  auditoria: Auditoria;
  onFechar: () => void;
  onSalvo: (a: Auditoria) => void;
}) {
  const toast = useToast();
  const [auditor, setAuditor] = useState(auditoria.auditor_nome);
  const [inicio, setInicio] = useState(toDateTimeLocal(auditoria.data_inicio));
  const [ocupado, setOcupado] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!auditor.trim()) return toast.erro("Informe o auditor.");
    setOcupado(true);
    const { data, error } = await createClient()
      .from("auditorias")
      .update({ auditor_nome: auditor.trim(), data_inicio: fromDateTimeLocal(inicio) })
      .eq("id", auditoria.id)
      .select("*")
      .single<Auditoria>();
    setOcupado(false);
    if (error) return toast.erro(mensagemErro(error));
    toast.sucesso("Dados da auditoria atualizados.");
    onSalvo(data);
  }

  return (
    <Modal aberto titulo="Dados da auditoria" onFechar={onFechar}>
      <form onSubmit={salvar} className="space-y-4">
        <Campo label="Auditor responsável">
          <input className="input" value={auditor} onChange={(e) => setAuditor(e.target.value)} required />
        </Campo>
        <Campo label="Data e horário de início">
          <input className="input" type="datetime-local" value={inicio} onChange={(e) => setInicio(e.target.value)} required />
        </Campo>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onFechar}>
            Cancelar
          </button>
          <button className="btn-primary" disabled={ocupado}>
            {ocupado && <Spinner />} Salvar
          </button>
        </div>
      </form>
    </Modal>
  );
}
