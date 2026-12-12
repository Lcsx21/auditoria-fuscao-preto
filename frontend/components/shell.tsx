"use client";

import {
  ClipboardList,
  ClockArrowLeft,
  LayoutDashboard,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  Store,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { UsuarioProvider } from "@/components/usuario-context";
import { BASE_PATH } from "@/lib/base-path";
import { PREF_MENU_RECOLHIDO, usePreferenciaBool } from "@/lib/preferencias";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

type Item = { href: string; label: string; icon: LucideIcon };

const ITENS: Item[] = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/lojas", label: "Lojas", icon: Store },
  { href: "/auditorias", label: "Auditorias", icon: ClipboardList },
  { href: "/historico", label: "Histórico", icon: ClockArrowLeft },
];

/** Dica com o nome do item, mostrada ao passar o mouse quando o menu está recolhido. */
function Dica({ texto, ativa }: { texto: string; ativa: boolean }) {
  if (!ativa) return null;
  return (
    <span
      role="tooltip"
      className="pointer-events-none absolute top-1/2 left-full z-50 ml-3 -translate-y-1/2 rounded-md bg-ink px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-white opacity-0 shadow-lg ring-1 ring-white/10 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
    >
      {texto}
    </span>
  );
}

async function sair() {
  await createClient().auth.signOut();
  window.location.href = `${BASE_PATH}/login/`;
}

