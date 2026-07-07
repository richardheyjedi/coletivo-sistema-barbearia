import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { Request } from 'express';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secreto-barbearia-2026';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    nome: string;
    email: string;
    role: string;
    barbeiroPerfilId?: string | null;
  };
}

/**
 * Middleware para validar a presença e validade do token JWT.
 */
export function autenticar(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Acesso negado. Token não fornecido.' });
    return;
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as {
      id: string;
      nome: string;
      email: string;
      role: string;
      barbeiroPerfilId?: string | null;
    };

    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ error: 'Token inválido ou expirado.' });
  }
}

/**
 * Middleware para verificar as roles autorizadas para a rota.
 */
export function requerRole(rolesPermitidas: string[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ error: 'Usuário não autenticado.' });
      return;
    }

    if (!rolesPermitidas.includes(req.user.role)) {
      res.status(403).json({
        error: `Acesso proibido. Permissão necessária: [${rolesPermitidas.join(', ')}]`,
      });
      return;
    }

    next();
  };
}
