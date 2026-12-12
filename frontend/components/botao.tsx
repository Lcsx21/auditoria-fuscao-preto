"use client";

import { Eye, Pencil, Trash, type LucideIcon } from "lucide-react";
import type { ButtonHTMLAttributes } from "react";
import { Spinner } from "@/components/ui";

type Variante = "principal" | "secundario" | "escuro" | "perigo" | "fantasma";

const CLASSES: Record<Variante, string> = {
  principal: "btn-primary",
  secundario: "btn-outline",
  escuro: "btn-dark",
  perigo: "btn-danger",
  fantasma: "btn-ghost",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante;
  icone?: LucideIcon;
  /** Mostra o indicador de carregamento e bloqueia novos cliques. */
  carregando?: boolean;
};

/** Botão padrão do sistema: variantes, ícone e estado de carregamento. */
export function Botao({ variante = "secundario", icone: Icone, carregando = false, disabled, className = "", children, ...resto }: Props) {
  return (
    <button
      {...resto}
      disabled={disabled || carregando}
      aria-busy={carregando || undefined}
      className={`${CLASSES[variante]} ${className}`}
    >
      {carregando ? <Spinner /> : Icone && <Icone className="h-4 w-4" strokeWidth={1.75} />}
      {children}
    </button>
  );
}

type AcaoProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & { rotulo: string };

function BotaoIcone({ icone: Icone, rotulo, perigo, className = "", ...resto }: AcaoProps & { icone: LucideIcon; perigo?: boolean }) {
  return (
    <button
      {...resto}
      title={rotulo}
      aria-label={rotulo}
      className={`btn-icon active:scale-95 ${perigo ? "hover:bg-red-50! hover:text-red-700!" : ""} ${className}`}
    >
      <Icone className="h-4 w-4" strokeWidth={1.75} />
    </button>
  );
}

/** Ações de linha padronizadas (tabelas e listas). */
export const BotaoEditar = (p: AcaoProps) => <BotaoIcone icone={Pencil} {...p} />;
export const BotaoExcluir = (p: AcaoProps) => <BotaoIcone icone={Trash} perigo {...p} />;
export const BotaoVisualizar = (p: AcaoProps) => <BotaoIcone icone={Eye} {...p} />;
