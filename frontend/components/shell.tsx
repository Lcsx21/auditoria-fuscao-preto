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
    <nav className="flex flex-1 flex-col">
      <div className="px-5 pb-6">
        <Link href="/auditorias/nova" className="btn-primary w-full">
          <Plus className="h-4 w-4" /> Nova auditoria
        </Link>
      </div>
      <div className="border-t border-white/10">
        {itens.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={ativo(href) ? "page" : undefined}
            className={`flex items-center gap-3 border-b border-l-2 border-b-white/10 py-3 pr-5 pl-[18px] text-sm transition-colors ${
              ativo(href)
                ? "border-l-brand bg-white/[0.06] font-medium text-white"
                : "border-l-transparent text-zinc-400 hover:bg-white/[0.03] hover:text-white"
            }`}
          >
            <Icon className="h-[17px] w-[17px]" strokeWidth={1.75} />
            {label}
          </Link>
        ))}
      </div>
    </nav>
  );

  const rodape = (
    <div className="border-t border-white/10 px-5 py-4">
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-white">{perfil.nome}</div>
        <div className="mt-0.5 truncate text-xs text-zinc-500">
          {perfil.usuario} · {perfil.papel === "admin" ? "Administrador" : "Auditor"}
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <Link
          href="/auth/nova-senha"
          className="btn h-8 flex-1 border border-white/15 px-2 text-xs text-zinc-300 hover:border-white/40 hover:text-white"
          title="Alterar minha senha"
        >
          <KeyRound className="h-3.5 w-3.5" /> Senha
        </Link>
        <BotaoSair className="btn h-8 flex-1 border border-white/15 px-2 text-xs text-zinc-300 hover:border-white/40 hover:text-white" />
      </div>
    </div>
  );

  return (
    <UsuarioProvider perfil={perfil}>
      <div className="min-h-dvh lg:pl-64">
        {/* Desktop */}
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-ink lg:flex">
          <div className="px-5 pt-6 pb-7">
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

        <main className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
      </div>
    </UsuarioProvider>
  );
}
