import 'dotenv/config';
import express from 'express';
import path from 'path';
import cors from 'cors';
import { createServer as createViteServer } from 'vite';
import apiRouter from './src/routes/api';

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Habilitar CORS e decodificação de JSON no Express
  app.use(cors());
  app.use(express.json());

  // Roteamento da API Backend
  app.use('/api', apiRouter);

  // Integração com o Vite para o Frontend
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    console.log('[Dev] Servidor rodando integrado com Vite HMR.');
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
    console.log('[Prod] Servidor rodando servindo arquivos estáticos de dist/.');
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor rodando em: http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Falha ao iniciar o servidor:', err);
});
