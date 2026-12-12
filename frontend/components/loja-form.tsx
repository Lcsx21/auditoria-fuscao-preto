"use client";

import { useState } from "react";
import { useToast } from "@/components/toast";
import { Campo, Modal, Spinner } from "@/components/ui";
import { mensagemErro } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type { Loja } from "@/lib/types";

export function LojaForm({
  aberto,
  loja,
  onFechar,
  onSalvo,
}: {
  aberto: boolean;
  loja: Loja | null;
  onFechar: () => void;
  onSalvo: (l: Loja) => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState({
    codigo: loja?.codigo ?? "",
    nome: loja?.nome ?? "",
    endereco: loja?.endereco ?? "",
    responsavel: loja?.responsavel ?? "",
  });
  const [ocupado, setOcupado] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const v = e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
  };

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    const dados = {
      codigo: form.codigo.trim(),
      nome: form.nome.trim(),
      endereco: form.endereco.trim(),
      responsavel: form.responsavel.trim(),
    };
    if (!dados.codigo || !dados.nome) return toast.erro("Código e nome são obrigatórios.");
    setOcupado(true);
    const sb = createClient();
    const q = loja ? sb.from("lojas").update(dados).eq("id", loja.id) : sb.from("lojas").insert(dados);
    const { data, error } = await q.select("*").single<Loja>();
    setOcupado(false);
    if (error) return toast.erro(mensagemErro(error));
    toast.sucesso(loja ? "Loja atualizada." : "Loja cadastrada.");
    onSalvo(data);
  }

  return (
    <Modal aberto={aberto} titulo={loja ? "Editar loja" : "Nova loja"} onFechar={onFechar}>
      <form onSubmit={salvar} className="grid gap-4 sm:grid-cols-[140px_1fr]">
        <Campo label="Código *">
          <input className="input" value={form.codigo} onChange={set("codigo")} required maxLength={30} />
        </Campo>
        <Campo label="Nome da loja *">
          <input className="input" value={form.nome} onChange={set("nome")} required maxLength={120} />
        </Campo>
        <Campo label="Endereço" className="sm:col-span-2">
          <input className="input" value={form.endereco} onChange={set("endereco")} maxLength={250} />
        </Campo>
        <Campo label="Responsável" className="sm:col-span-2">
          <input className="input" value={form.responsavel} onChange={set("responsavel")} maxLength={120} />
        </Campo>
        <div className="flex justify-end gap-2 sm:col-span-2">
          <button type="button" className="btn-outline" onClick={onFechar}>
            Cancelar
          </button>
          <button className="btn-primary" disabled={ocupado}>
            {ocupado && <Spinner />} Salvar
          </button>
        </div>
      </form>
    </Modal>
  );
}
