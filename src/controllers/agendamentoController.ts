import { Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db';
import { obterSlotsLivres } from '../services/slotService';
import { AuthenticatedRequest } from '../middlewares/auth';

const CriarAgendamentoSchema = z.object({
  barbeiroId: z.string().uuid('ID do barbeiro inválido'),
  servicoId: z.string().uuid('ID do serviço inválido'),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD inválido'),
  horario: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM inválido'),
  observacoes: z.string().optional().nullable(),
});

const AtualizarAgendamentoSchema = z.object({
  barbeiroId: z.string().uuid('ID do barbeiro inválido').optional(),
  servicoId: z.string().uuid('ID do serviço inválido').optional(),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD inválido').optional(),
  horario: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM inválido').optional(),
  observacoes: z.string().optional().nullable(),
  status: z.enum(['PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO', 'FALTOU']).optional(),
});

const AlterarStatusSchema = z.object({
  status: z.enum(['PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO', 'FALTOU']),
});

/**
 * Endpoint para obter slots livres de um barbeiro para um serviço e data específicos.
 */
export async function buscarSlots(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { barbeiroId, servicoId, data, ignorarAgendamentoId, clienteData, clienteHora } = req.query;

    if (!barbeiroId || !servicoId || !data) {
       res.status(400).json({ error: 'Parâmetros barbeiroId, servicoId e data são obrigatórios.' });
       return;
    }

    const slots = await obterSlotsLivres(
      String(barbeiroId),
      String(servicoId),
      String(data),
      ignorarAgendamentoId ? String(ignorarAgendamentoId) : undefined,
      clienteData ? String(clienteData) : undefined,
      clienteHora ? String(clienteHora) : undefined
    );

     res.json({ data: String(data), slots });
  } catch (error: any) {
     res.status(500).json({ error: error.message || 'Erro ao buscar slots livres.' });
  }
}

/**
 * Criar um novo agendamento.
 */
export async function criarAgendamento(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const parseResult = CriarAgendamentoSchema.safeParse(req.body);
    if (!parseResult.success) {
       res.status(400).json({ error: parseResult.error.issues[0].message });
       return;
    }

    const { barbeiroId, servicoId, data, horario, observacoes } = parseResult.data;
    const clienteId = req.user!.id;

    // 1. Verificar se a data é no passado
    const hojeStr = new Date().toISOString().split('T')[0];
    if (data < hojeStr) {
       res.status(400).json({ error: 'Não é permitido agendar em datas passadas.' });
       return;
    }

    // 2. Buscar informações do serviço
    const servico = await prisma.servico.findUnique({
      where: { id: servicoId, ativo: true },
    });
    if (!servico) {
       res.status(404).json({ error: 'Serviço não encontrado ou inativo.' });
       return;
    }

    // 3. Calcular slots livres e verificar disponibilidade do slot escolhido
    const slotsLivres = await obterSlotsLivres(barbeiroId, servicoId, data);
    if (!slotsLivres.includes(horario)) {
       res.status(400).json({ error: 'O horário selecionado não está mais disponível.' });
       return;
    }

    // 4. Criar o agendamento
    const agendamento = await prisma.agendamento.create({
      data: {
        clienteId,
        barbeiroId,
        servicoId,
        data,
        horario,
        status: 'CONFIRMADO', // Agendamento confirmado por padrão
        precoPago: servico.preco, // Registrar preço do serviço no agendamento
        observacoes,
      },
      include: {
        barbeiro: {
          include: {
            usuario: { select: { nome: true } },
          },
        },
        servico: true,
        cliente: { select: { nome: true, email: true, telefone: true } },
      },
    });

    // 5. STUB DE NOTIFICAÇÃO (Simulação de Envio de Lembrete por E-mail/WhatsApp)
    console.log(`\n======================================================`);
    console.log(`[NOTIFICAÇÃO/LEMBRETE - SUCESSO DE AGENDAMENTO]`);
    console.log(`Destinatário: ${agendamento.cliente.nome} (${agendamento.cliente.email || 'WhatsApp: ' + agendamento.cliente.telefone})`);
    console.log(`Mensagem: Olá, ${agendamento.cliente.nome}! Seu agendamento para o serviço "${agendamento.servico.nome}" com o barbeiro ${agendamento.barbeiro.usuario.nome} em ${data} às ${horario} está CONFIRMADO. Esperamos você lá!`);
    console.log(`======================================================\n`);

     res.status(201).json({
      message: 'Agendamento realizado com sucesso!',
      agendamento,
    });
  } catch (error: any) {
     res.status(500).json({ error: error.message || 'Erro ao criar agendamento.' });
  }
}

