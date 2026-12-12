"use client";

import { ArrowLeft, ArrowRight, CircleAlert, IdCard, Lock, LogIn, ShieldCheck, UserRound, UserRoundPlus } from "lucide-react";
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
  const [ajudaSenha, setAjudaSenha] = useState(false);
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
    <main className="flex min-h-dvh flex-col bg-white lg:grid lg:grid-cols-[1.05fr_1fr]">
      <PainelMarca />

      <section className="relative flex flex-1 flex-col bg-white">
        <div className="flex flex-1 items-start justify-center px-6 py-9 sm:items-center sm:px-10 lg:py-12">
        <div key={modo} className="anim-subir w-full max-w-[420px]">
          <div className="mb-8">
            <span className="mb-5 hidden h-11 w-11 place-items-center rounded-lg bg-ink text-brand sm:grid">
              {cadastro ? <UserRoundPlus className="h-5 w-5" strokeWidth={1.75} /> : <LogIn className="h-5 w-5" strokeWidth={1.75} />}
            </span>
            <h2 className="text-[30px] leading-tight font-semibold tracking-tight">{cadastro ? "Criar acesso" : "Bem-vindo de volta!"}</h2>
            <p className="mt-2 text-[15px] leading-relaxed text-zinc-600">
              {cadastro
                ? "Cadastre-se para acessar a plataforma. Seu acesso será liberado após aprovação de um administrador."
                : "Acesse sua conta para continuar suas auditorias."}
            </p>
          </div>

          <form onSubmit={enviar} noValidate className="space-y-5">
            {cadastro && (
              <CampoAuth
                label="Nome completo"
                value={nome}
                onChange={alterar("nome", setNome)}
                autoComplete="name"
                icone={IdCard}
                placeholder="Digite seu nome"
                erro={erros.nome}
              />
            )}
            <CampoAuth
              label="Usuário"
              value={usuario}
              onChange={alterar("usuario", setUsuario)}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              icone={UserRound}
              placeholder={cadastro ? "ex.: joao.silva" : "Digite seu usuário"}
              dica={cadastro ? REGRA_USUARIO : undefined}
              erro={erros.usuario}
            />
            <CampoAuth
              label="Senha"
              senha
              value={senha}
              onChange={alterar("senha", setSenha)}
              autoComplete={cadastro ? "new-password" : "current-password"}
              icone={Lock}
              placeholder="Digite sua senha"
              dica={cadastro ? "Mínimo de 6 caracteres." : undefined}
              erro={erros.senha}
            />
            {cadastro && (
              <CampoAuth
                label="Confirmar senha"
                senha
                value={confirmacao}
                onChange={alterar("confirmacao", setConfirmacao)}
                autoComplete="new-password"
                icone={Lock}
                placeholder="Repita a senha"
                erro={erros.confirmacao}
              />
            )}

            {erroGeral && (
              <div role="alert" className="anim-subir flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-800">
                <CircleAlert aria-hidden className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
                {erroGeral}
              </div>
            )}

            <button
              type="submit"
              disabled={ocupado}
              className="group mt-1 flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-brand text-sm font-bold tracking-[0.06em] text-ink uppercase shadow-[0_1px_0_rgb(0_0_0/0.08),0_6px_16px_-6px_rgb(245_196_0/0.6)] transition-[background-color,transform,box-shadow] duration-150 hover:-translate-y-px hover:bg-brand-dark hover:shadow-[0_1px_0_rgb(0_0_0/0.08),0_10px_22px_-8px_rgb(245_196_0/0.7)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:translate-y-0 active:scale-[0.99] disabled:cursor-wait disabled:opacity-80 disabled:hover:translate-y-0"
            >
              {ocupado && <Spinner />}
              {ocupado ? (cadastro ? "Criando conta..." : "Autenticando...") : cadastro ? "Criar minha conta" : "Entrar no sistema"}
              {!ocupado && <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5" strokeWidth={2.25} />}
            </button>
          </form>

          <div className="mt-8 border-t border-linha pt-6 text-sm">
            {cadastro ? (
              <button
                type="button"
                onClick={() => trocarModo("entrar")}
                className="inline-flex items-center gap-1.5 text-zinc-600 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
              >
                <ArrowLeft aria-hidden className="h-4 w-4" />
                Voltar para o login
              </button>
            ) : (
              <div className="space-y-3">
                <p className="text-zinc-600">
                  Não tem acesso?{" "}
                  <button
                    type="button"
                    onClick={() => trocarModo("cadastrar")}
                    className="font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4 transition-colors hover:decoration-ink focus-visible:outline-2 focus-visible:outline-ink"
                  >
                    Criar cadastro
                  </button>
                </p>
                <div>
                  <p className="text-zinc-600">
                    Esqueceu a senha?{" "}
                    <button
                      type="button"
                      onClick={() => setAjudaSenha((v) => !v)}
                      aria-expanded={ajudaSenha}
                      aria-controls="ajuda-senha"
                      className="font-semibold text-ink underline decoration-zinc-300 decoration-2 underline-offset-4 transition-colors hover:decoration-ink focus-visible:outline-2 focus-visible:outline-ink"
                    >
                      Solicite a redefinição ao administrador.
                    </button>
                  </p>
                  {ajudaSenha && (
                    <div id="ajuda-senha" className="anim-subir mt-3 rounded-lg border border-linha bg-zinc-50 px-4 py-3 text-[13px] leading-relaxed text-zinc-600">
                      Fale com um administrador do sistema. Ele define uma nova senha para você em <strong className="text-ink">Usuários</strong>{" "}
                      e você entra com ela. Depois, pode trocá-la em <strong className="text-ink">Configurações</strong>.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        </div>

        <p className="flex items-center justify-center gap-2 border-t border-linha px-6 py-4 text-xs text-zinc-500">
          <ShieldCheck aria-hidden className="h-3.5 w-3.5" strokeWidth={2} />
          Acesso restrito a usuários aprovados por um administrador.
        </p>
      </section>
    </main>
  );
}
