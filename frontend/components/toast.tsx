"use client";

import { CircleCheck, CircleExclamationPoint, Info, X } from "lucide-react";
import { createContext, useCallback, useContext, useState } from "react";

type Tipo = "sucesso" | "erro" | "info";
interface Toast {
  id: number;
  tipo: Tipo;
  texto: string;
}

interface Ctx {
  sucesso: (t: string) => void;
  erro: (t: string) => void;
  info: (t: string) => void;
}

const ToastCtx = createContext<Ctx | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remover = useCallback((id: number) => setToasts((l) => l.filter((t) => t.id !== id)), []);

  const add = useCallback(
    (tipo: Tipo, texto: string) => {
      const id = Date.now() + Math.random();
      setToasts((l) => [...l.slice(-3), { id, tipo, texto }]);
      setTimeout(() => remover(id), tipo === "erro" ? 6500 : 3200);
    },
    [remover],
  );

  const ctx: Ctx = {
    sucesso: (t) => add("sucesso", t),
    erro: (t) => add("erro", t),
    info: (t) => add("info", t),
  };

  return (
    <ToastCtx.Provider value={ctx}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:right-4 sm:left-auto sm:items-end"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.tipo === "erro" ? "alert" : "status"}
            className={`anim-subir pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-md border px-4 py-3 text-sm shadow-[0_4px_16px_rgba(0,0,0,0.12)] ${
              t.tipo === "sucesso"
                ? "border-ink bg-ink text-white"
                : t.tipo === "erro"
                  ? "border-red-300 bg-red-50 text-red-900"
                  : "border-zinc-300 bg-white text-ink"
            }`}
          >
            {t.tipo === "sucesso" && <CircleCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />}
            {t.tipo === "erro" && <CircleExclamationPoint className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />}
            {t.tipo === "info" && <Info className="mt-0.5 h-4 w-4 shrink-0" />}
            <span className="flex-1">{t.texto}</span>
            <button onClick={() => remover(t.id)} className="opacity-60 hover:opacity-100" aria-label="Fechar aviso">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export function useToast() {
  const c = useContext(ToastCtx);
  if (!c) throw new Error("useToast fora do ToastProvider");
  return c;
}
