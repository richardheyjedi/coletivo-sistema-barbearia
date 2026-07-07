import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { prisma } from '../db';
import { JWT_SECRET } from '../config';
import { AuthenticatedRequest } from '../middlewares/auth';

// Validação com Zod para Registro
const RegistroSchema = z.object({
  nome: z.string().min(3, 'O nome deve ter pelo menos 3 caracteres'),
  email: z.string().email('E-mail inválido'),
  senha: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres'),
  telefone: z.string().optional(),
});

// Validação com Zod para Login
const LoginSchema = z.object({
  email: z.string().email('E-mail inválido'),
  senha: z.string().min(1, 'Senha obrigatória'),
});

// Validação com Zod para Troca de Senha
const AlterarSenhaSchema = z.object({
  senhaAtual: z.string().min(1, 'Informe a senha atual'),
  novaSenha: z.string().min(6, 'A nova senha deve ter pelo menos 6 caracteres'),
});

export async function registrarCliente(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = RegistroSchema.safeParse(req.body);
    if (!parseResult.success) {
       res.status(400).json({ error: parseResult.error.issues[0].message });
       return;
    }

    const { nome, email, senha, telefone } = parseResult.data;

    // Verificar se e-mail já existe
    const usuarioExistente = await prisma.usuario.findUnique({
      where: { email },
    });

    if (usuarioExistente) {
       res.status(400).json({ error: 'Este e-mail já está em uso.' });
       return;
    }

    // Hash da senha
    const salt = await bcrypt.genSalt(10);
    const senhaHash = await bcrypt.hash(senha, salt);

    // Criar usuário cliente
    const novoUsuario = await prisma.usuario.create({
      data: {
        nome,
        email,
        senha: senhaHash,
        telefone,
        role: 'CLIENTE',
      },
    });

    // Gerar JWT
    const token = jwt.sign(
      { id: novoUsuario.id, nome: novoUsuario.nome, email: novoUsuario.email, role: novoUsuario.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

     res.status(201).json({
      message: 'Cliente cadastrado com sucesso!',
      token,
      usuario: {
        id: novoUsuario.id,
        nome: novoUsuario.nome,
        email: novoUsuario.email,
        role: novoUsuario.role,
      },
    });
  } catch (error: any) {
     res.status(500).json({ error: 'Erro interno do servidor ao registrar.' });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const parseResult = LoginSchema.safeParse(req.body);
    if (!parseResult.success) {
       res.status(400).json({ error: parseResult.error.issues[0].message });
       return;
    }

    const { email, senha } = parseResult.data;

    // Buscar usuário
    const usuario = await prisma.usuario.findUnique({
      where: { email },
      include: {
        barbeiroPerfil: true,
      },
    });

    if (!usuario) {
       res.status(401).json({ error: 'E-mail ou senha incorretos.' });
       return;
    }

    // Verificar senha
    const senhaCorreta = await bcrypt.compare(senha, usuario.senha);
    if (!senhaCorreta) {
       res.status(401).json({ error: 'E-mail ou senha incorretos.' });
       return;
    }

    // Obter barbeiroPerfilId se aplicável
    const barbeiroPerfilId = usuario.barbeiroPerfil?.id || null;

    // Gerar JWT
    const token = jwt.sign(
      {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        role: usuario.role,
        barbeiroPerfilId,
      },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

     res.json({
      message: 'Login realizado com sucesso!',
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        role: usuario.role,
        barbeiroPerfilId,
      },
    });
  } catch (error) {
     res.status(500).json({ error: 'Erro interno ao realizar login.' });
  }
}

export async function alterarSenha(req: AuthenticatedRequest, res: Response): Promise<void> {
  try {
    const parseResult = AlterarSenhaSchema.safeParse(req.body);
    if (!parseResult.success) {
      res.status(400).json({ error: parseResult.error.issues[0].message });
      return;
    }

    const { senhaAtual, novaSenha } = parseResult.data;
    const usuario = await prisma.usuario.findUnique({ where: { id: req.user!.id } });

    if (!usuario) {
      res.status(404).json({ error: 'Usuário não encontrado.' });
      return;
    }

    const senhaCorreta = await bcrypt.compare(senhaAtual, usuario.senha);
    if (!senhaCorreta) {
      res.status(401).json({ error: 'Senha atual incorreta.' });
      return;
    }

    const senhaHash = await bcrypt.hash(novaSenha, 10);
    await prisma.usuario.update({
      where: { id: usuario.id },
      data: { senha: senhaHash },
    });

    res.json({ message: 'Senha alterada com sucesso!' });
  } catch (error) {
    res.status(500).json({ error: 'Erro interno ao alterar a senha.' });
  }
}