/**
 * Listar agendamentos com filtros dinâmicos de acordo com a role do usuário logado.
 */
export async function listarAgendamentos(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const logado = req.user!;
    const { data, status } = req.query;

    const whereClause: any = {};

    // Filtros por perfil
    if (logado.role === 'CLIENTE') {
      whereClause.clienteId = logado.id;
    } else if (logado.role === 'BARBEIRO') {
      // Barbeiro vê apenas seus agendamentos
      whereClause.barbeiroId = logado.barbeiroPerfilId;
    }

    // Filtros opcionais adicionais por query params
    if (data) {
      whereClause.data = String(data);
    }
    if (status) {
      whereClause.status = String(status);
    }

    const agendamentos = await prisma.agendamento.findMany({
      where: whereClause,
      include: {
        cliente: {
          select: {
            id: true,
            nome: true,
            email: true,
            telefone: true,
          },
        },
        barbeiro: {
          include: {
            usuario: {
              select: {
                id: true,
                nome: true,
              },
            },
          },
        },
        servico: true,
      },
      orderBy: [
        { data: 'asc' },
        { horario: 'asc' },
      ],
    });

     res.json(agendamentos);
  } catch (error) {
     res.status(500).json({ error: 'Erro ao listar agendamentos.' });
  }
}

/**
 * Alterar status do agendamento (ADMIN, BARBEIRO ou o CLIENTE cancelando o seu próprio).
 */
export async function alterarStatus(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const logado = req.user!;

    const parseResult = AlterarStatusSchema.safeParse(req.body);
    if (!parseResult.success) {
       res.status(400).json({ error: parseResult.error.issues[0].message });
       return;
    }

    const { status } = parseResult.data;

    // Buscar agendamento existente
    const agendamento = await prisma.agendamento.findUnique({
      where: { id },
      include: {
        cliente: true,
        barbeiro: {
          include: { usuario: true },
        },
        servico: true,
      },
    });

    if (!agendamento) {
       res.status(404).json({ error: 'Agendamento não encontrado.' });
       return;
    }

    // Validar permissões de alteração de status
    if (logado.role === 'CLIENTE') {
      // Cliente só pode cancelar o próprio agendamento
      if (agendamento.clienteId !== logado.id) {
         res.status(403).json({ error: 'Acesso negado.' });
         return;
      }
      if (status !== 'CANCELADO') {
         res.status(400).json({ error: 'Clientes só podem cancelar agendamentos.' });
         return;
      }
    } else if (logado.role === 'BARBEIRO') {
      // Barbeiro só altera agendamentos vinculados a ele
      if (agendamento.barbeiroId !== logado.barbeiroPerfilId) {
         res.status(403).json({ error: 'Acesso negado. Este agendamento pertence a outro barbeiro.' });
         return;
      }
    }

    // Atualizar status
    const agendamentoAtualizado = await prisma.agendamento.update({
      where: { id },
      data: { status },
    });

    // Se o status mudou para CANCELADO ou CONCLUIDO, podemos simular notificações
    if (status === 'CANCELADO' || status === 'CONFIRMADO') {
      console.log(`\n======================================================`);
      console.log(`[NOTIFICAÇÃO/LEMBRETE - ATUALIZAÇÃO DE STATUS]`);
      console.log(`Destinatário: ${agendamento.cliente.nome} (${agendamento.cliente.email || 'WhatsApp: ' + agendamento.cliente.telefone})`);
      console.log(`Mensagem: Olá, ${agendamento.cliente.nome}! O status do seu agendamento para o serviço "${agendamento.servico.nome}" mudou para ${status}.`);
      console.log(`======================================================\n`);
    }

     res.json({
      message: `Status do agendamento alterado para ${status}!`,
      agendamento: agendamentoAtualizado,
    });
  } catch (error) {
     res.status(500).json({ error: 'Erro ao alterar status do agendamento.' });
  }
}

