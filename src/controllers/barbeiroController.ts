import { Response } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../db';
import { AuthenticatedRequest } from '../middlewares/auth';

const CriarBarbeiroSchema = z.object({
  nome: z.string().min(3, 'Nome deve ter pelo menos 3 caracteres'),
  email: z.string().email('E-mail inválido'),
  senha: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
  telefone: z.string().optional(),
});

const VincularServicosSchema = z.object({
  servicoIds: z.array(z.string()).min(1, 'Selecione pelo menos um serviço'),
});

const HorarioTrabalhoSchema = z
  .object({
    diaSemana: z.number().min(0).max(6),
    horaInicio: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM inválido'),
    horaFim: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM inválido'),
    horaAlmocoInicio: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM inválido').optional().nullable(),
    horaAlmocoFim: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM inválido').optional().nullable(),
    ativo: z.boolean().default(true),
  })
  .superRefine((val, ctx) => {
    if (val.horaFim <= val.horaInicio) {
      ctx.addIssue({ code: 'custom', message: 'O fim do expediente deve ser depois do início.' });
    }
    const temInicioAlmoco = !!val.horaAlmocoInicio;
    const temFimAlmoco = !!val.horaAlmocoFim;
    if (temInicioAlmoco !== temFimAlmoco) {
      ctx.addIssue({ code: 'custom', message: 'Informe início e fim do almoço (ou deixe ambos vazios).' });
    } else if (temInicioAlmoco && temFimAlmoco) {
      if (val.horaAlmocoFim! <= val.horaAlmocoInicio!) {
        ctx.addIssue({ code: 'custom', message: 'O fim do almoço deve ser depois do início.' });
      }
      if (val.horaAlmocoInicio! < val.horaInicio || val.horaAlmocoFim! > val.horaFim) {
        ctx.addIssue({ code: 'custom', message: 'O almoço deve estar dentro do expediente.' });
      }
    }
  });

const BloqueioHorarioSchema = z
  .object({
    data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato YYYY-MM-DD inválido'),
    oDiaTodo: z.boolean().default(true),
    horaInicio: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM inválido').optional().nullable(),
    horaFim: z.string().regex(/^\d{2}:\d{2}$/, 'Formato HH:MM inválido').optional().nullable(),
    motivo: z.string().optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (!val.oDiaTodo) {
      if (!val.horaInicio || !val.horaFim) {
        ctx.addIssue({ code: 'custom', message: 'Bloqueio parcial exige hora de início e de fim.' });
      } else if (val.horaFim <= val.horaInicio) {
        ctx.addIssue({ code: 'custom', message: 'A hora final do bloqueio deve ser depois da inicial.' });
      }
    }
  });

/**
 * Listar todos os barbeiros ativos com seus serviços e horários.
 */
export async function listarBarbeiros(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const barbeiros = await prisma.barbeiroPerfil.findMany({
      where: { ativo: true },
      include: {
        usuario: {
          select: {
            id: true,
            nome: true,
            email: true,
            telefone: true,
          },
        },
        servicos: true,
        horariosTrabalho: {
          where: { ativo: true },
        },
      },
    });

    const formatado = barbeiros.map((b) => ({
      id: b.id,
      usuarioId: b.usuarioId,
      nome: b.usuario.nome,
      email: b.usuario.email,
      telefone: b.usuario.telefone,
      servicos: b.servicos,
      horariosTrabalho: b.horariosTrabalho,
    }));

     res.json(formatado);
  } catch (error) {
     res.status(500).json({ error: 'Erro ao listar barbeiros.' });
  }
}

/**
 * Criar um novo barbeiro (Apenas Admin).
 */
