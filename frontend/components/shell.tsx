"use client";

import {
  ClipboardList,
  ClockArrowLeft,
  KeyRound,
  LayoutDashboard,
  Menu,
  Plus,
  Store,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { BotaoSair } from "@/components/sair";
import { UsuarioProvider } from "@/components/usuario-context";
import type { Profile } from "@/lib/types";

const ITENS = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/lojas", label: "Lojas", icon: Store },
  { href: "/auditorias", label: "Auditorias", icon: ClipboardList },
  { href: "/historico", label: "Histórico", icon: ClockArrowLeft },
];

export function Shell({ perfil, children }: { perfil: Profile; children: React.ReactNode }) {
  const pathname = usePathname();
  const [aberto, setAberto] = useState(false);

  useEffect(() => setAberto(false), [pathname]);

  const itens = perfil.papel === "admin" ? [...ITENS, { href: "/usuarios", label: "Usuários", icon: Users }] : ITENS;
  const ativo = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const nav = (
    <nav className="flex flex-1 flex-col gap-1 px-3">
      <Link href="/auditorias/nova" className="btn-primary mb-4 w-full py-2.5">
        <Plus className="h-4 w-4" /> Nova auditoria
      </Link>
      <div className="mb-1 px-3 text-[10px] font-bold tracking-[0.2em] text-zinc-500 uppercase">Menu</div>
      {itens.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
            ativo(href) ? "bg-white/10 text-white" : "text-zinc-400 hover:bg-white/5 hover:text-white"
          }`}
        >
          <span className={`h-5 w-1 rounded-full ${ativo(href) ? "bg-brand" : "bg-transparent"}`} />
          <Icon className={`h-[18px] w-[18px] ${ativo(href) ? "text-brand" : ""}`} />
          {label}
        </Link>
      ))}
    </nav>
  );

  const rodape = (
    <div className="border-t border-white/10 p-4">
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand font-bold text-ink">
          {(perfil.nome || perfil.usuario).charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-white">{perfil.nome}</div>
          <div className="truncate text-xs text-zinc-500">
            {perfil.usuario} · {perfil.papel === "admin" ? "Administrador" : "Auditor"}
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <Link
          href="/auth/nova-senha"
          className="btn flex-1 border border-white/15 text-zinc-300 hover:bg-white/10 hover:text-white"
          title="Alterar minha senha"
        >
          <KeyRound className="h-4 w-4" /> Senha
        </Link>
        <BotaoSair className="btn flex-1 border border-white/15 text-zinc-300 hover:bg-white/10 hover:text-white" />
      </div>
    </div>
  );

  return (
    <UsuarioProvider perfil={perfil}>
      <div className="min-h-dvh lg:pl-64">
        {/* Desktop */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-ink lg:flex">
          <div className="px-6 py-6">
            <Logo />
          </div>
          {nav}
          {rodape}
        </aside>

        {/* Mobile topo */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between bg-ink px-4 py-3 lg:hidden">
          <Logo />
          <button className="rounded-md p-2 text-white" onClick={() => setAberto(true)} aria-label="Abrir menu">
            <Menu className="h-6 w-6" />
          </button>
        </header>

        {aberto && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/60" onClick={() => setAberto(false)} />
            <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-ink">
              <div className="flex items-center justify-between px-5 py-5">
                <Logo />
                <button className="p-1 text-zinc-400" onClick={() => setAberto(false)} aria-label="Fechar menu">
                  <X className="h-6 w-6" />
                </button>
              </div>
              {nav}
              {rodape}
            </aside>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:px-10 lg:py-9">{children}</main>
      </div>
    </UsuarioProvider>
  );
}
