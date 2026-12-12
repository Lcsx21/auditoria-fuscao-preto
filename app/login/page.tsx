"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { urlAbsoluta } from "@/lib/base-path";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";

type Modo = "entrar" | "cadastrar" | "recuperar";

function traduzirErroAuth(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed")) return "Confirme seu e-mail antes de entrar (verifique a caixa de entrada).";
  if (m.includes("already registered")) return "Este e-mail já está cadastrado.";
  if (m.includes("password should be at least")) return "A senha deve ter pelo menos 6 caracteres.";
  if (m.includes("rate limit")) return "Muitas tentativas. Aguarde alguns minutos e tente novamente.";
  if (m.includes("failed to fetch")) return "Sem conexão com o servidor.";
  return msg;
}

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();
  const [modo, setModo] = useState<Modo>("entrar");
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  // Já está logado: vai direto para o sistema
  useEffect(() => {
    createClient()
      .auth.getSession()
      .then(({ data }) => data.session && router.replace("/"));
  }, [router]);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setOcupado(true);
    setAviso(null);
    const supabase = createClient();
    try {
      if (modo === "entrar") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
        if (error) throw error;
        router.replace("/");
        router.refresh();
      } else if (modo === "cadastrar") {
        if (nome.trim().length < 2) throw new Error("Informe seu nome.");
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password: senha,
          options: {
            data: { nome: nome.trim() },
            emailRedirectTo: urlAbsoluta("/auth/callback/"),
          },
        });
        if (error) throw error;
        if (data.session) {
          router.replace("/");
          router.refresh();
        } else {
          setAviso("Cadastro criado! Enviamos um link de confirmação para o seu e-mail. Depois de confirmar, faça login.");
          setModo("entrar");
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: urlAbsoluta("/auth/callback/?next=/auth/nova-senha/"),
        });
        if (error) throw error;
        setAviso("Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha.");
        setModo("entrar");
      }
    } catch (err) {
      toast.erro(traduzirErroAuth((err as Error).message));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: "repeating-linear-gradient(135deg, #f5c400 0 2px, transparent 2px 22px)",
          }}
        />
        <Logo />
        <div className="relative">
          <div className="mb-5 h-1.5 w-16 bg-brand" />
          <h1 className="font-display text-6xl leading-[0.95] font-extrabold uppercase">
            Auditoria
            <br />
            <span className="text-brand">de lojas</span>
            <br />e minuciosos
          </h1>
          <p className="mt-6 max-w-md text-zinc-400">
            Abra a auditoria, registre as faltas produto a produto e emita o Excel e os PDFs ao final.
          </p>
        </div>
        <div className="relative text-xs tracking-widest text-zinc-500 uppercase">Fuscão Preto · Controle de faltas</div>
      </section>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 rounded-xl bg-ink p-4 lg:hidden">
            <Logo />
          </div>
          <h2 className="font-display text-3xl font-bold uppercase">
            {modo === "entrar" ? "Entrar" : modo === "cadastrar" ? "Criar acesso" : "Recuperar senha"}
          </h2>
          <p className="mt-1 mb-6 text-sm text-zinc-500">
            {modo === "entrar"
              ? "Use seu e-mail e senha de auditor."
              : modo === "cadastrar"
                ? "Novos acessos precisam ser aprovados por um administrador."
                : "Informe o e-mail cadastrado."}
          </p>

          {aviso && (
            <div className="mb-5 rounded-lg border border-brand bg-brand-soft px-4 py-3 text-sm text-ink">{aviso}</div>
          )}

          <form onSubmit={enviar} className="space-y-4">
            {modo === "cadastrar" && (
              <label className="block">
                <span className="label">Nome completo</span>
                <input className="input" value={nome} onChange={(e) => setNome(e.target.value)} required autoComplete="name" />
              </label>
            )}
            <label className="block">
              <span className="label">E-mail</span>
              <input
                className="input"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </label>
            {modo !== "recuperar" && (
              <label className="block">
                <span className="label">Senha</span>
                <input
                  className="input"
                  type="password"
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  required
                  minLength={6}
                  autoComplete={modo === "entrar" ? "current-password" : "new-password"}
                />
              </label>
            )}
            <button className="btn-primary w-full py-2.5" disabled={ocupado}>
              {ocupado && <Spinner />}
              {modo === "entrar" ? "Entrar" : modo === "cadastrar" ? "Criar acesso" : "Enviar link"}
            </button>
          </form>

          <div className="mt-6 flex flex-col gap-2 text-sm">
            {modo === "entrar" ? (
              <>
                <button className="text-left text-zinc-600 underline-offset-4 hover:underline" onClick={() => setModo("cadastrar")}>
                  Não tem acesso? <strong className="text-ink">Criar cadastro</strong>
                </button>
                <button className="text-left text-zinc-600 underline-offset-4 hover:underline" onClick={() => setModo("recuperar")}>
                  Esqueci minha senha
                </button>
              </>
            ) : (
              <button className="text-left text-zinc-600 underline-offset-4 hover:underline" onClick={() => setModo("entrar")}>
                ← Voltar para o login
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
