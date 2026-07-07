# 💈 Sistema de Gestão de Barbearia com Agendamento Online

Este é um **Sistema de Gestão Completo para Barbearias** desenvolvido com uma arquitetura full-stack integrada de alto desempenho, ideal para automação de atendimentos e análises administrativas em tempo real.

---

## 🛠️ Stack Tecnológica

- **Backend:** Node.js + Express + Prisma ORM
- **Banco de Dados:** SQLite (nativo e persistente para ambiente de desenvolvimento local, configurável para PostgreSQL)
- **Autenticação:** JWT (Role-Based Access Control: `ADMIN`, `BARBEIRO`, `CLIENTE`) com hash seguro via `bcryptjs`
- **Validação:** Zod schemas para requisições seguras
- **Frontend:** React + Vite + Tailwind CSS para uma interface responsiva, elegante e intuitiva
- **Ícones:** Lucide-react

---

## 🚀 Como Executar o Projeto Localmente

### 1. Instalar as dependências do projeto
```bash
npm install
```

### 2. Sincronizar o banco de dados com o Prisma
```bash
npx prisma generate
npx prisma db push
```

### 3. Semear o Banco de Dados (Dados de Exemplo)
Executa o seeder nativo para preencher o sistema com serviços, administradores, barbeiros, escalas e agendamentos de teste:
```bash
npx tsx src/seed.ts
```

### 4. Executar em modo de desenvolvimento
```bash
npm run dev
```
O servidor e a interface web integrada estarão disponíveis em: **`http://localhost:3000`**

---

## 👥 Credenciais de Teste (Criadas via Seed)

| Role | E-mail | Senha | Descrição |
| :--- | :--- | :--- | :--- |
| **ADMIN** | `admin@barbearia.com` | `admin123` | Gerencia serviços, equipe de barbeiros, escalas, bloqueios e possui dashboard de métricas |
| **BARBEIRO** | `carlos@barbearia.com` | `barbeiro123` | Perfil físico vinculado. Vê a agenda do dia e atualiza status de atendimentos |
| **BARBEIRO** | `marcos@barbearia.com` | `barbeiro123` | Perfil físico vinculado. Vê a agenda do dia e possui um bloqueio de horário simulado para hoje |
| **CLIENTE** | `pedro@cliente.com` | `cliente123` | Consegue agendar serviços online e gerenciar seu histórico pessoal de horários |
| **CLIENTE** | `ana@cliente.com` | `cliente123` | Histórico com horários já agendados para testes de faturamento |

---

## 🛰️ Coleção de Requisições REST (Exemplos com `curl`)

Você pode testar todos os endpoints REST diretamente do seu terminal. Use a coleção abaixo:

### 1. Autenticação

#### A. Cadastro de Cliente (Acesso Público)
```bash
curl -X POST http://localhost:3000/api/auth/registrar \
  -H "Content-Type: application/json" \
  -d '{
    "nome": "Lucas Silveira",
    "email": "lucas@cliente.com",
    "senha": "cliente123",
    "telefone": "(11) 98765-4321"
  }'
```

#### B. Login de Usuário (Retorna o Token JWT e as informações do usuário)
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@barbearia.com",
    "senha": "admin123"
  }'
```
> *Copie o campo `token` retornado no JSON acima para autenticar as próximas requisições utilizando o Header `Authorization: Bearer <TOKEN>`.*

---

### 2. Serviços (Apenas ADMIN)

#### A. Listar Serviços Ativos (Público/Autenticado)
```bash
curl -X GET http://localhost:3000/api/servicos
```

#### B. Criar Novo Serviço (Apenas Admin)
```bash
curl -X POST http://localhost:3000/api/servicos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <COLOQUE_O_TOKEN_AQUI>" \
  -d '{
    "nome": "Corte Blindado",
    "duracao": 45,
    "preco": 50.0
  }'
```

---

### 3. Gestão de Barbeiros & Horários (ADMIN e BARBEIRO)

#### A. Listar Barbeiros Ativos e Especialidades (Autenticado)
```bash
curl -X GET http://localhost:3000/api/barbeiros \
  -H "Authorization: Bearer <TOKEN>"
```

#### B. Vincular Serviços que o Barbeiro Executa
```bash
curl -X POST http://localhost:3000/api/barbeiros/<ID_DO_PERFIL_DO_BARBEIRO>/servicos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "servicoIds": ["<ID_DO_SERVICO_1>", "<ID_DO_SERVICO_2>"]
  }'
```

#### C. Adicionar Bloqueio de Horário (Folga, Férias ou Consulta Médica)
```bash
curl -X POST http://localhost:3000/api/barbeiros/<ID_DO_PERFIL_DO_BARBEIRO>/bloqueios \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "data": "2026-07-10",
    "oDiaTodo": false,
    "horaInicio": "14:00",
    "horaFim": "16:00",
    "motivo": "Dentista agendado"
  }'
```

---

### 4. Motor de Agendamento (Slots Inteligentes)

#### A. Buscar Slots Livres (O Coração do Sistema - Calcula disponibilidade real de horários)
Retorna apenas os slots disponíveis que respeitam o expediente do barbeiro, intervalos de almoço, bloqueios de horário e agendamentos existentes, sem sobreposições:
```bash
curl -X GET "http://localhost:3000/api/agendamentos/slots?barbeiroId=<ID_BARBEIRO>&servicoId=<ID_SERVICO>&data=2026-07-06" \
  -H "Authorization: Bearer <TOKEN>"
```

#### B. Criar um Agendamento (Cliente ou Admin)
```bash
curl -X POST http://localhost:3000/api/agendamentos \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "barbeiroId": "<ID_BARBEIRO>",
    "servicoId": "<ID_SERVICO>",
    "data": "2026-07-06",
    "horario": "11:30",
    "observacoes": "Cortar bem curto nas laterais"
  }'
```

#### C. Listar Agendamentos (Dinamiza a busca de acordo com o nível de permissão)
- **Cliente:** Vê apenas seus próprios agendamentos.
- **Barbeiro:** Vê os agendamentos vinculados a ele (ideal para filtrar por data).
- **Admin:** Vê todos os registros gerais do banco.
```bash
curl -X GET "http://localhost:3000/api/agendamentos?data=2026-07-06" \
  -H "Authorization: Bearer <TOKEN>"
```

#### D. Alterar Status de Agendamento (ADMIN, BARBEIRO ou CLIENTE cancelando o seu)
*Status válidos:* `PENDENTE`, `CONFIRMADO`, `CONCLUIDO`, `CANCELADO`, `FALTOU`.
```bash
curl -X PUT http://localhost:3000/api/agendamentos/<ID_DO_AGENDAMENTO>/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "status": "CONCLUIDO"
  }'
```

---

### 5. Métricas Administrativas (Apenas ADMIN)

#### A. Dashboard Geral de Performance
Gera dados estatísticos precisos como:
- **Faturamento do dia** (efetivo vs. estimado)
- **Faturamento do mês** (efetivo vs. estimado)
- **Rank de serviços mais vendidos**
- **Taxa de ocupação precisa** hoje de cada barbeiro da equipe em percentual:
```bash
curl -X GET http://localhost:3000/api/dashboard \
  -H "Authorization: Bearer <TOKEN>"
```
