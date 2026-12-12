import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { BotaoSair } from "@/components/sair";
import { Shell } from "@/components/shell";
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const uid = claimsData?.claims?.sub;
  if (!uid) redirect("/login");

  const { data: perfil } = await supabase
    .from("profiles")
    .select("id, nome, email, papel, created_at")
    .eq("id", uid)
    .maybeSingle<Profile>();

  if (!perfil || perfil.papel === "pendente") {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-ink p-6">
        <div className="w-full max-w-md text-center">
          <div className="mb-8 flex justify-center">
            <Logo />
          </div>
          <div className="rounded-2xl bg-white p-8">
            <div className="mx-auto mb-4 h-1.5 w-12 bg-brand" />
            <h1 className="font-display text-2xl font-bold uppercase">Acesso aguardando aprovação</h1>
            <p className="mt-3 text-sm text-zinc-600">
              Seu cadastro{perfil ? ` (${perfil.email})` : ""} foi recebido. Um administrador precisa liberar seu acesso em{" "}
              <strong>Usuários</strong>. Depois disso, entre novamente.
            </p>
            <BotaoSair className="btn-dark mt-6" />
          </div>
        </div>
      </main>
    );
  }

  return <Shell perfil={perfil}>{children}</Shell>;
}
