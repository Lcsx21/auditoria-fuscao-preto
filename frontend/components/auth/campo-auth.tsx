"use client";

import { Eye, EyeOff } from "lucide-react";
import { useId, useState, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  /** Texto de apoio abaixo do campo (some quando há erro). */
  dica?: string;
  /** Mensagem de validação: deixa o campo vermelho e é lida por leitores de tela. */
  erro?: string;
  /** Mostra o botão de ver/ocultar senha. */
  senha?: boolean;
};

/** Campo das telas de acesso: rótulo, destaque no foco, dica e erro. */
export function CampoAuth({ label, dica, erro, senha = false, className = "", ...input }: Props) {
  const id = useId();
  const [visivel, setVisivel] = useState(false);
  const idApoio = `${id}-apoio`;
  const apoio = erro || dica;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-zinc-800">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          {...input}
          type={senha ? (visivel ? "text" : "password") : input.type}
          aria-invalid={erro ? true : undefined}
          aria-describedby={apoio ? idApoio : undefined}
          className={`h-11 w-full rounded-[3px] border bg-white px-3 text-[15px] text-ink placeholder:text-zinc-400 transition-colors focus:ring-1 focus:outline-none ${
            senha ? "pr-11" : ""
          } ${erro ? "border-red-600 focus:border-red-600 focus:ring-red-600" : "border-zinc-300 hover:border-zinc-400 focus:border-ink focus:ring-ink"}`}
        />
        {senha && (
          <button
            type="button"
            onClick={() => setVisivel((v) => !v)}
            aria-label={visivel ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={visivel}
            className="absolute top-1/2 right-1 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-[3px] text-zinc-500 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
          >
            {visivel ? <EyeOff className="h-[18px] w-[18px]" strokeWidth={1.75} /> : <Eye className="h-[18px] w-[18px]" strokeWidth={1.75} />}
          </button>
        )}
      </div>
      {apoio && (
        <p id={idApoio} className={`mt-1.5 text-xs ${erro ? "text-red-700" : "text-zinc-500"}`}>
          {apoio}
        </p>
      )}
    </div>
  );
}
