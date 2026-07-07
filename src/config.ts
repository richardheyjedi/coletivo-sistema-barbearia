import 'dotenv/config';

const secret = process.env.JWT_SECRET;

if (!secret) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET não definido. Configure a variável no arquivo .env.');
  }
  console.warn('[Aviso] JWT_SECRET não definido no .env — usando chave de desenvolvimento insegura.');
}

export const JWT_SECRET = secret || 'chave-dev-insegura-nao-usar-em-producao';
