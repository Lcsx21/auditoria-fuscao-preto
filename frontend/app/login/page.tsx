"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/logo";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { emailInterno, normalizarUsuario, REGRA_USUARIO, usuarioValido } from "@/lib/usuario";

type Modo = "entrar" | "cadastrar";

function traduzirErroAuth(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials")) return "Usuário ou senha incorretos.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Este nome de usuário já está em uso.";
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
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [ocupado, setOcupado] = useState(false);

  // Já está logado: vai direto para o sistema
  useEffect(() => {
    createClient()
      .auth.getSession()
      .then(({ data }) => data.session && router.replace("/"));
  }, [router]);

  function trocarModo(m: Modo) {
    setModo(m);
    setSenha("");
    setConfirmacao("");
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const u = normalizarUsuario(usuario);
    const supabase = createClient();
    setOcupado(true);
    try {
      if (modo === "entrar") {
        if (!u) throw new Error("Informe o usuário.");
        const { error } = await supabase.auth.signInWithPassword({ email: emailInterno(u), password: senha });
        if (error) throw error;
      } else {
        if (nome.trim().length < 2) throw new Error("Informe seu nome.");
        if (!usuarioValido(u)) throw new Error(`Usuário inválido. Use ${REGRA_USUARIO}`);
        if (senha.length < 6) throw new Error("A senha deve ter pelo menos 6 caracteres.");
        if (senha !== confirmacao) throw new Error("As senhas não conferem.");
        const { data, error } = await supabase.auth.signUp({
          email: emailInterno(u),
          password: senha,
          options: { data: { nome: nome.trim(), usuario: u } },
        });
        if (error) throw error;
        if (!data.session) {
          // Sessão não veio (configuração do Supabase exige confirmação): tenta entrar direto
          const { error: e2 } = await supabase.auth.signInWithPassword({ email: emailInterno(u), password: senha });
          if (e2) throw new Error("Cadastro criado, mas não foi possível entrar. Peça ao administrador para verificar a configuração.");
        }
        toast.sucesso("Cadastro criado.");
      }
      router.replace("/");
      router.refresh();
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
        <div className="relative text-xs tracking-widest text-zinc-500 uppercase">Minha Auditoria · Controle de faltas</div>
      </section>

      <section className="flex items-center justify-center p-6">
        <div className="w-full max-w-sm">
          <div className="mb-8 rounded-xl bg-ink p-4 lg:hidden">
            <Logo />
          </div>
          <h2 className="font-display text-3xl font-bold uppercase">{modo === "entrar" ? "Entrar" : "Criar acesso"}</h2>
          <p className="mt-1 mb-6 text-sm text-zinc-500">
            {modo === "entrar"
              ? "Use seu usuário e senha de auditor."
              : "Novos acessos precisam ser aprovados por um administrador."}
          </p>

          <form onSubmit={enviar} className="space-y-4">
            {modo === "cadastrar" && (
              <label className="block">
                <span className="label">Nome completo</span>
                <input className="input" value={nome} onChange={(e) => setNome(e.target.value)} required autoComplete="name" />
              </label>
            )}
            <label className="block">
              <span className="label">Usuário</span>
              <input
                className="input"
                value={usuario}
                onChange={(e) => setUsuario(e.target.value)}
                required
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder={modo === "cadastrar" ? "ex.: joao.silva" : ""}
              />
              {modo === "cadastrar" && <span className="mt-1 block text-xs text-zinc-500">{REGRA_USUARIO}</span>}
            </label>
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
            {modo === "cadastrar" && (
              <label className="block">
                <span className="label">Confirmar senha</span>
                <input
                  className="input"
                  type="password"
                  value={confirmacao}
                  onChange={(e) => setConfirmacao(e.target.value)}
                  required
                  minLength={6}
                  autoComplete="new-password"
                />
              </label>
            )}
            <button className="btn-primary w-full py-2.5" disabled={ocupado}>
              {ocupado && <Spinner />}
              {modo === "entrar" ? "Entrar" : "Criar acesso"}
            </button>
          </form>

          <div className="mt-6 flex flex-col gap-2 text-sm">
            {modo === "entrar" ? (
              <>
                <button className="text-left text-zinc-600 underline-offset-4 hover:underline" onClick={() => trocarModo("cadastrar")}>
                  Não tem acesso? <strong className="text-ink">Criar cadastro</strong>
                </button>
                <p className="text-zinc-500">Esqueceu a senha? Peça ao administrador para redefinir.</p>
              </>
            ) : (
              <button className="text-left text-zinc-600 underline-offset-4 hover:underline" onClick={() => trocarModo("entrar")}>
                ← Voltar para o login
              </button>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
