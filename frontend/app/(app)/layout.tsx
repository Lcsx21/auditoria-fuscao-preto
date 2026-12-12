"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { BotaoSair } from "@/components/sair";
import { Shell } from "@/components/shell";
import { Spinner } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";

type Estado = { tipo: "carregando" } | { tipo: "pendente"; usuario: string } | { tipo: "ok"; perfil: Profile };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [estado, setEstado] = useState<Estado>({ tipo: "carregando" });

  useEffect(() => {
    const sb = createClient();
    let ativo = true;

    (async () => {
      const { data } = await sb.auth.getUser();
      const user = data.user;
      if (!user) {
        router.replace("/login");
        return;
      }
      const { data: perfil } = await sb
        .from("profiles")
        .select("id, nome, usuario, papel, created_at")
        .eq("id", user.id)
        .maybeSingle<Profile>();
      if (!ativo) return;
      if (!perfil || perfil.papel === "pendente") setEstado({ tipo: "pendente", usuario: perfil?.usuario ?? "" });
      else setEstado({ tipo: "ok", perfil });
    })();

    const { data: sub } = sb.auth.onAuthStateChange((evento) => {
      if (evento === "SIGNED_OUT") router.replace("/login");
    });
    return () => {
      ativo = false;
      sub.subscription.unsubscribe();
    };
  }, [router]);

  if (estado.tipo === "carregando") {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-ink">
        <div className="flex flex-col items-center gap-6">
          <Logo />
          <Spinner className="h-6 w-6 text-brand" />
        </div>
      </main>
    );
  }

  if (estado.tipo === "pendente") {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-ink p-6">
        <div className="w-full max-w-md">
          <div className="mb-8">
            <Logo />
          </div>
          <div className="border-t-4 border-brand bg-white p-8 text-left">
            <h1 className="text-xl font-semibold">Acesso aguardando aprovação</h1>
            <p className="mt-3 text-sm text-zinc-600">
              Seu cadastro{estado.usuario ? ` (usuário ${estado.usuario})` : ""} foi recebido. Um administrador precisa liberar seu acesso em{" "}
              <strong>Usuários</strong>. Depois disso, entre novamente.
            </p>
            <BotaoSair className="btn-dark mt-6" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <Shell
      perfil={estado.perfil}
      onAtualizarPerfil={(dados) => setEstado((e) => (e.tipo === "ok" ? { tipo: "ok", perfil: { ...e.perfil, ...dados } } : e))}
    >
      {children}
    </Shell>
  );
}