export async function criarBarbeiro(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const parseResult = CriarBarbeiroSchema.safeParse(req.body);
    if (!parseResult.success) {
       res.status(400).json({ error: parseResult.error.issues[0].message });
       return;
    }

    const { nome, email, senha, telefone } = parseResult.data;

    // Verificar se e-mail já existe
    const usuarioExistente = await prisma.usuario.findUnique({ where: { email } });
    if (usuarioExistente) {
       res.status(400).json({ error: 'E-mail já cadastrado.' });
       return;
    }

    const salt = await bcrypt.genSalt(10);
    const senhaHash = await bcrypt.hash(senha, salt);

    // Transação para criar usuário, perfil de barbeiro e horários de trabalho padrão
    const novoBarbeiro = await prisma.$transaction(async (tx) => {
      const usuario = await tx.usuario.create({
        data: {
          nome,
          email,
          senha: senhaHash,
          telefone,
          role: 'BARBEIRO',
        },
      });

      const perfil = await tx.barbeiroPerfil.create({
        data: {
          usuarioId: usuario.id,
        },
      });

      // Cadastrar horários de trabalho padrão de Segunda (1) a Sábado (6)
      // Segunda a Sexta: 09:00 às 18:00 com almoço das 12:00 às 13:00
      // Sábado: 09:00 às 14:00 sem almoço
      const diasPadrao = [1, 2, 3, 4, 5];
      for (const dia of diasPadrao) {
        await tx.horarioTrabalho.create({
          data: {
            barbeiroId: perfil.id,
            diaSemana: dia,
            horaInicio: '09:00',
            horaFim: '18:00',
            horaAlmocoInicio: '12:00',
            horaAlmocoFim: '13:00',
          },
        });
      }

      await tx.horarioTrabalho.create({
        data: {
          barbeiroId: perfil.id,
          diaSemana: 6, // Sábado
          horaInicio: '09:00',
          horaFim: '14:00',
          horaAlmocoInicio: null,
          horaAlmocoFim: null,
        },
      });

      return { usuario, perfil };
    });

     res.status(201).json({
      message: 'Barbeiro criado com sucesso com perfil e horários de trabalho padrão (Seg-Sáb)!',
      barbeiro: {
        id: novoBarbeiro.perfil.id,
        usuarioId: novoBarbeiro.usuario.id,
        nome: novoBarbeiro.usuario.nome,
        email: novoBarbeiro.usuario.email,
        telefone: novoBarbeiro.usuario.telefone,
      },
    });
  } catch (error) {
     res.status(500).json({ error: 'Erro ao criar barbeiro.' });
  }
}

/**
 * Vincular serviços executados por um barbeiro.
 */
export async function vincularServicos(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id: barbeiroId } = req.params;

    // Verificar se o usuário logado é o próprio barbeiro ou admin
    const logado = req.user!;
    if (logado.role !== 'ADMIN' && logado.barbeiroPerfilId !== barbeiroId) {
       res.status(403).json({ error: 'Acesso negado. Você só pode gerenciar seu próprio perfil.' });
       return;
    }

    const parseResult = VincularServicosSchema.safeParse(req.body);
    if (!parseResult.success) {
       res.status(400).json({ error: parseResult.error.issues[0].message });
       return;
    }

    const { servicoIds } = parseResult.data;

    // Garantir que todos os serviços informados existem
    const existentes = await prisma.servico.count({
      where: { id: { in: servicoIds } },
    });
    if (existentes !== servicoIds.length) {
       res.status(400).json({ error: 'Um ou mais serviços informados não existem.' });
       return;
    }

    // Atualizar relação
    const perfilAtualizado = await prisma.barbeiroPerfil.update({
      where: { id: barbeiroId },
      data: {
        servicos: {
          set: servicoIds.map((sid) => ({ id: sid })),
        },
      },
      include: {
        servicos: true,
      },
    });

     res.json({
      message: 'Serviços vinculados com sucesso!',
      servicos: perfilAtualizado.servicos,
    });
  } catch (error) {
     res.status(500).json({ error: 'Erro ao vincular serviços do barbeiro.' });
  }
}

/**
 * Configurar/atualizar horários de trabalho por dia da semana.
 */
