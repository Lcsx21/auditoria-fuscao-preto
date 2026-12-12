"use client";

import { LoaderCircle, TriangleExclamationPoint, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return <LoaderCircle className={`animate-spin ${className}`} aria-hidden />;
}

export function Carregando({ texto = "Carregando..." }: { texto?: string }) {
  return (
    <div className="flex items-center justify-center gap-2 py-16 text-sm text-zinc-500">
      <Spinner /> {texto}
    </div>
  );
}

export function Vazio({ titulo, texto, acao }: { titulo: string; texto?: string; acao?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <p className="text-[15px] font-semibold text-ink">{titulo}</p>
      {texto && <p className="mt-1 max-w-md text-sm text-zinc-500">{texto}</p>}
      {acao && <div className="mt-4">{acao}</div>}
    </div>
  );
}

/** Situação da auditoria: marcador quadrado + texto, sem pílula colorida. */
export function StatusBadge({ status, escuro = false }: { status: "em_andamento" | "finalizada"; escuro?: boolean }) {
  const finalizada = status === "finalizada";
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${escuro ? "text-zinc-300" : "text-zinc-700"}`}>
      <span className={`h-2 w-2 ${finalizada ? (escuro ? "bg-zinc-400" : "bg-zinc-500") : "bg-brand"}`} />
      {finalizada ? "Finalizada" : "Em andamento"}
    </span>
  );
}

/** Número da auditoria como numeração de documento: Nº 0002. */
export function folio(numero: number | string) {
  return `Nº ${String(numero).padStart(4, "0")}`;
}

export function Folio({ numero, className = "" }: { numero: number | string; className?: string }) {
  return <span className={`num whitespace-nowrap ${className}`}>{folio(numero)}</span>;
}

export function Modal({
  aberto,
  titulo,
  onFechar,
  children,
  largura = "max-w-lg",
}: {
  aberto: boolean;
  titulo: string;
  onFechar: () => void;
  children: React.ReactNode;
  largura?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // Guarda a função mais recente sem reexecutar o efeito: se a tela de trás
  // atualizar enquanto a pessoa digita, o foco não pode pular para o 1º campo.
  const fecharRef = useRef(onFechar);
  useEffect(() => {
    fecharRef.current = onFechar;
  });
  useEffect(() => {
    if (!aberto) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && fecharRef.current();
    document.addEventListener("keydown", onKey);
    const t = setTimeout(() => {
      // Só foca o 1º campo se a pessoa ainda não clicou/digitou em outro.
      if (ref.current?.contains(document.activeElement)) return;
      ref.current?.querySelector<HTMLElement>("input,select,textarea,button[data-autofocus]")?.focus();
    }, 30);
    return () => {
      document.removeEventListener("keydown", onKey);
      clearTimeout(t);
    };
  }, [aberto]);

  if (!aberto) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 p-0 sm:items-center sm:p-4">
      <div className="absolute inset-0" onClick={onFechar} aria-hidden />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        className={`relative max-h-[92dvh] w-full ${largura} overflow-y-auto rounded-t-lg border-t-4 border-ink bg-white sm:rounded-md`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-5 py-3.5">
          <h2 className="text-base font-semibold">{titulo}</h2>
          <button onClick={onFechar} className="btn-icon" aria-label="Fechar">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Confirmar({
  aberto,
  titulo,
  mensagem,
  textoConfirmar = "Confirmar",
  perigo = false,
  onConfirmar,
  onFechar,
}: {
  aberto: boolean;
  titulo: string;
  mensagem: React.ReactNode;
  textoConfirmar?: string;
  perigo?: boolean;
  onConfirmar: () => Promise<void> | void;
  onFechar: () => void;
}) {
  const [ocupado, setOcupado] = useState(false);
  return (
    <Modal aberto={aberto} titulo={titulo} onFechar={() => !ocupado && onFechar()} largura="max-w-md">
      <div className="flex gap-3">
        {perigo && <TriangleExclamationPoint className="h-6 w-6 shrink-0 text-red-600" />}
        <div className="text-sm text-zinc-700">{mensagem}</div>
      </div>
      <div className="mt-6 flex justify-end gap-2">
        <button className="btn-outline" onClick={onFechar} disabled={ocupado}>
          Cancelar
        </button>
        <button
          data-autofocus
          className={perigo ? "btn-danger" : "btn-dark"}
          disabled={ocupado}
          onClick={async () => {
            setOcupado(true);
            try {
              await onConfirmar();
            } finally {
              setOcupado(false);
            }
          }}
        >
          {ocupado && <Spinner />} {textoConfirmar}
        </button>
      </div>
    </Modal>
  );
}

export function Campo({
  label,
  children,
  className = "",
  dica,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
  dica?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
      {dica && <span className="mt-1 block text-xs text-zinc-500">{dica}</span>}
    </label>
  );
}

export function Cabecalho({
  titulo,
  sub,
  acoes,
}: {
  titulo: string;
  sub?: React.ReactNode;
  acoes?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-col gap-3 border-b border-linha pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="page-title">{titulo}</h1>
        {sub && <div className="mt-1.5 text-sm text-zinc-500">{sub}</div>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </div>
  );
}
