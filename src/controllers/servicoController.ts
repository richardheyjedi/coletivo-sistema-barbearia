import { Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../db';

const ServicoSchema = z.object({
  nome: z.string().min(2, 'O nome do serviço deve ter pelo menos 2 caracteres'),
  duracao: z.number().int().min(10, 'A duração mínima é de 10 minutos'),
  preco: z.number().positive('O preço deve ser maior que zero'),
});

export async function listarServicos(req: Request, res: Response): Promise<void> {
  try {
    const servicos = await prisma.servico.findMany({
      orderBy: { nome: 'asc' },
    });
     res.json(servicos);
  } catch (error) {
     res.status(500).json({ error: 'Erro ao listar serviços.' });
  }
}

export async function criarServico(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = ServicoSchema.safeParse(req.body);
    if (!parseResult.success) {
       res.status(400).json({ error: parseResult.error.issues[0].message });
       return;
    }

    const { nome, duracao, preco } = parseResult.data;

    const servico = await prisma.servico.create({
      data: {
        nome,
        duracao,
        preco,
      },
    });

     res.status(201).json({ message: 'Serviço criado com sucesso!', servico });
  } catch (error) {
     res.status(500).json({ error: 'Erro ao criar serviço.' });
  }
}

export async function atualizarServico(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const parseResult = ServicoSchema.partial().safeParse(req.body);
    if (!parseResult.success) {
       res.status(400).json({ error: parseResult.error.issues[0].message });
       return;
    }

    const servicoExistente = await prisma.servico.findUnique({
      where: { id },
    });

    if (!servicoExistente) {
       res.status(404).json({ error: 'Serviço não encontrado.' });
       return;
    }

    const servicoAtualizado = await prisma.servico.update({
      where: { id },
      data: parseResult.data,
    });

     res.json({ message: 'Serviço atualizado com sucesso!', servico: servicoAtualizado });
  } catch (error) {
     res.status(500).json({ error: 'Erro ao atualizar serviço.' });
  }
}

export async function alternarStatusServico(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;

    const servico = await prisma.servico.findUnique({
      where: { id },
    });

    if (!servico) {
       res.status(404).json({ error: 'Serviço não encontrado.' });
       return;
    }

    const servicoAtualizado = await prisma.servico.update({
      where: { id },
      data: { ativo: !servico.ativo },
    });

     res.json({
      message: `Serviço ${servicoAtualizado.ativo ? 'ativado' : 'desativado'} com sucesso!`,
      servico: servicoAtualizado,
    });
  } catch (error) {
     res.status(500).json({ error: 'Erro ao alterar status do serviço.' });
  }
}
