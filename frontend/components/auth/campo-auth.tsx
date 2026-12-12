"use client";

import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import { useId, useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  icone: LucideIcon;
  /** Texto de apoio abaixo do campo (some quando há erro). */
  dica?: string;
  /** Mensagem de validação: deixa o campo vermelho e é lida por leitores de tela. */
  erro?: string;
  /** Mostra o botão de ver/ocultar senha. */
  senha?: boolean;
};

/** Campo das telas de acesso: rótulo, ícone, destaque no foco, dica e erro. */
export function CampoAuth({ label, icone: Icone, dica, erro, senha = false, className = "", ...input }: Props) {
  const id = useId();
  const [visivel, setVisivel] = useState(false);
  const idApoio = `${id}-apoio`;
  const apoio = erro || dica;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[11px] font-bold tracking-[0.12em] text-zinc-600 uppercase">
        {label}
      </label>
      <div
        className={`group relative flex items-center rounded-xl border bg-white transition-[border-color,box-shadow] duration-150 focus-within:shadow-[0_0_0_4px_rgb(245_196_0/0.28)] ${
          erro ? "border-red-500 focus-within:border-red-500" : "border-zinc-300 hover:border-zinc-400 focus-within:border-ink"
        }`}
      >
        <Icone
          aria-hidden
          className={`pointer-events-none absolute left-3.5 h-[18px] w-[18px] transition-colors ${
            erro ? "text-red-500" : "text-zinc-400 group-focus-within:text-ink"
          }`}
        />
        <input
          id={id}
          {...input}
          type={senha ? (visivel ? "text" : "password") : input.type}
          aria-invalid={erro ? true : undefined}
          aria-describedby={apoio ? idApoio : undefined}
          className={`h-12 w-full rounded-xl bg-transparent pl-11 text-[15px] text-ink placeholder:text-zinc-400 focus:outline-none ${
            senha ? "pr-12" : "pr-4"
          }`}
        />
        {senha && (
          <button
            type="button"
            onClick={() => setVisivel((v) => !v)}
            aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={visivel}
            className="absolute right-1.5 flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
          >
            {visivel ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        )}
      </div>
      {apoio && (
        <p id={idApoio} className={`mt-1.5 text-xs ${erro ? "font-medium text-red-600" : "text-zinc-500"}`}>
          {apoio}
        </p>
      )}
    </div>
  );
}
