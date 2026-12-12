"use client";

import { ArrowLeft } from "lucide-react";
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
    <main className="flex min-h-dvh flex-col bg-white lg:grid lg:grid-cols-[1.05fr_1fr]">
      <PainelMarca />

      <section className="flex flex-1 items-start justify-center px-6 py-10 sm:items-center sm:px-10 lg:py-12">
        <div className="w-full max-w-[400px]">
          <div className="mb-8 border-b border-linha pb-6">
            <h2 className="text-[28px] leading-tight font-semibold tracking-tight">{cadastro ? "Criar acesso" : "Entrar"}</h2>
            <p className="mt-2 text-sm leading-relaxed text-zinc-600">
              {cadastro
                ? "Cadastre-se para acessar a plataforma. Seu acesso será liberado após aprovação de um administrador."
                : "Use seu usuário e senha de auditor."}
            </p>
          </div>

          <form onSubmit={enviar} noValidate className="space-y-4">
            {cadastro && (
              <CampoAuth
                label="Nome completo"
                value={nome}
                onChange={alterar("nome", setNome)}
                autoComplete="name"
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
              placeholder={cadastro ? "ex.: joao.silva" : undefined}
              dica={cadastro ? REGRA_USUARIO : undefined}
              erro={erros.usuario}
            />
            <CampoAuth
              label="Senha"
              senha
              value={senha}
              onChange={alterar("senha", setSenha)}
              autoComplete={cadastro ? "new-password" : "current-password"}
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
                erro={erros.confirmacao}
              />
            )}

            {erroGeral && (
              <div role="alert" className="border-l-4 border-red-700 bg-red-50 px-3.5 py-3 text-sm text-red-800">
                {erroGeral}
              </div>
            )}

            <button
              type="submit"
              disabled={ocupado}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-[3px] bg-brand text-[15px] font-semibold text-ink transition-colors hover:bg-brand-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink active:bg-[#c99f00] disabled:cursor-wait disabled:opacity-70"
            >
              {ocupado && <Spinner />}
              {ocupado ? (cadastro ? "Criando conta..." : "Entrando...") : cadastro ? "Criar minha conta" : "Entrar"}
            </button>
          </form>

          <div className="mt-8 text-sm">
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
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => trocarModo("cadastrar")}
                  className="text-zinc-600 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ink"
                >
                  Não tem acesso? <strong className="text-ink">Criar cadastro</strong>
                </button>
                <p className="text-zinc-500">Esqueceu a senha? Peça ao administrador para redefinir.</p>
              </div>
            )}
          </div>

        </div>
      </section>
    </main>
  );
}
