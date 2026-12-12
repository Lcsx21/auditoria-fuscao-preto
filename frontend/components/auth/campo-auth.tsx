"use client";

import { Eye, EyeOff, type LucideIcon } from "lucide-react";
import { useId, useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  /** Texto de apoio abaixo do campo (some quando há erro). */
  dica?: string;
  /** Mensagem de validação: deixa o campo vermelho e é lida por leitores de tela. */
  erro?: string;
  /** Mostra o botão de ver/ocultar senha. */
  senha?: boolean;
  /** Ícone discreto à esquerda do campo. */
  icone?: LucideIcon;
};

/** Campo das telas de acesso: rótulo, ícone, destaque no foco, dica e erro. */
export function CampoAuth({ label, dica, erro, senha = false, icone: Icone, className = "", ...input }: Props) {
  const id = useId();
  const [visivel, setVisivel] = useState(false);
  const idApoio = `${id}-apoio`;
  const apoio = erro || dica;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-zinc-800">
        {label}
      </label>
      <div className="group relative">
        {Icone && (
          <Icone
            aria-hidden
            strokeWidth={1.75}
            className={`pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 transition-colors ${
              erro ? "text-red-600" : "text-zinc-400 group-focus-within:text-ink"
            }`}
          />
        )}
        <input
          id={id}
          {...input}
          type={senha ? (visivel ? "text" : "password") : input.type}
          aria-invalid={erro ? true : undefined}
          aria-describedby={apoio ? idApoio : undefined}
          className={`h-12 w-full rounded-lg border bg-zinc-50/60 text-[15px] text-ink transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-zinc-400 focus:bg-white focus:outline-none ${
            Icone ? "pl-11" : "pl-3.5"
          } ${senha ? "pr-12" : "pr-3.5"} ${
            erro
              ? "border-red-600 focus:shadow-[0_0_0_3px_rgb(220_38_38/0.15)]"
              : "border-zinc-300 hover:border-zinc-400 focus:border-ink focus:shadow-[0_0_0_3px_rgb(245_196_0/0.35)]"
          }`}
        />
        {senha && (
          <button
            type="button"
            onClick={() => setVisivel((v) => !v)}
            aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={visivel}
            className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
          >
            {visivel ? <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.75} /> : <Eye className="h-[18px] w-[18px]" strokeWidth={1.75} />}
          </button>
        )}
      </div>
      {apoio && (
        <p id={idApoio} className={`mt-1.5 text-xs ${erro ? "anim-subir text-red-700" : "text-zinc-500"}`}>
          {apoio}
        </p>
      )}
    </div>
  );
}