export async function salvarHorarioTrabalho(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id: barbeiroId } = req.params;

    const logado = req.user!;
    if (logado.role !== 'ADMIN' && logado.barbeiroPerfilId !== barbeiroId) {
       res.status(403).json({ error: 'Acesso negado.' });
       return;
    }

    const parseResult = HorarioTrabalhoSchema.safeParse(req.body);
    if (!parseResult.success) {
       res.status(400).json({ error: parseResult.error.issues[0].message });
       return;
    }

    const { diaSemana, horaInicio, horaFim, horaAlmocoInicio, horaAlmocoFim, ativo } = parseResult.data;

    // Upsert (criar ou atualizar se já existir)
    const horario = await prisma.horarioTrabalho.upsert({
      where: {
        barbeiroId_diaSemana: {
          barbeiroId,
          diaSemana,
        },
      },
      update: {
        horaInicio,
        horaFim,
        horaAlmocoInicio,
        horaAlmocoFim,
        ativo,
      },
      create: {
        barbeiroId,
        diaSemana,
        horaInicio,
        horaFim,
        horaAlmocoInicio,
        horaAlmocoFim,
        ativo,
      },
    });

     res.json({ message: 'Horário de trabalho atualizado com sucesso!', horario });
  } catch (error) {
     res.status(500).json({ error: 'Erro ao configurar horário de trabalho.' });
  }
}

/**
 * Bloquear horários (folga/feriado/indisposição) por barbeiro.
 */
export async function adicionarBloqueio(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id: barbeiroId } = req.params;

    const logado = req.user!;
    if (logado.role !== 'ADMIN' && logado.barbeiroPerfilId !== barbeiroId) {
       res.status(403).json({ error: 'Acesso negado.' });
       return;
    }

    const parseResult = BloqueioHorarioSchema.safeParse(req.body);
    if (!parseResult.success) {
       res.status(400).json({ error: parseResult.error.issues[0].message });
       return;
    }

    const { data, oDiaTodo, horaInicio, horaFim, motivo } = parseResult.data;

    const bloqueio = await prisma.bloqueioHorario.create({
      data: {
        barbeiroId,
        data,
        oDiaTodo,
        horaInicio: oDiaTodo ? null : horaInicio,
        horaFim: oDiaTodo ? null : horaFim,
        motivo,
      },
    });

     res.status(201).json({ message: 'Horário bloqueado com sucesso!', bloqueio });
  } catch (error) {
     res.status(500).json({ error: 'Erro ao bloquear horário.' });
  }
}

/**
 * Listar bloqueios de horários do barbeiro.
 */
export async function listarBloqueios(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { id: barbeiroId } = req.params;

    const logado = req.user!;
    if (logado.role !== 'ADMIN' && logado.barbeiroPerfilId !== barbeiroId) {
       res.status(403).json({ error: 'Acesso negado.' });
       return;
    }

    const bloqueios = await prisma.bloqueioHorario.findMany({
      where: { barbeiroId },
      orderBy: { data: 'asc' },
    });

     res.json(bloqueios);
  } catch (error) {
     res.status(500).json({ error: 'Erro ao listar bloqueios.' });
  }
}

/**
 * Remover um bloqueio.
 */
export async function removerBloqueio(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const { bloqueioId } = req.params;

    const bloqueio = await prisma.bloqueioHorario.findUnique({
      where: { id: bloqueioId },
    });

    if (!bloqueio) {
       res.status(404).json({ error: 'Bloqueio não encontrado.' });
       return;
    }

    const logado = req.user!;
    if (logado.role !== 'ADMIN' && logado.barbeiroPerfilId !== bloqueio.barbeiroId) {
       res.status(403).json({ error: 'Acesso negado.' });
       return;
    }

    await prisma.bloqueioHorario.delete({
      where: { id: bloqueioId },
    });

     res.json({ message: 'Bloqueio removido com sucesso!' });
  } catch (error) {
     res.status(500).json({ error: 'Erro ao remover bloqueio.' });
  }
}
