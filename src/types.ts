export type UserRole = 'ADMIN' | 'BARBEIRO' | 'CLIENTE';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  telefone?: string;
  role: UserRole;
  barbeiroPerfilId?: string | null;
}

export interface Servico {
  id: string;
  nome: string;
  duracao: number; // em minutos
  preco: number;
  ativo: boolean;
}

export interface HorarioTrabalho {
  id: string;
  barbeiroId: string;
  diaSemana: number; // 0 a 6
  horaInicio: string;
  horaFim: string;
  horaAlmocoInicio?: string | null;
  horaAlmocoFim?: string | null;
  ativo: boolean;
}

export interface BloqueioHorario {
  id: string;
  barbeiroId: string;
  data: string; // YYYY-MM-DD
  oDiaTodo: boolean;
  horaInicio?: string | null;
  horaFim?: string | null;
  motivo?: string | null;
}

export interface Barbeiro {
  id: string;
  usuarioId: string;
  nome: string;
  email: string;
  telefone?: string;
  servicos: Servico[];
  horariosTrabalho: HorarioTrabalho[];
}

export interface Agendamento {
  id: string;
  clienteId: string;
  cliente: {
    id: string;
    nome: string;
    email: string;
    telefone?: string;
  };
  barbeiroId: string;
  barbeiro: {
    id: string;
    usuario: {
      id: string;
      nome: string;
    };
  };
  servicoId: string;
  servico: Servico;
  data: string; // YYYY-MM-DD
  horario: string; // HH:MM
  status: 'PENDENTE' | 'CONFIRMADO' | 'CONCLUIDO' | 'CANCELADO' | 'FALTOU';
  precoPago?: number | null;
  observacoes?: string | null;
  criadoEm: string;
}

export interface DashboardMetrics {
  faturamento: {
    hoje: number;
    mes: number;
    estimadoHoje: number;
    estimadoMes: number;
  };
  servicosMaisVendidos: Array<{
    nome: string;
    quantidade: number;
    faturamento: number;
  }>;
  taxaOcupacaoBarbeiros: Array<{
    barbeiroId: string;
    nome: string;
    minutosTrabalhados: number;
    minutosOcupados: number;
    taxa: number;
    status: string;
  }>;
  statusContagem: {
    PENDENTE: number;
    CONFIRMADO: number;
    CONCLUIDO: number;
    CANCELADO: number;
    FALTOU: number;
  };
  totalAgendamentos: number;
}
