"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

/** Troca da própria senha (usuário logado). */
export default function NovaSenhaPage() {
  const router = useRouter();
  const toast = useToast();
  const [senha, setSenha] = useState("");
  const [conf, setConf] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    createClient()
      .auth.getSession()
      .then(({ data }) => !data.session && router.replace("/login"));
  }, [router]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (senha.length < 6) return toast.erro("A senha deve ter pelo menos 6 caracteres.");
    if (senha !== conf) return toast.erro("As senhas não conferem.");
    setOcupado(true);
    const { error } = await createClient().auth.updateUser({ password: senha });
    setOcupado(false);
    if (error) {
      const m = error.message.toLowerCase();
      return toast.erro(m.includes("different from the old") ? "A nova senha precisa ser diferente da atual." : error.message);
    }
    toast.sucesso("Senha alterada com sucesso.");
    router.replace("/");
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <form onSubmit={salvar} className="card w-full max-w-sm space-y-4 p-6">
        <Link href="/" className="inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Voltar
        </Link>
        <h1 className="font-display text-2xl font-bold uppercase">Alterar minha senha</h1>
        <label className="block">
          <span className="label">Nova senha</span>
          <input className="input" type="password" minLength={6} required value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" />
        </label>
        <label className="block">
          <span className="label">Confirmar senha</span>
          <input className="input" type="password" minLength={6} required value={conf} onChange={(e) => setConf(e.target.value)} autoComplete="new-password" />
        </label>
        <button className="btn-primary w-full" disabled={ocupado}>
          {ocupado && <Spinner />} Salvar senha
        </button>
      </form>
    </main>
  );
}
