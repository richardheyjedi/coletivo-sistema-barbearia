import { Router } from 'express';
import { registrarCliente, login, alterarSenha } from '../controllers/authController';
import {
  listarServicos,
  criarServico,
  atualizarServico,
  alternarStatusServico,
} from '../controllers/servicoController';
import {
  listarBarbeiros,
  criarBarbeiro,
  vincularServicos,
  salvarHorarioTrabalho,
  adicionarBloqueio,
  listarBloqueios,
  removerBloqueio,
} from '../controllers/barbeiroController';
import {
  buscarSlots,
  criarAgendamento,
  listarAgendamentos,
  alterarStatus,
  atualizarAgendamento,
} from '../controllers/agendamentoController';
import { obterDashboard } from '../controllers/dashboardController';
import { autenticar, requerRole } from '../middlewares/auth';

const router = Router();

// ==========================================
// ROTAS DE AUTENTICAÇÃO
// ==========================================
router.post('/auth/registrar', registrarCliente);
router.post('/auth/login', login);
router.put('/auth/senha', autenticar, alterarSenha);

// ==========================================
// ROTAS DE SERVIÇOS
// ==========================================
router.get('/servicos', listarServicos);
router.post('/servicos', autenticar, requerRole(['ADMIN']), criarServico);
router.put('/servicos/:id', autenticar, requerRole(['ADMIN']), atualizarServico);
router.delete('/servicos/:id', autenticar, requerRole(['ADMIN']), alternarStatusServico);

// ==========================================
// ROTAS DE BARBEIROS
// ==========================================
router.get('/barbeiros', listarBarbeiros);
router.post('/barbeiros', autenticar, requerRole(['ADMIN']), criarBarbeiro);
router.post('/barbeiros/:id/servicos', autenticar, vincularServicos);
router.post('/barbeiros/:id/horarios', autenticar, salvarHorarioTrabalho);
router.post('/barbeiros/:id/bloqueios', autenticar, adicionarBloqueio);
router.get('/barbeiros/:id/bloqueios', autenticar, listarBloqueios);
router.delete('/barbeiros/bloqueios/:bloqueioId', autenticar, removerBloqueio);

// ==========================================
// ROTAS DE AGENDAMENTOS
// ==========================================
router.get('/agendamentos/slots', buscarSlots);
router.post('/agendamentos', autenticar, criarAgendamento);
router.get('/agendamentos', autenticar, listarAgendamentos);
router.put('/agendamentos/:id', autenticar, atualizarAgendamento);
router.put('/agendamentos/:id/status', autenticar, alterarStatus);

// ==========================================
// ROTAS DE DASHBOARD (ADMIN)
// ==========================================
router.get('/dashboard', autenticar, requerRole(['ADMIN']), obterDashboard);

export default router;
