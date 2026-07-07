import { Response } from 'express';
import { prisma } from '../db';
import { timeToMinutes } from '../services/slotService';
import { AuthenticatedRequest } from '../middlewares/auth';

/**
 * Retorna as estatísticas consolidadas para o painel administrativo.
 */
export async function obterDashboard(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const hojeStr = new Date().toISOString().split('T')[0];
    const mesAtualPrefixo = hojeStr.substring(0, 7); // "YYYY-MM"

    // 1. Buscar todos os agendamentos relevantes (não cancelados) para as métricas
    const todosAgendamentos = await prisma.agendamento.findMany({
      include: {
        servico: true,
        barbeiro: {
          include: {
            usuario: { select: { nome: true } },
          },
        },
      },
    });

    // Filtros de faturamento
    const agendamentosHoje = todosAgendamentos.filter((a) => a.data === hojeStr);
    const agendamentosMes = todosAgendamentos.filter((a) => a.data.startsWith(mesAtualPrefixo));

    // Faturamento do Dia (Apenas Concluídos)
    const faturamentoDia = agendamentosHoje
      .filter((a) => a.status === 'CONCLUIDO')
      .reduce((soma, a) => soma + (a.precoPago || a.servico.preco || 0), 0);

    // Faturamento do Mês (Apenas Concluídos)
    const faturamentoMes = agendamentosMes
      .filter((a) => a.status === 'CONCLUIDO')
      .reduce((soma, a) => soma + (a.precoPago || a.servico.preco || 0), 0);

    // Faturamento Estimado (Hoje e Mês - incluindo Confirmados)
    const faturamentoEstimadoDia = agendamentosHoje
      .filter((a) => ['CONFIRMADO', 'CONCLUIDO'].includes(a.status))
      .reduce((soma, a) => soma + (a.precoPago || a.servico.preco || 0), 0);

    const faturamentoEstimadoMes = agendamentosMes
      .filter((a) => ['CONFIRMADO', 'CONCLUIDO'].includes(a.status))
      .reduce((soma, a) => soma + (a.precoPago || a.servico.preco || 0), 0);

    // 2. Serviços mais vendidos
    const servicosMap: Record<string, { nome: string; quantidade: number; faturamento: number }> = {};
    todosAgendamentos
      .filter((a) => ['CONFIRMADO', 'CONCLUIDO'].includes(a.status))
      .forEach((a) => {
        const id = a.servicoId;
        const preco = a.precoPago || a.servico.preco || 0;
        if (!servicosMap[id]) {
          servicosMap[id] = { nome: a.servico.nome, quantidade: 0, faturamento: 0 };
        }
        servicosMap[id].quantidade += 1;
        servicosMap[id].faturamento += preco;
      });

    const servicosMaisVendidos = Object.values(servicosMap).sort((a, b) => b.quantidade - a.quantidade);

    // 3. Taxa de ocupação por barbeiro para o dia de HOJE
    const dataObj = new Date(`${hojeStr}T12:00:00`);
    const diaSemanaHoje = dataObj.getDay();

    const barbeirosPerfis = await prisma.barbeiroPerfil.findMany({
      where: { ativo: true },
      include: {
        usuario: { select: { nome: true } },
        horariosTrabalho: {
          where: { diaSemana: diaSemanaHoje, ativo: true },
        },
      },
    });

    const taxaOcupacaoBarbeiros = barbeirosPerfis.map((barbeiro) => {
      const nomeBarbeiro = barbeiro.usuario.nome;
      const horarioTrabalho = barbeiro.horariosTrabalho[0];

      // Se o barbeiro não trabalha hoje
      if (!horarioTrabalho) {
        return {
          barbeiroId: barbeiro.id,
          nome: nomeBarbeiro,
          minutosTrabalhados: 0,
          minutosOcupados: 0,
          taxa: 0,
          status: 'Folga hoje',
        };
      }

      // Calcular tempo total disponível hoje (em minutos)
      const expInicio = timeToMinutes(horarioTrabalho.horaInicio);
      const expFim = timeToMinutes(horarioTrabalho.horaFim);
      let totalDisponivel = expFim - expInicio;

      // Descontar almoço
      if (horarioTrabalho.horaAlmocoInicio && horarioTrabalho.horaAlmocoFim) {
        const almocoInicio = timeToMinutes(horarioTrabalho.horaAlmocoInicio);
        const almocoFim = timeToMinutes(horarioTrabalho.horaAlmocoFim);
        totalDisponivel -= (almocoFim - almocoInicio);
      }

      if (totalDisponivel <= 0) totalDisponivel = 480; // Fallback seguro para 8h

      // Calcular minutos ocupados com agendamentos ativos hoje
      const agendamentosHojeBarbeiro = agendamentosHoje.filter(
        (a) => a.barbeiroId === barbeiro.id && ['PENDENTE', 'CONFIRMADO', 'CONCLUIDO'].includes(a.status)
      );

      const totalOcupado = agendamentosHojeBarbeiro.reduce((soma, a) => soma + a.servico.duracao, 0);

      // Calcular taxa final
      const taxa = parseFloat(((totalOcupado / totalDisponivel) * 100).toFixed(1));

      return {
        barbeiroId: barbeiro.id,
        nome: nomeBarbeiro,
        minutosTrabalhados: totalDisponivel,
        minutosOcupados: totalOcupado,
        taxa: Math.min(taxa, 100), // Limitar em 100%
        status: `${agendamentosHojeBarbeiro.length} agendamento(s) hoje`,
      };
    });

    // 4. Agendamentos totais por status
    const statusContagem = {
      PENDENTE: 0,
      CONFIRMADO: 0,
      CONCLUIDO: 0,
      CANCELADO: 0,
      FALTOU: 0,
    };

    todosAgendamentos.forEach((a) => {
      const s = a.status as keyof typeof statusContagem;
      if (statusContagem[s] !== undefined) {
        statusContagem[s] += 1;
      }
    });

     res.json({
      faturamento: {
        hoje: faturamentoDia,
        mes: faturamentoMes,
        estimadoHoje: faturamentoEstimadoDia,
        estimadoMes: faturamentoEstimadoMes,
      },
      servicosMaisVendidos,
      taxaOcupacaoBarbeiros,
      statusContagem,
      totalAgendamentos: todosAgendamentos.length,
    });
  } catch (error) {
     res.status(500).json({ error: 'Erro ao compilar dados do dashboard.' });
  }
}
