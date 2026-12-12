"use client";

import { createContext, useContext } from "react";
import type { Profile } from "@/lib/types";

const UsuarioCtx = createContext<Profile | null>(null);

export function UsuarioProvider({ perfil, children }: { perfil: Profile; children: React.ReactNode }) {
  return <UsuarioCtx.Provider value={perfil}>{children}</UsuarioCtx.Provider>;
}

export function useUsuario() {
  const p = useContext(UsuarioCtx);
  if (!p) throw new Error("useUsuario fora do UsuarioProvider");
  return { ...p, isAdmin: p.papel === "admin" };
}
