import { prisma } from '../db';

/**
 * Converte uma string de hora (ex: "09:30") para minutos desde a meia-noite.
 */
export function timeToMinutes(timeStr: string): number {
  const [hours, minutes] = timeStr.split(':').map(Number);
  return hours * 60 + minutes;
}

/**
 * Converte minutos desde a meia-noite para uma string de hora (ex: 570 -> "09:30").
 */
export function minutesToTime(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

interface Slot {
  horario: string;
  disponivel: boolean;
}

/**
 * Calcula os slots livres de um barbeiro para uma data e serviço específicos.
 */
export async function obterSlotsLivres(
  barbeiroId: string,
  servicoId: string,
  dataStr: string, // formato YYYY-MM-DD
  ignorarAgendamentoId?: string,
  clienteData?: string, // formato YYYY-MM-DD
  clienteHora?: string  // formato HH:MM
): Promise<string[]> {
  // 1. Validar se a data é no passado
  const hojeStr = clienteData || new Date().toISOString().split('T')[0];
  if (dataStr < hojeStr) {
    return [];
  }

  // Obter serviço para saber a duração
  const servico = await prisma.servico.findUnique({
    where: { id: servicoId, ativo: true },
  });
  if (!servico) {
    throw new Error('Serviço não encontrado ou inativo.');
  }
  const duracaoServico = servico.duracao;

  // Obter o perfil do barbeiro
  const barbeiro = await prisma.barbeiroPerfil.findUnique({
    where: { id: barbeiroId, ativo: true },
    include: {
      horariosTrabalho: true,
      bloqueios: {
        where: { data: dataStr },
      },
    },
  });
  if (!barbeiro) {
    throw new Error('Barbeiro não encontrado ou inativo.');
  }

  // 2. Verificar bloqueio do dia todo
  const bloqueioDiaTodo = barbeiro.bloqueios.find((b) => b.oDiaTodo);
  if (bloqueioDiaTodo) {
    return []; // Sem horários disponíveis (folga/feriado)
  }

  // 3. Obter o horário de trabalho correspondente ao dia da semana
  // No JS: 0 = Domingo, 1 = Segunda, etc.
  // Usamos data local segura
  const dataObj = new Date(`${dataStr}T12:00:00`);
  const diaSemana = dataObj.getDay();

  const horarioTrabalho = barbeiro.horariosTrabalho.find(
    (h) => h.diaSemana === diaSemana && h.ativo
  );
  if (!horarioTrabalho) {
    return []; // Não trabalha neste dia da semana
  }

  // Converter horários de expediente para minutos
  const expedienteInicio = timeToMinutes(horarioTrabalho.horaInicio);
  const expedienteFim = timeToMinutes(horarioTrabalho.horaFim);

  // Almoço (opcional)
  const temAlmoco = horarioTrabalho.horaAlmocoInicio && horarioTrabalho.horaAlmocoFim;
  const almocoInicio = temAlmoco ? timeToMinutes(horarioTrabalho.horaAlmocoInicio!) : null;
  const almocoFim = temAlmoco ? timeToMinutes(horarioTrabalho.horaAlmocoFim!) : null;

  // 4. Buscar agendamentos existentes ativos (status não CANCELADO e opcionalmente ignorando o editado)
  const agendamentos = await prisma.agendamento.findMany({
    where: {
      barbeiroId,
      data: dataStr,
      status: {
        in: ['PENDENTE', 'CONFIRMADO', 'CONCLUIDO'],
      },
      NOT: ignorarAgendamentoId ? { id: ignorarAgendamentoId } : undefined,
    },
    include: {
      servico: true,
    },
  });

  // Converter agendamentos para intervalos em minutos
  const intervalosAgendados = agendamentos.map((ag) => {
    const inicio = timeToMinutes(ag.horario);
    const fim = inicio + ag.servico.duracao;
    return { inicio, fim };
  });

  // Converter bloqueios parciais para intervalos em minutos
  const intervalosBloqueados = barbeiro.bloqueios
    .filter((b) => !b.oDiaTodo && b.horaInicio && b.horaFim)
    .map((b) => {
      const inicio = timeToMinutes(b.horaInicio!);
      const fim = timeToMinutes(b.horaFim!);
      return { inicio, fim };
    });

  // 5. Gerar slots candidatos a cada 15 minutos
  const slotsLivres: string[] = [];
  const passo = 15; // Intervalos de 15 minutos

  // Se for o dia atual, limitar para não exibir horários no passado
  let limiteInicioMinutos = expedienteInicio;

  if (clienteData && clienteHora && dataStr === clienteData) {
    const [cHours, cMins] = clienteHora.split(':').map(Number);
    const clienteMinutos = cHours * 60 + cMins;
    if (clienteMinutos > limiteInicioMinutos) {
      // Começa no próximo slot múltiplo de 15 minutos após agora (com 15 min de folga)
      limiteInicioMinutos = Math.ceil((clienteMinutos + 15) / passo) * passo;
    }
  } else if (!clienteData && dataStr === new Date().toISOString().split('T')[0]) {
    const agora = new Date();
    const horaAtualMinutos = agora.getHours() * 60 + agora.getMinutes();
    if (horaAtualMinutos > limiteInicioMinutos) {
      limiteInicioMinutos = Math.ceil((horaAtualMinutos + 15) / passo) * passo;
    }
  }

  for (
    let slotInicio = limiteInicioMinutos;
    slotInicio + duracaoServico <= expedienteFim;
    slotInicio += passo
  ) {
    const slotFim = slotInicio + duracaoServico;

    // A. Verificar colisão com horário de almoço
    if (temAlmoco && almocoInicio !== null && almocoFim !== null) {
      const colideAlmoco = Math.max(slotInicio, almocoInicio) < Math.min(slotFim, almocoFim);
      if (colideAlmoco) {
        continue;
      }
    }

    // B. Verificar colisão com bloqueios parciais
    let colideBloqueio = false;
    for (const bloqueio of intervalosBloqueados) {
      if (Math.max(slotInicio, bloqueio.inicio) < Math.min(slotFim, bloqueio.fim)) {
        colideBloqueio = true;
        break;
      }
    }
    if (colideBloqueio) {
      continue;
    }

    // C. Verificar colisão com agendamentos existentes
    let colideAgendamento = false;
    for (const ag of intervalosAgendados) {
      if (Math.max(slotInicio, ag.inicio) < Math.min(slotFim, ag.fim)) {
        colideAgendamento = true;
        break;
      }
    }
    if (colideAgendamento) {
      continue;
    }

    // Se passou em todas as verificações, o slot está livre!
    slotsLivres.push(minutesToTime(slotInicio));
  }

  return slotsLivres;
}
