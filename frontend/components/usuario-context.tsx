"use client";

import { createContext, useContext } from "react";
import type { Profile } from "@/lib/types";

type Ctx = { perfil: Profile; atualizar: (dados: Partial<Profile>) => void };
const UsuarioCtx = createContext<Ctx | null>(null);

export function UsuarioProvider({
  perfil,
  onAtualizar,
  children,
}: {
  perfil: Profile;
  onAtualizar: (dados: Partial<Profile>) => void;
  children: React.ReactNode;
}) {
  return <UsuarioCtx.Provider value={{ perfil, atualizar: onAtualizar }}>{children}</UsuarioCtx.Provider>;
}

export function useUsuario() {
  const c = useContext(UsuarioCtx);
  if (!c) throw new Error("useUsuario fora do UsuarioProvider");
  return { ...c.perfil, isAdmin: c.perfil.papel === "admin", atualizarPerfil: c.atualizar };
}
