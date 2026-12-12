"use client";

import { KeyRound, Trash } from "lucide-react";
import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Cabecalho, Campo, Carregando, Confirmar, Modal, Spinner, Vazio } from "@/components/ui";
import { useUsuario } from "@/components/usuario-context";
import { data, mensagemErro } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Papel, Profile } from "@/lib/types";

export default function UsuariosPage() {
  const toast = useToast();
  const eu = useUsuario();
  const [usuarios, setUsuarios] = useState<Profile[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState<string | null>(null);
  const [redefinindo, setRedefinindo] = useState<Profile | null>(null);
  const [removendo, setRemovendo] = useState<Profile | null>(null);

  async function carregar() {
    const { data: d, error } = await createClient()
      .from("profiles")
      .select("id, nome, usuario, papel, created_at")
      .order("created_at");
    if (error) toast.erro(mensagemErro(error));
    setUsuarios((d ?? []) as Profile[]);
    setCarregando(false);
  }

  useEffect(() => {
    carregar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function atualizar(u: Profile, campos: Partial<Pick<Profile, "papel" | "nome">>) {
    setSalvando(u.id);
    const { error } = await createClient().from("profiles").update(campos).eq("id", u.id);
    setSalvando(null);
    if (error) {
      toast.erro(mensagemErro(error));
      carregar();
      return;
    }
    setUsuarios((l) => l.map((x) => (x.id === u.id ? { ...x, ...campos } : x)));
    toast.sucesso(campos.papel ? "Permissão atualizada." : "Nome atualizado.");
  }

  if (!eu.isAdmin) return <Vazio titulo="Acesso restrito" texto="Somente administradores gerenciam usuários." />;

  const pendentes = usuarios.filter((u) => u.papel === "pendente");

  return (
    <>
      <Cabecalho titulo="Usuários" sub="Aprove novos cadastros, defina permissões e redefina senhas." />

      {pendentes.length > 0 && (
        <div className="mb-5 rounded-xl border border-brand bg-brand-soft px-5 py-4 text-sm">
          <strong>{pendentes.length}</strong> cadastro(s) aguardando aprovação. Altere a permissão para <strong>Auditor</strong> para liberar
          o acesso.
        </div>
      )}

      <div className="card">
        {carregando ? (
          <Carregando />
        ) : (
          <div className="overflow-x-auto">
            <table className="tabela">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Usuário</th>
                  <th className="hidden sm:table-cell">Cadastro</th>
                  <th>Permissão</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => (
                  <tr key={u.id} className={u.papel === "pendente" ? "bg-brand-soft/50" : ""}>
                    <td>
                      <input
                        className="input min-w-40 border-transparent bg-transparent px-2 hover:border-zinc-300"
                        defaultValue={u.nome}
                        aria-label={`Nome de ${u.usuario}`}
                        onBlur={(e) => {
                          const v = e.target.value.trim();
                          if (v && v !== u.nome) atualizar(u, { nome: v });
                        }}
                      />
                    </td>
                    <td className="font-mono text-zinc-700">{u.usuario}</td>
                    <td className="hidden text-zinc-500 sm:table-cell">{data(u.created_at)}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <select
                          className="input w-auto py-1.5"
                          value={u.papel}
                          disabled={salvando === u.id}
                          onChange={(e) => atualizar(u, { papel: e.target.value as Papel })}
                          aria-label={`Permissão de ${u.usuario}`}
                        >
                          <option value="pendente">Pendente (sem acesso)</option>
                          <option value="auditor">Auditor</option>
                          <option value="admin">Administrador</option>
                        </select>
                        {salvando === u.id && <Spinner />}
                        {u.id === eu.id && <span className="text-xs text-zinc-400">(você)</span>}
                      </div>
                    </td>
                    <td className="text-right">
                      <div className="flex justify-end gap-1">
                        <button className="btn-ghost py-1.5 text-xs" onClick={() => setRedefinindo(u)}>
                          <KeyRound className="h-3.5 w-3.5" /> Redefinir senha
                        </button>
                        {u.id !== eu.id && (
                          <button
                            className="btn-ghost py-1.5 text-xs text-red-600 hover:bg-red-50"
                            onClick={() => setRemovendo(u)}
                            aria-label={`Remover ${u.usuario}`}
                          >
                            <Trash className="h-3.5 w-3.5" /> Remover
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <p className="mt-4 text-xs text-zinc-500">
        Novos usuários se cadastram pela tela de login (&quot;Criar cadastro&quot;) com nome, usuário e senha, e entram como pendentes. Se
        alguém esquecer a senha, use &quot;Redefinir senha&quot; e informe a nova senha à pessoa.
      </p>

      {redefinindo && <RedefinirSenha usuario={redefinindo} onFechar={() => setRedefinindo(null)} />}

      <Confirmar
        aberto={!!removendo}
        perigo
        titulo="Remover usuário"
        textoConfirmar="Remover usuário"
        mensagem={
          <>
            Remover <strong>{removendo?.nome}</strong> (usuário <span className="font-mono">{removendo?.usuario}</span>)? A pessoa perde o
            acesso imediatamente e o nome de usuário fica livre para um novo cadastro. Lojas, auditorias e minuciosos registrados por ela
            continuam no sistema.
          </>
        }
        onFechar={() => setRemovendo(null)}
        onConfirmar={async () => {
          if (!removendo) return;
          const { error } = await createClient().rpc("admin_remover_usuario", { p_usuario_id: removendo.id });
          if (error) toast.erro(mensagemErro(error));
          else {
            setUsuarios((l) => l.filter((x) => x.id !== removendo.id));
            toast.sucesso(`Usuário ${removendo.usuario} removido.`);
          }
          setRemovendo(null);
        }}
      />
    </>
  );
}

function RedefinirSenha({ usuario, onFechar }: { usuario: Profile; onFechar: () => void }) {
  const toast = useToast();
  const [senha, setSenha] = useState("");
  const [conf, setConf] = useState("");
  const [ocupado, setOcupado] = useState(false);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (senha.length < 6) return toast.erro("A senha deve ter pelo menos 6 caracteres.");
    if (senha !== conf) return toast.erro("As senhas não conferem.");
    setOcupado(true);
    const { error } = await createClient().rpc("admin_redefinir_senha", { p_usuario_id: usuario.id, p_nova_senha: senha });
    setOcupado(false);
    if (error) return toast.erro(mensagemErro(error));
    toast.sucesso(`Senha de ${usuario.usuario} redefinida.`);
    onFechar();
  }

  return (
    <Modal aberto titulo="Redefinir senha" onFechar={onFechar} largura="max-w-md">
      <form onSubmit={salvar} className="space-y-4">
        <p className="text-sm text-zinc-600">
          Nova senha para <strong>{usuario.nome}</strong> (usuário <span className="font-mono">{usuario.usuario}</span>).
        </p>
        <Campo label="Nova senha">
          <input className="input" type="password" minLength={6} required value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" />
        </Campo>
        <Campo label="Confirmar nova senha">
          <input className="input" type="password" minLength={6} required value={conf} onChange={(e) => setConf(e.target.value)} autoComplete="new-password" />
        </Campo>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-outline" onClick={onFechar}>
            Cancelar
          </button>
          <button className="btn-primary" disabled={ocupado}>
            {ocupado && <Spinner />} Redefinir
          </button>
        </div>
      </form>
    </Modal>
  );
}
