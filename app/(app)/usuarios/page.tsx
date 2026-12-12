"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/toast";
import { Cabecalho, Carregando, Spinner, Vazio } from "@/components/ui";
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

  async function carregar() {
    const { data: d, error } = await createClient().from("profiles").select("*").order("created_at");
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
      <Cabecalho
        titulo="Usuários"
        sub="Aprove novos cadastros e defina as permissões de acesso."
      />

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
                  <th>E-mail</th>
                  <th className="hidden sm:table-cell">Cadastro</th>
                  <th>Permissão</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.map((u) => (
                  <tr key={u.id} className={u.papel === "pendente" ? "bg-brand-soft/50" : ""}>
                    <td>
                      <input
                        className="input min-w-40 border-transparent bg-transparent px-2 hover:border-zinc-300"
                        defaultValue={u.nome}
                        aria-label={`Nome de ${u.email}`}
                        onBlur={(e) => {
                          const v = e.target.value.trim();
                          if (v && v !== u.nome) atualizar(u, { nome: v });
                        }}
                      />
                    </td>
                    <td className="text-zinc-600">{u.email}</td>
                    <td className="hidden text-zinc-500 sm:table-cell">{data(u.created_at)}</td>
                    <td>
                      <div className="flex items-center gap-2">
                        <select
                          className="input w-auto py-1.5"
                          value={u.papel}
                          disabled={salvando === u.id}
                          onChange={(e) => atualizar(u, { papel: e.target.value as Papel })}
                        >
                          <option value="pendente">Pendente (sem acesso)</option>
                          <option value="auditor">Auditor</option>
                          <option value="admin">Administrador</option>
                        </select>
                        {salvando === u.id && <Spinner />}
                        {u.id === eu.id && <span className="text-xs text-zinc-400">(você)</span>}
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
        Novos usuários se cadastram pela tela de login (&quot;Criar cadastro&quot;) e entram como pendentes. O primeiro usuário do sistema
        é administrador automaticamente.
      </p>
    </>
  );
}
