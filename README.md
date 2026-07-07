# 💈 Coletivo — Barbearia

Sistema de gestão e agendamento online para a barbearia Coletivo: agenda
inteligente por barbeiro, painel administrativo com métricas e área do cliente.

## Stack

- **Backend:** Node.js + Express + Prisma ORM
- **Banco de dados:** SQLite (configurável para PostgreSQL)
- **Autenticação:** JWT com controle por papel (`ADMIN`, `BARBEIRO`, `CLIENTE`) e hash bcrypt
- **Validação:** Zod
- **Frontend:** React + Vite + Tailwind CSS + Lucide

## Como executar

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar variáveis de ambiente
Copie `.env.example` para `.env` e preencha `JWT_SECRET` (gere com
`openssl rand -hex 32`) e as credenciais do administrador inicial.

### 3. Preparar o banco de dados
```bash
npx prisma generate
npx prisma db push
npm run seed   # cria apenas o usuário administrador definido no .env
```

### 4. Rodar em desenvolvimento
```bash
npm run dev
```
Aplicação disponível em **http://localhost:3000**.

### Produção
```bash
npm run build
npm start
```

## Primeiro acesso

1. Entre com o e-mail e a senha do administrador definidos no `.env`.
2. Troque a senha no menu **Alterar senha** (canto superior direito).
3. Cadastre os serviços na aba **Serviços**.
4. Cadastre a equipe na aba **Barbeiros & Escalas** (cada barbeiro recebe
   horário padrão Seg–Sex 09:00–18:00 e Sáb 09:00–14:00, ajustável).
5. Vincule os serviços que cada barbeiro executa.
6. Clientes se cadastram sozinhos na tela inicial e agendam online.

## API (resumo)

Todas as rotas ficam sob `/api`. Autenticação via header
`Authorization: Bearer <token>`.

| Método | Rota | Acesso | Descrição |
| :--- | :--- | :--- | :--- |
| POST | `/auth/registrar` | público | Cadastro de cliente |
| POST | `/auth/login` | público | Login (retorna JWT) |
| PUT | `/auth/senha` | autenticado | Troca a própria senha |
| GET | `/servicos` | público | Lista serviços |
| POST/PUT/DELETE | `/servicos[/:id]` | ADMIN | Gerencia serviços (DELETE alterna ativo) |
| GET | `/barbeiros` | público | Lista barbeiros ativos |
| POST | `/barbeiros` | ADMIN | Cria barbeiro com escala padrão |
| POST | `/barbeiros/:id/servicos` | ADMIN ou o próprio | Vincula serviços |
| POST | `/barbeiros/:id/horarios` | ADMIN ou o próprio | Define escala por dia da semana |
| GET/POST | `/barbeiros/:id/bloqueios` | ADMIN ou o próprio | Folgas e bloqueios de agenda |
| DELETE | `/barbeiros/bloqueios/:bloqueioId` | ADMIN ou o próprio | Remove bloqueio |
| GET | `/agendamentos/slots` | público | Slots livres (barbeiro + serviço + data) |
| GET/POST | `/agendamentos` | autenticado | Lista (filtrada por papel) / cria agendamento |
| PUT | `/agendamentos/:id` | autenticado | Reagenda / edita |
| PUT | `/agendamentos/:id/status` | autenticado | Altera status (`PENDENTE`, `CONFIRMADO`, `CONCLUIDO`, `CANCELADO`, `FALTOU`) |
| GET | `/dashboard` | ADMIN | Métricas: faturamento, ocupação, ranking de serviços |