/**
 * Atualizar dados gerais de um agendamento (ADMIN, BARBEIRO ou o CLIENTE).
 */
export async function atualizarAgendamento(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const logado = req.user!;

    const parseResult = AtualizarAgendamentoSchema.safeParse(req.body);
    if (!parseResult.success) {
       res.status(400).json({ error: parseResult.error.issues[0].message });
       return;
    }

    const { barbeiroId, servicoId, data, horario, observacoes, status } = parseResult.data;

    // Buscar agendamento existente
    const agendamento = await prisma.agendamento.findUnique({
      where: { id },
    });

    if (!agendamento) {
       res.status(404).json({ error: 'Agendamento não encontrado.' });
       return;
    }

    // Validar permissões
    if (logado.role === 'CLIENTE') {
      if (agendamento.clienteId !== logado.id) {
         res.status(403).json({ error: 'Acesso negado.' });
         return;
      }
      if (status && status !== 'CANCELADO') {
         res.status(400).json({ error: 'Clientes só podem cancelar agendamentos por esse endpoint.' });
         return;
      }
    } else if (logado.role === 'BARBEIRO') {
      if (agendamento.barbeiroId !== logado.barbeiroPerfilId) {
         res.status(403).json({ error: 'Acesso negado. Este agendamento pertence a outro barbeiro.' });
         return;
      }
    }

    // Se mudou data, horário, barbeiro ou serviço, verificar disponibilidade do novo slot
    const finalBarbeiroId = barbeiroId || agendamento.barbeiroId;
    const finalServicoId = servicoId || agendamento.servicoId;
    const finalData = data || agendamento.data;
    const finalHorario = horario || agendamento.horario;

    if (barbeiroId || servicoId || data || horario) {
      // Verificar se a data é no passado
      const hojeStr = new Date().toISOString().split('T')[0];
      if (finalData < hojeStr) {
         res.status(400).json({ error: 'Não é permitido agendar em datas passadas.' });
         return;
      }

      // Verificar se o slot está livre (passando ignorarAgendamentoId para desconsiderar a própria reserva anterior)
      const slotsLivres = await obterSlotsLivres(finalBarbeiroId, finalServicoId, finalData, id);
      if (!slotsLivres.includes(finalHorario)) {
         res.status(400).json({ error: 'O horário selecionado não está disponível.' });
         return;
      }
    }

    // Buscar preço do novo serviço se mudou de serviço
    let precoPago = agendamento.precoPago;
    if (servicoId) {
      const servico = await prisma.servico.findUnique({ where: { id: servicoId } });
      if (servico) {
        precoPago = servico.preco;
      }
    }

    // Atualizar agendamento
    const agendamentoAtualizado = await prisma.agendamento.update({
      where: { id },
      data: {
        barbeiroId: finalBarbeiroId,
        servicoId: finalServicoId,
        data: finalData,
        horario: finalHorario,
        observacoes: observacoes !== undefined ? observacoes : agendamento.observacoes,
        status: status || agendamento.status,
        precoPago,
      },
      include: {
        barbeiro: {
          include: { usuario: { select: { nome: true } } },
        },
        servico: true,
        cliente: { select: { nome: true, email: true, telefone: true } },
      },
    });

     res.json({
      message: 'Agendamento atualizado com sucesso!',
      agendamento: agendamentoAtualizado,
    });
  } catch (error: any) {
     res.status(500).json({ error: error.message || 'Erro ao atualizar agendamento.' });
  }
}
