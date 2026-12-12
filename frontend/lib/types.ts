export type Papel = "admin" | "auditor" | "pendente";

export interface Profile {
  id: string;
  nome: string;
  usuario: string;
  papel: Papel;
  created_at: string;
}

export interface Loja {
  id: string;
  codigo: string;
  nome: string;
  endereco: string;
  responsavel: string;
  created_at: string;
  updated_at: string;
}

export type StatusAuditoria = "em_andamento" | "finalizada";

export interface Auditoria {
  id: string;
  numero: number;
  loja_id: string;
  auditor_id: string | null;
  auditor_nome: string;
  data_inicio: string;
  data_fim: string | null;
  status: StatusAuditoria;
  created_at: string;
  updated_at: string;
}

export interface AuditoriaResumo extends Auditoria {
  loja_codigo: string;
  loja_nome: string;
  qtd_itens: number;
  valor_total: number | string;
}

export interface Minucioso {
  id: string;
  auditoria_id: string;
  setor: string;
  chefe_setor: string;
  codigo_produto: string;
  descricao: string;
  fabricante: string;
  custo_unitario: number | string;
  quantidade_faltante: number | string;
  total: number | string;
  created_at: string;
  updated_at: string;
}

export type MinuciosoInput = Pick<
  Minucioso,
  "setor" | "chefe_setor" | "codigo_produto" | "descricao" | "fabricante"
> & { custo_unitario: number; quantidade_faltante: number };

export interface Produto {
  codigo: string;
  descricao: string;
  fabricante: string;
  custo_unitario: number | string;
}

export interface Historico {
  id: number;
  tabela: string;
  registro_id: string;
  acao: "INSERT" | "UPDATE" | "DELETE";
  descricao: string;
  auditoria_id: string | null;
  dados_antigos: Record<string, unknown> | null;
  dados_novos: Record<string, unknown> | null;
  usuario_nome: string | null;
  created_at: string;
}

export interface DashboardStats {
  total_lojas: number;
  auditorias_total: number;
  auditorias_finalizadas: number;
  auditorias_andamento: number;
  minuciosos_total: number;
  valor_total_faltas: number;
}