export function Shell({
  perfil,
  onAtualizarPerfil,
  children,
}: {
  perfil: Profile;
  onAtualizarPerfil: (dados: Partial<Profile>) => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [gavetaAberta, setGavetaAberta] = useState(false);
  const [recolhido, setRecolhido] = usePreferenciaBool(PREF_MENU_RECOLHIDO);

  // No celular, a gaveta fecha sozinha ao trocar de página
  useEffect(() => setGavetaAberta(false), [pathname]);

  // Esc fecha a gaveta
  useEffect(() => {
    if (!gavetaAberta) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setGavetaAberta(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [gavetaAberta]);

  const itens = perfil.papel === "admin" ? [...ITENS, { href: "/usuarios", label: "Usuários", icon: Users }] : ITENS;
  const ativo = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const papel = perfil.papel === "admin" ? "Administrador" : "Auditor";

  /** Conteúdo do menu; `compacto` = só ícones (desktop recolhido). */
  const conteudo = (compacto: boolean) => (
    <>
      <div className={`flex items-center pt-6 pb-6 ${compacto ? "justify-center px-0" : "px-5"}`}>
        <Logo compacto={compacto} />
      </div>

      <div className={compacto ? "px-3 pb-5" : "px-5 pb-6"}>
        <Link
          href="/auditorias/nova"
          className={`group relative btn-primary w-full ${compacto ? "px-0" : ""}`}
          aria-label={compacto ? "Nova auditoria" : undefined}
        >
          <Plus className="h-4 w-4 shrink-0" />
          {!compacto && "Nova auditoria"}
          <Dica texto="Nova auditoria" ativa={compacto} />
        </Link>
      </div>

      <nav className="flex-1 border-t border-white/10" aria-label="Menu principal">
        {itens.map(({ href, label, icon: Icon }) => {
          const sel = ativo(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={sel ? "page" : undefined}
              aria-label={compacto ? label : undefined}
              className={`group relative flex items-center gap-3 border-b border-l-2 border-b-white/10 py-3 text-sm transition-colors duration-150 ${
                compacto ? "justify-center px-0" : "pr-5 pl-[18px]"
              } ${
                sel
                  ? "border-l-brand bg-white/[0.07] font-medium text-white"
                  : "border-l-transparent text-zinc-400 hover:bg-white/[0.04] hover:text-white"
              }`}
            >
              <Icon className={`h-[18px] w-[18px] shrink-0 ${sel ? "text-brand" : ""}`} strokeWidth={1.75} />
              {!compacto && label}
              <Dica texto={label} ativa={compacto} />
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10">
        {!compacto && (
          <div className="px-5 pt-4 pb-3">
            <div className="truncate text-sm font-medium text-white">{perfil.nome}</div>
            <div className="mt-0.5 truncate text-xs text-zinc-500">
              {perfil.usuario} · {papel}
            </div>
          </div>
        )}
        <div className={`flex gap-1 pb-4 ${compacto ? "flex-col items-center px-3 pt-4" : "px-4"}`}>
          <Link
            href="/configuracoes"
            aria-current={ativo("/configuracoes") ? "page" : undefined}
            aria-label="Configurações"
            className={`group relative flex h-9 items-center justify-center gap-2 rounded-md text-xs transition-colors ${
              compacto ? "w-10" : "flex-1 px-2"
            } ${ativo("/configuracoes") ? "bg-white/10 text-white" : "text-zinc-400 hover:bg-white/[0.06] hover:text-white"}`}
          >
            <Settings className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            {!compacto && "Configurações"}
            <Dica texto="Configurações" ativa={compacto} />
          </Link>
          <button
            onClick={sair}
            aria-label="Sair"
            className={`group relative flex h-9 items-center justify-center gap-2 rounded-md text-xs text-zinc-400 transition-colors hover:bg-white/[0.06] hover:text-white ${
              compacto ? "w-10" : "px-3"
            }`}
          >
            <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            {!compacto && "Sair"}
            <Dica texto="Sair" ativa={compacto} />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <UsuarioProvider perfil={perfil} onAtualizar={onAtualizarPerfil}>
      <div className={`min-h-dvh transition-[padding] duration-200 ease-out ${recolhido ? "lg:pl-[72px]" : "lg:pl-64"}`}>
        {/* Desktop: menu fixo, recolhível */}
        <aside
          className={`fixed inset-y-0 left-0 z-30 hidden flex-col bg-ink transition-[width] duration-200 ease-out lg:flex ${
            recolhido ? "w-[72px]" : "w-64"
          }`}
        >
          {conteudo(recolhido)}
          <button
            onClick={() => setRecolhido(!recolhido)}
            aria-label={recolhido ? "Expandir menu" : "Recolher menu"}
            aria-expanded={!recolhido}
            title={recolhido ? "Expandir menu" : "Recolher menu"}
            className="absolute top-7 -right-3 flex h-6 w-6 items-center justify-center rounded-full border border-zinc-300 bg-white text-zinc-600 shadow-cartao transition-colors hover:border-ink hover:text-ink"
          >
            {recolhido ? <PanelLeftOpen className="h-3.5 w-3.5" /> : <PanelLeftClose className="h-3.5 w-3.5" />}
          </button>
        </aside>

        {/* Celular: barra no topo + gaveta */}
        <header className="no-print sticky top-0 z-30 flex items-center justify-between bg-ink px-4 py-3 lg:hidden">
          <Logo />
          <button
            className="rounded-md p-2 text-white transition-colors hover:bg-white/10"
            onClick={() => setGavetaAberta(true)}
            aria-label="Abrir menu"
            aria-expanded={gavetaAberta}
          >
            <Menu className="h-6 w-6" />
          </button>
        </header>

        {gavetaAberta && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
            <div className="anim-fundo absolute inset-0 bg-black/60" onClick={() => setGavetaAberta(false)} />
            <aside className="anim-gaveta absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col bg-ink">
              <button
                className="absolute top-5 right-4 rounded-md p-1 text-zinc-400 transition-colors hover:text-white"
                onClick={() => setGavetaAberta(false)}
                aria-label="Fechar menu"
              >
                <X className="h-6 w-6" />
              </button>
              {conteudo(false)}
            </aside>
          </div>
        )}

        <main className="mx-auto w-full max-w-[1360px] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <div key={pathname} className="anim-pagina">
            {children}
          </div>
        </main>
      </div>
    </UsuarioProvider>
  );
}
