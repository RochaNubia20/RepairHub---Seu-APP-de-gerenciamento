// Tipos compartilhados com a API e a máquina de estados da ordem (espelho da API).
export type Perfil = 'dono' | 'tecnico';
export type Status = 'recebido' | 'em_analise' | 'aguardando_aprovacao' | 'em_reparo' | 'pronto' | 'entregue' | 'cancelado';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  perfil: Perfil;
  telefone?: string | null;
}

export interface Ordem {
  id: number;
  cliente_id: number;
  cliente_nome: string;
  cliente_telefone: string;
  tecnico_id: number | null;
  tecnico_nome: string | null;
  aparelho_tipo: string;
  aparelho_marca: string;
  aparelho_modelo: string;
  aparelho_numero_serie: string | null;
  defeito_relatado: string;
  diagnostico: string | null;
  status: Status;
  valor_orcado: number;
  valor_final: number;
  data_abertura: string;
  data_entrega: string | null;
  status_desde: string | null;
  aguardando_peca: boolean;
  estoque_em_disputa: boolean;
  cancelamento_solicitado: boolean;
}

export interface OrdemDetalhe extends Ordem {
  historico: { id: number; status: Status; observacao: string | null; registrado_em: string }[];
  pecas: {
    peca_id: number;
    nome: string;
    quantidade: number;
    baixada: boolean;
    preco_venda: number;
    estoque: number;
    em_disputa: boolean;
    concorrentes: number[];
  }[];
}

// Espelha a máquina de estados da API.
export const PROXIMO: Partial<Record<Status, Status>> = {
  recebido: 'em_analise',
  em_analise: 'aguardando_aprovacao',
  aguardando_aprovacao: 'em_reparo',
  em_reparo: 'pronto',
  pronto: 'entregue',
};
export const CANCELAVEIS: Status[] = ['recebido', 'em_analise', 'aguardando_aprovacao', 'em_reparo'];
export const ENCERRADOS: Status[] = ['entregue', 'cancelado'];

// Para onde uma ordem pode ir: o próximo status e, só para o dono, "cancelado". É o que o quadro
// usa para destacar as faixas de destino do arraste e o detalhe, para mostrar os botões.
export const destinosValidos = (status: Status, perfil: Perfil): Status[] => {
  const proximo = PROXIMO[status];
  return [...(proximo ? [proximo] : []), ...(perfil === 'dono' && CANCELAVEIS.includes(status) ? (['cancelado'] as Status[]) : [])];
};
// O dono opera todas as ordens; o técnico, as pendentes e as dele.
export const podeOperar = (ordem: Pick<Ordem, 'tecnico_id'>, usuario: Pick<Usuario, 'id' | 'perfil'>) =>
  usuario.perfil === 'dono' || ordem.tecnico_id === null || ordem.tecnico_id === usuario.id;

// Resposta paginada de GET /api/v1/ordens.
export interface Pagina<T> {
  total: number;
  pagina: number;
  limite: number;
  itens: T[];
}

export interface Cliente {
  id: number;
  nome: string;
  telefone: string;
  email: string | null;
  criado_em: string;
}
export interface Peca {
  id: number;
  nome: string;
  quantidade: number;
  estoque_minimo: number;
  preco_custo: number;
  preco_venda: number;
  em_falta: boolean;
}
export interface UsuarioLista extends Usuario {
  ativo: number;
}

export interface ResumoOrdem {
  id: number;
  status: Status;
  cliente_nome: string;
  aparelho_modelo: string;
}
export interface Notificacoes {
  pecas_em_falta: Pick<Peca, 'id' | 'nome' | 'quantidade' | 'estoque_minimo'>[];
  disputas: { peca: { id: number; nome: string; quantidade: number }; demanda: number; ordens: ResumoOrdem[] }[];
  ordens_aguardando_peca: ResumoOrdem[];
  cancelamentos_solicitados?: ResumoOrdem[];
}
export const totalNotificacoes = (n: Notificacoes) =>
  n.pecas_em_falta.length +
  (n.disputas ?? []).reduce((t, d) => t + d.ordens.length, 0) +
  n.ordens_aguardando_peca.length +
  (n.cancelamentos_solicitados?.length ?? 0);

export interface Dashboard {
  periodo: { inicio: string; fim: string; fuso: number };
  abertas_no_periodo: number;
  entregues: number;
  faturamento: number;
  ticket_medio: number;
  tempo_medio_reparo_dias: number;
  serie: { dia: string; abertas: number; entregues: number; faturamento: number }[];
  por_tecnico: { id: number; nome: string; entregues: number; faturamento: number }[];
  ordens_abertas: number;
  pecas_em_falta: number;
  ordens_por_status: Record<Status, number>;
}

export const ACEITA_PECAS: Status[] = ['recebido', 'em_analise', 'aguardando_aprovacao', 'em_reparo'];
