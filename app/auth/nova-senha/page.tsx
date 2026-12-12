"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

export default function NovaSenhaPage() {
  const router = useRouter();
  const toast = useToast();
  const [senha, setSenha] = useState("");
  const [conf, setConf] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (senha !== conf) return toast.erro("As senhas não conferem.");
    setOcupado(true);
    const { error } = await createClient().auth.updateUser({ password: senha });
    setOcupado(false);
    if (error) return toast.erro(error.message);
    toast.sucesso("Senha alterada com sucesso.");
    router.replace("/");
  }

  return (
    <main className="flex min-h-dvh items-center justify-center p-6">
      <form onSubmit={salvar} className="card w-full max-w-sm space-y-4 p-6">
        <h1 className="font-display text-2xl font-bold uppercase">Nova senha</h1>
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
