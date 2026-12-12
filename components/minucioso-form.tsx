"use client";

import { PackageSearch, Save } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Spinner } from "@/components/ui";
import { calcTotal, moeda, parseDecimalBR, toNumber } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Minucioso, MinuciosoInput } from "@/lib/types";

interface Valores {
  setor: string;
  chefe_setor: string;
  codigo_produto: string;
  descricao: string;
  fabricante: string;
  custo: string;
  qtd: string;
}

const VAZIO: Valores = { setor: "", chefe_setor: "", codigo_produto: "", descricao: "", fabricante: "", custo: "", qtd: "" };

function deMinucioso(m: Minucioso): Valores {
  const f = (n: number | string) => String(toNumber(n)).replace(".", ",");
  return {
    setor: m.setor,
    chefe_setor: m.chefe_setor,
    codigo_produto: m.codigo_produto,
    descricao: m.descricao,
    fabricante: m.fabricante,
    custo: toNumber(m.custo_unitario).toFixed(2).replace(".", ","),
    qtd: f(m.quantidade_faltante),
  };
}

export function MinuciosoForm({
  modo,
  inicial,
  sugestoes,
  rascunhoKey,
  onSalvar,
  onCancelar,
}: {
  modo: "rapido" | "editar";
  inicial?: Minucioso;
  sugestoes: { setor: string; chefe: string }[];
  rascunhoKey?: string;
  onSalvar: (dados: MinuciosoInput) => Promise<boolean>;
  onCancelar?: () => void;
}) {
  const chefesPorSetor: Record<string, string> = {};
  for (const s of sugestoes) if (s.chefe) chefesPorSetor[s.setor.trim().toLowerCase()] = s.chefe;
  const [v, setV] = useState<Valores>(inicial ? deMinucioso(inicial) : VAZIO);
  const [ocupado, setOcupado] = useState(false);
  const [buscandoProduto, setBuscandoProduto] = useState(false);
  const [dicaProduto, setDicaProduto] = useState<string | null>(null);
  const [rascunhoSalvo, setRascunhoSalvo] = useState(false);
  const [erros, setErros] = useState<Partial<Record<keyof Valores, string>>>({});
  const codigoRef = useRef<HTMLInputElement>(null);
  const setorRef = useRef<HTMLInputElement>(null);
  const restaurado = useRef(false);

  // Restaura rascunho salvo automaticamente
  useEffect(() => {
    if (!rascunhoKey || restaurado.current) return;
    restaurado.current = true;
    try {
      const raw = localStorage.getItem(rascunhoKey);
      if (raw) {
        const r = JSON.parse(raw) as Valores;
        if (Object.values(r).some((x) => x)) setV({ ...VAZIO, ...r });
      }
    } catch {
      /* rascunho inválido: ignora */
    }
  }, [rascunhoKey]);

  // Salvamento automático do rascunho
  useEffect(() => {
    if (!rascunhoKey || !restaurado.current) return;
    const t = setTimeout(() => {
      localStorage.setItem(rascunhoKey, JSON.stringify(v));
      if (Object.values(v).some((x) => x)) setRascunhoSalvo(true);
    }, 400);
    return () => clearTimeout(t);
  }, [v, rascunhoKey]);

  const custo = parseDecimalBR(v.custo);
  const qtd = parseDecimalBR(v.qtd);
  const total = custo !== null && qtd !== null ? calcTotal(custo, qtd) : null;

  const set = (k: keyof Valores) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setV((s) => ({ ...s, [k]: e.target.value }));
    if (erros[k]) setErros((x) => ({ ...x, [k]: undefined }));
  };

  function aoMudarSetor(e: React.ChangeEvent<HTMLInputElement>) {
    const setor = e.target.value;
    setV((s) => {
      const sugerido = chefesPorSetor[setor.trim().toLowerCase()];
      const chefeEraSugerido = !s.chefe_setor || Object.values(chefesPorSetor).includes(s.chefe_setor);
      return { ...s, setor, chefe_setor: sugerido && chefeEraSugerido ? sugerido : s.chefe_setor };
    });
    if (erros.setor) setErros((x) => ({ ...x, setor: undefined }));
  }

  async function buscarProduto() {
    const codigo = v.codigo_produto.trim();
    setDicaProduto(null);
    if (!codigo) return;
    setBuscandoProduto(true);
    const { data } = await createClient()
      .from("produtos")
      .select("descricao, fabricante, custo_unitario")
      .eq("codigo", codigo)
      .maybeSingle();
    setBuscandoProduto(false);
    if (!data) return;
    setV((s) => ({
      ...s,
      descricao: s.descricao || data.descricao,
      fabricante: s.fabricante || data.fabricante,
      custo: s.custo || toNumber(data.custo_unitario).toFixed(2).replace(".", ","),
    }));
    setDicaProduto("Dados preenchidos a partir do último registro deste código.");
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const novosErros: typeof erros = {};
    if (!v.setor.trim()) novosErros.setor = "Informe o setor";
    if (!v.codigo_produto.trim()) novosErros.codigo_produto = "Informe o código";
    if (custo === null || custo < 0) novosErros.custo = "Custo inválido";
    if (qtd === null || qtd <= 0) novosErros.qtd = "Quantidade inválida";
    setErros(novosErros);
    if (Object.keys(novosErros).length) return;

    setOcupado(true);
    const ok = await onSalvar({
      setor: v.setor.trim(),
      chefe_setor: v.chefe_setor.trim(),
      codigo_produto: v.codigo_produto.trim(),
      descricao: v.descricao.trim(),
      fabricante: v.fabricante.trim(),
      custo_unitario: Math.round(custo! * 100) / 100,
      quantidade_faltante: qtd!,
    });
    setOcupado(false);
    if (ok && modo === "rapido") {
      // Mantém setor e chefe para agilizar o próximo item
      setV((s) => ({ ...VAZIO, setor: s.setor, chefe_setor: s.chefe_setor }));
      setDicaProduto(null);
      setRascunhoSalvo(false);
      if (rascunhoKey) localStorage.removeItem(rascunhoKey);
      setTimeout(() => (v.setor ? codigoRef : setorRef).current?.focus(), 0);
    }
  }

  function limpar() {
    setV(VAZIO);
    setErros({});
    setDicaProduto(null);
    setRascunhoSalvo(false);
    if (rascunhoKey) localStorage.removeItem(rascunhoKey);
    setorRef.current?.focus();
  }

  const err = (k: keyof Valores) => (erros[k] ? "border-red-500! ring-2 ring-red-200" : "");
  const listId = `setores-${modo}`;

  return (
    <form onSubmit={enviar} noValidate>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-12">
        <label className="block lg:col-span-3">
          <span className="label">Setor *</span>
          <input
            ref={setorRef}
            className={`input ${err("setor")}`}
            value={v.setor}
            onChange={aoMudarSetor}
            list={listId}
            autoComplete="off"
            placeholder="Ex.: 3º andar"
            autoFocus={modo === "rapido"}
          />
          <datalist id={listId}>
            {sugestoes.map((s) => (
              <option key={s.setor} value={s.setor}>
                {s.chefe}
              </option>
            ))}
          </datalist>
        </label>
        <label className="block lg:col-span-3">
          <span className="label">Chefe do setor</span>
          <input className="input" value={v.chefe_setor} onChange={set("chefe_setor")} autoComplete="off" />
        </label>
        <label className="block lg:col-span-2">
          <span className="label flex items-center gap-1">
            Código do produto * {buscandoProduto && <Spinner className="h-3 w-3" />}
          </span>
          <input
            ref={codigoRef}
            className={`input font-mono ${err("codigo_produto")}`}
            value={v.codigo_produto}
            onChange={set("codigo_produto")}
            onBlur={buscarProduto}
            autoComplete="off"
            inputMode="text"
          />
        </label>
        <label className="block lg:col-span-4">
          <span className="label">Descrição</span>
          <input className="input" value={v.descricao} onChange={set("descricao")} autoComplete="off" />
        </label>
        <label className="block lg:col-span-3">
          <span className="label">Fabricante</span>
          <input className="input" value={v.fabricante} onChange={set("fabricante")} autoComplete="off" />
        </label>
        <label className="block lg:col-span-3">
          <span className="label">Custo unitário (R$) *</span>
          <input
            className={`input text-right tabular-nums ${err("custo")}`}
            value={v.custo}
            onChange={set("custo")}
            inputMode="decimal"
            placeholder="0,00"
            autoComplete="off"
          />
        </label>
        <label className="block lg:col-span-2">
          <span className="label">Qtd. faltante *</span>
          <input
            className={`input text-right tabular-nums ${err("qtd")}`}
            value={v.qtd}
            onChange={set("qtd")}
            inputMode="decimal"
            placeholder="0"
            autoComplete="off"
          />
        </label>
        <div className="lg:col-span-2">
          <span className="label">Total</span>
          <div className="flex h-[38px] items-center justify-end rounded-lg bg-ink px-3 font-semibold text-brand tabular-nums">
            {total !== null ? moeda(total) : "—"}
          </div>
        </div>
        <div className="flex items-end sm:col-span-2 lg:col-span-2">
          <button className="btn-primary h-[38px] w-full" disabled={ocupado}>
            {ocupado ? <Spinner /> : <Save className="h-4 w-4" />}
            {modo === "rapido" ? "Adicionar" : "Salvar"}
          </button>
        </div>
      </div>

      <div className="mt-3 flex min-h-5 flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {Object.values(erros).filter(Boolean).length > 0 && (
            <span className="font-semibold text-red-600">{Object.values(erros).filter(Boolean).join(" · ")}</span>
          )}
          {dicaProduto && (
            <span className="inline-flex items-center gap-1 text-emerald-700">
              <PackageSearch className="h-3.5 w-3.5" /> {dicaProduto}
            </span>
          )}
          {modo === "rapido" && rascunhoSalvo && <span>Rascunho salvo automaticamente neste aparelho.</span>}
          {modo === "rapido" && <span className="hidden md:inline">Enter salva o item. Total = custo × quantidade faltante.</span>}
        </div>
        {modo === "rapido" ? (
          <button type="button" onClick={limpar} className="font-semibold text-zinc-500 hover:text-ink">
            Limpar campos
          </button>
        ) : (
          <button type="button" onClick={onCancelar} className="btn-outline">
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}
