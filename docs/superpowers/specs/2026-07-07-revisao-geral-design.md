# Revisão geral do sistema Coletivo — Barbearia

Data: 2026-07-07 · Status: aprovado pelo usuário

## Objetivo

Deixar o sistema 100% funcional, limpo e pronto para apresentação ao cliente:
sem dados fictícios, backend correto e validado, interface polida mantendo a
identidade visual atual (dark + laranja, streetwear).

## Decisões do usuário

- **Seed mínimo**: banco limpo com apenas 1 usuário ADMIN (`admin@coletivo.com`),
  senha forte temporária gerada e informada ao usuário.
- **Troca de senha**: adicionar endpoint + modal para o usuário logado trocar a
  própria senha (necessário por causa da senha temporária).
- **Design**: manter identidade dark/laranja; polir consistência, hierarquia,
  espaçamentos, responsividade e estados (loading/vazio/erro).

## Escopo

### 1. Limpeza de dados e resíduos de template
- Reescrever `src/seed.ts`: limpa o banco e cria somente o admin. Script `npm run seed`.
- Remover dependência `@google/genai` (não usada) e `metadata.json` (resíduo AI Studio).
- `index.html`: `lang="pt-BR"`, título "Coletivo — Barbearia", favicon.
- Remover stubs de notificação (console.log simulando e-mail/WhatsApp) em
  `agendamentoController`.
- Rodapé sem texto técnico de stack.

### 2. Correções de backend
- **Fuso horário**: helper `src/utils/data.ts` com data/hora local de
  America/Sao_Paulo; substitui todos os usos de `toISOString().split('T')[0]`
  em `slotService`, `agendamentoController` e `dashboardController`.
- **JWT_SECRET** via `.env` (com `.env.example`); `dotenv/config` carregado no
  boot; sem fallback hardcoded em produção.
- **Agendamento atômico**: criação dentro de `prisma.$transaction` com
  re-checagem do slot para evitar corrida de reserva dupla.
- **Validações Zod**: `horaFim > horaInicio` (expediente, almoço dentro do
  expediente, bloqueio parcial); bloqueio parcial exige horas; `vincularServicos`
  valida existência dos serviços (evita 500).
- **Dashboard**: query filtrada pelo mês corrente em vez de carregar a tabela
  inteira; mantém o formato de resposta.
- Mensagens de erro consistentes em todas as rotas.

### 3. Troca de senha
- `PUT /api/auth/senha` (autenticado): `{ senhaAtual, novaSenha }`, valida a
  atual com bcrypt, grava hash novo.
- Modal "Alterar senha" acessível no header para qualquer usuário logado.

### 4. Polimento visual (todas as 7 telas)
- Extrair primitivas de UI (`src/components/ui.tsx`): Button, Card, Input,
  Badge, EmptyState, Spinner — hoje as classes Tailwind são repetidas e
  divergentes entre telas.
- Revisar AuthLayout, DashboardAdmin, GerenciarServicos, GerenciarBarbeiros,
  PainelBarbeiro, AgendamentoOnline, DashboardCliente: hierarquia, espaçamento,
  alinhamento, responsividade, estados de loading/vazio/erro, microinterações.
- Sem mudança de arquitetura, sem novas features além do listado.

## Fora do escopo
- Notificações reais (e-mail/WhatsApp), pagamentos, deploy, migração de banco,
  refatoração ampla, tema claro.

## Testes e verificação
- Testes unitários (node:test via tsx) para `slotService` e helper de data.
- `npm run lint` (tsc --noEmit) limpo.
- Verificação E2E manual via API (curl): login admin, criar serviço, criar
  barbeiro, buscar slots, agendar, trocar senha.
