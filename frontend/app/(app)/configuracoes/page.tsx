"use client";

import { KeyRound, Save } from "lucide-react";
import { useState } from "react";
import { Botao } from "@/components/botao";
import { useToast } from "@/components/toast";
import { Cabecalho, Campo } from "@/components/ui";
import { useUsuario } from "@/components/usuario-context";
import { dataHora, mensagemErro } from "@/lib/format";
import { PREF_MENU_RECOLHIDO, usePreferenciaBool } from "@/lib/preferencias";
import { createClient } from "@/lib/supabase/client";

function Secao({ titulo, descricao, children }: { titulo: string; descricao: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-4 border-b border-linha py-8 first:pt-0 last:border-b-0 lg:grid-cols-[280px_1fr] lg:gap-10">
      <div>
        <h2 className="secao-titulo">{titulo}</h2>
        <p className="mt-1 text-sm text-zinc-500">{descricao}</p>
      </div>
      <div className="card max-w-xl p-5">{children}</div>
    </section>
  );
}

export default function ConfiguracoesPage() {
  const toast = useToast();
  const usuario = useUsuario();
  const [recolhido, setRecolhido] = usePreferenciaBool(PREF_MENU_RECOLHIDO);

  const [nome, setNome] = useState(usuario.nome);
  const [salvandoNome, setSalvandoNome] = useState(false);

  const [senha, setSenha] = useState("");
  const [conf, setConf] = useState("");
  const [erroSenha, setErroSenha] = useState("");
  const [salvandoSenha, setSalvandoSenha] = useState(false);

  async function salvarNome(e: React.FormEvent) {
    e.preventDefault();
    const n = nome.trim();
    if (n.length < 2) return toast.erro("Informe seu nome.");
    setSalvandoNome(true);
    const { error } = await createClient().from("profiles").update({ nome: n }).eq("id", usuario.id);
    setSalvandoNome(false);
    if (error) return toast.erro(mensagemErro(error));
    usuario.atualizarPerfil({ nome: n });
    toast.sucesso("Nome atualizado.");
  }

  async function salvarSenha(e: React.FormEvent) {
    e.preventDefault();
    if (senha.length < 6) return setErroSenha("A senha deve ter pelo menos 6 caracteres.");
    if (senha !== conf) return setErroSenha("As senhas não conferem.");
    setErroSenha("");
    setSalvandoSenha(true);
    const { error } = await createClient().auth.updateUser({ password: senha });
    setSalvandoSenha(false);
    if (error) {
      const m = error.message.toLowerCase();
      return setErroSenha(m.includes("different from the old") ? "A nova senha precisa ser diferente da atual." : error.message);
    }
    setSenha("");
    setConf("");
    toast.sucesso("Senha alterada com sucesso.");
  }

  return (
    <>
      <Cabecalho titulo="Configurações" sub="Seu perfil, sua senha e preferências deste navegador." />

      <Secao titulo="Perfil" descricao="O nome aparece nas auditorias que você abre e no histórico.">
        <form onSubmit={salvarNome} className="space-y-4">
          <Campo label="Nome completo">
            <input className="input" value={nome} onChange={(e) => setNome(e.target.value)} autoComplete="name" />
          </Campo>
          <dl className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <dt className="text-xs text-zinc-500">Usuário</dt>
              <dd className="num mt-1 font-medium">{usuario.usuario}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Permissão</dt>
              <dd className="mt-1 font-medium">{usuario.isAdmin ? "Administrador" : "Auditor"}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-xs text-zinc-500">Cadastrado em</dt>
              <dd className="mt-1">{dataHora(usuario.created_at)}</dd>
            </div>
          </dl>
          <div className="flex justify-end">
            <Botao type="submit" variante="escuro" icone={Save} carregando={salvandoNome} disabled={nome.trim() === usuario.nome}>
              Salvar nome
            </Botao>
          </div>
        </form>
      </Secao>

      <Secao titulo="Senha" descricao="Use pelo menos 6 caracteres. A troca vale a partir do próximo login.">
        <form onSubmit={salvarSenha} className="space-y-4" noValidate>
          <Campo label="Nova senha">
            <input className="input" type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" />
          </Campo>
          <Campo label="Confirmar nova senha">
            <input className="input" type="password" value={conf} onChange={(e) => setConf(e.target.value)} autoComplete="new-password" />
          </Campo>
          {erroSenha && (
            <p role="alert" className="text-sm text-red-700">
              {erroSenha}
            </p>
          )}
          <div className="flex justify-end">
            <Botao type="submit" variante="escuro" icone={KeyRound} carregando={salvandoSenha} disabled={!senha || !conf}>
              Alterar senha
            </Botao>
          </div>
        </form>
      </Secao>

      <Secao titulo="Preferências" descricao="Valem só para este navegador.">
        <label className="flex cursor-pointer items-center justify-between gap-6">
          <span>
            <span className="block text-sm font-medium">Menu lateral recolhido</span>
            <span className="mt-0.5 block text-sm text-zinc-500">Mostra só os ícones no menu, deixando mais espaço para as tabelas.</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={recolhido}
            aria-label="Menu lateral recolhido"
            onClick={() => setRecolhido(!recolhido)}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink ${
              recolhido ? "bg-ink" : "bg-zinc-300"
            }`}
          >
            <span
              className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ${
                recolhido ? "translate-x-5" : ""
              }`}
            />
          </button>
        </label>
      </Secao>
    </>
  );
}
