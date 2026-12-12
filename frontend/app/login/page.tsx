"use client";

import { ArrowLeft, ArrowRight, AtSign, CircleExclamationPoint, LockKeyhole, ShieldCheck, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CampoAuth } from "@/components/auth/campo-auth";
import { PainelMarca } from "@/components/auth/painel-marca";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/ui";
import { createClient } from "@/lib/supabase/client";
import { emailInterno, normalizarUsuario, REGRA_USUARIO, usuarioValido } from "@/lib/usuario";

type Modo = "entrar" | "cadastrar";
type CampoErro = "nome" | "usuario" | "senha" | "confirmacao";
type Erros = Partial<Record<CampoErro, string>>;

function traduzirErroAuth(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login credentials")) return "Usuário ou senha incorretos.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Este nome de usuário já está em uso.";
  if (m.includes("password should be at least")) return "A senha deve ter pelo menos 6 caracteres.";
  if (m.includes("rate limit")) return "Muitas tentativas. Aguarde alguns minutos e tente novamente.";
  if (m.includes("failed to fetch")) return "Sem conexão com o servidor.";
  return msg;
}

/** Mesmas regras de antes, agora devolvidas por campo para aparecerem embaixo de cada um. */
function validar(modo: Modo, nome: string, u: string, senha: string, confirmacao: string): Erros {
  const erros: Erros = {};
  if (modo === "entrar") {
    if (!u) erros.usuario = "Informe o usuário.";
    if (!senha) erros.senha = "Informe a senha.";
    return erros;
  }
  if (nome.trim().length < 2) erros.nome = "Informe seu nome.";
  if (!usuarioValido(u)) erros.usuario = `Usuário inválido. Use ${REGRA_USUARIO}`;
  if (senha.length < 6) erros.senha = "A senha deve ter pelo menos 6 caracteres.";
  if (senha !== confirmacao) erros.confirmacao = "As senhas não conferem.";
  return erros;
}

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();
  const [modo, setModo] = useState<Modo>("entrar");
  const [nome, setNome] = useState("");
  const [usuario, setUsuario] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmacao, setConfirmacao] = useState("");
  const [erros, setErros] = useState<Erros>({});
  const [erroGeral, setErroGeral] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const cadastro = modo === "cadastrar";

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
    setErros({});
    setErroGeral("");
  }

  /** Atualiza o valor e limpa o erro daquele campo assim que a pessoa corrige. */
  function alterar(campo: CampoErro, set: (v: string) => void) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      set(e.target.value);
      if (erros[campo]) setErros((atual) => ({ ...atual, [campo]: undefined }));
      if (erroGeral) setErroGeral("");
    };
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    const u = normalizarUsuario(usuario);
    const encontrados = validar(modo, nome, u, senha, confirmacao);
    setErros(encontrados);
    setErroGeral("");
    if (Object.keys(encontrados).length) return;

    const supabase = createClient();
    setOcupado(true);
    try {
      if (!cadastro) {
        const { error } = await supabase.auth.signInWithPassword({ email: emailInterno(u), password: senha });
        if (error) throw error;
      } else {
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
      setErroGeral(traduzirErroAuth((err as Error).message));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col bg-paper lg:grid lg:grid-cols-[1.05fr_1fr]">
      <PainelMarca />

      <section className="relative flex flex-1 items-start justify-center px-5 py-8 sm:items-center sm:px-8 lg:py-12">
        <div className="w-full max-w-[420px] rounded-2xl bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_40px_-12px_rgba(0,0,0,0.12)] ring-1 ring-zinc-200/80 sm:p-9">
          <div className="mb-7">
            <h2 className="font-display text-[2rem] leading-none font-extrabold tracking-tight uppercase">
              {cadastro ? "Criar acesso" : "Entrar"}
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-500">
              {cadastro
                ? "Cadastre-se para acessar a plataforma. Seu acesso será liberado após aprovação de um administrador."
                : "Use seu usuário e senha de auditor."}
            </p>
          </div>

          <form onSubmit={enviar} noValidate className="space-y-4">
            {cadastro && (
              <CampoAuth
                label="Nome completo"
                icone={UserRound}
                value={nome}
                onChange={alterar("nome", setNome)}
                autoComplete="name"
                placeholder="Como você quer ser identificado"
                erro={erros.nome}
              />
            )}
            <CampoAuth
              label="Usuário"
              icone={AtSign}
              value={usuario}
              onChange={alterar("usuario", setUsuario)}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder={cadastro ? "ex.: joao.silva" : "Seu usuário"}
              dica={cadastro ? REGRA_USUARIO : undefined}
              erro={erros.usuario}
            />
            <CampoAuth
              label="Senha"
              icone={LockKeyhole}
              senha
              value={senha}
              onChange={alterar("senha", setSenha)}
              autoComplete={cadastro ? "new-password" : "current-password"}
              placeholder={cadastro ? "Mínimo de 6 caracteres" : "Sua senha"}
              erro={erros.senha}
            />
            {cadastro && (
              <CampoAuth
                label="Confirmar senha"
                icone={LockKeyhole}
                senha
                value={confirmacao}
                onChange={alterar("confirmacao", setConfirmacao)}
                autoComplete="new-password"
                placeholder="Repita a senha"
                erro={erros.confirmacao}
              />
            )}

            {erroGeral && (
              <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700">
                <CircleExclamationPoint aria-hidden className="mt-px h-[18px] w-[18px] shrink-0" />
                <span>{erroGeral}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={ocupado}
              className="group mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand font-display text-[17px] font-extrabold tracking-wide text-ink uppercase shadow-[0_6px_18px_-8px_rgba(245,196,0,0.9)] transition duration-150 hover:-translate-y-px hover:bg-[#ffcf0d] hover:shadow-[0_10px_24px_-10px_rgba(245,196,0,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:translate-y-0 active:scale-[0.985] disabled:cursor-wait disabled:opacity-70 disabled:hover:translate-y-0"
            >
              {ocupado ? (
                <>
                  <Spinner />
                  {cadastro ? "Criando conta…" : "Entrando…"}
                </>
              ) : (
                <>
                  {cadastro ? "Criar minha conta" : "Entrar"}
                  <ArrowRight aria-hidden className="h-[18px] w-[18px] transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-7 border-t border-zinc-100 pt-5 text-sm">
            {cadastro ? (
              <button
                type="button"
                onClick={() => trocarModo("entrar")}
                className="inline-flex items-center gap-1.5 rounded-md font-medium text-zinc-500 transition hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
              >
                <ArrowLeft aria-hidden className="h-4 w-4" />
                Voltar para o login
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => trocarModo("cadastrar")}
                  className="rounded-md text-zinc-600 underline-offset-4 transition hover:underline focus-visible:outline-2 focus-visible:outline-brand"
                >
                  Não tem acesso? <strong className="text-ink">Criar cadastro</strong>
                </button>
                <p className="text-zinc-500">Esqueceu a senha? Peça ao administrador para redefinir.</p>
              </div>
            )}
          </div>

          {cadastro && (
            <p className="mt-5 flex items-center gap-2 text-xs text-zinc-400">
              <ShieldCheck aria-hidden className="h-4 w-4 shrink-0 text-zinc-400" />
              Senha criptografada. Acesso liberado só após aprovação.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
