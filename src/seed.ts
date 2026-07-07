import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('Iniciando semeadura do banco de dados...');

  // 1. Limpar banco de dados existente de forma ordenada
  await prisma.agendamento.deleteMany({});
  await prisma.bloqueioHorario.deleteMany({});
  await prisma.horarioTrabalho.deleteMany({});
  await prisma.barbeiroPerfil.deleteMany({});
  await prisma.usuario.deleteMany({});
  await prisma.servico.deleteMany({});

  console.log('Banco de dados limpo!');

  // 2. Criar Serviços
  const corte = await prisma.servico.create({
    data: {
      nome: 'Corte de Cabelo Moderno',
      duracao: 30, // 30 min
      preco: 45.0,
    },
  });

  const barba = await prisma.servico.create({
    data: {
      nome: 'Barba Terapia Completa',
      duracao: 30, // 30 min
      preco: 35.0,
    },
  });

  const combo = await prisma.servico.create({
    data: {
      nome: 'Combo Imperial (Cabelo + Barba)',
      duracao: 60, // 1 hora
      preco: 70.0,
    },
  });

  const sobrancelha = await prisma.servico.create({
    data: {
      nome: 'Design de Sobrancelha',
      duracao: 15, // 15 min
      preco: 20.0,
    },
  });

  console.log('Serviços criados com sucesso!');

  // 3. Criar Usuário Admin
  const senhaHashAdmin = await bcrypt.hash('admin123', 10);
  const admin = await prisma.usuario.create({
    data: {
      nome: 'Richard Administrador',
      email: 'admin@barbearia.com',
      senha: senhaHashAdmin,
      telefone: '(11) 99999-1111',
      role: 'ADMIN',
    },
  });

  console.log('Administrador criado: admin@barbearia.com / admin123');

  // 4. Criar Barbeiro 1 (Carlos Tesoura)
  const senhaHashBarbeiro = await bcrypt.hash('barbeiro123', 10);
  const userCarlos = await prisma.usuario.create({
    data: {
      nome: 'Carlos Tesoura',
      email: 'carlos@barbearia.com',
      senha: senhaHashBarbeiro,
      telefone: '(11) 98888-2222',
      role: 'BARBEIRO',
    },
  });

  const perfilCarlos = await prisma.barbeiroPerfil.create({
    data: {
      usuarioId: userCarlos.id,
      servicos: {
        connect: [{ id: corte.id }, { id: combo.id }, { id: sobrancelha.id }],
      },
    },
  });

  // 5. Criar Barbeiro 2 (Marcos Navalha)
  const userMarcos = await prisma.usuario.create({
    data: {
      nome: 'Marcos Navalha',
      email: 'marcos@barbearia.com',
      senha: senhaHashBarbeiro,
      telefone: '(11) 97777-3333',
      role: 'BARBEIRO',
    },
  });

  const perfilMarcos = await prisma.barbeiroPerfil.create({
    data: {
      usuarioId: userMarcos.id,
      servicos: {
        connect: [{ id: barba.id }, { id: combo.id }],
      },
    },
  });

  console.log('Barbeiros criados com sucesso!');

  // 6. Cadastrar Horários de Trabalho para os Barbeiros (Segunda a Sábado)
  const diasSemana = [1, 2, 3, 4, 5]; // Segunda a Sexta
  const perfis = [perfilCarlos, perfilMarcos];

  for (const perfil of perfis) {
    // Horário de segunda a sexta: 09:00 - 18:00 (almoço 12:00 - 13:00)
    for (const dia of diasSemana) {
      await prisma.horarioTrabalho.create({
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

    // Horário de sábado: 09:00 - 14:00 (sem almoço)
    await prisma.horarioTrabalho.create({
      data: {
        barbeiroId: perfil.id,
        diaSemana: 6,
        horaInicio: '09:00',
        horaFim: '14:00',
        horaAlmocoInicio: null,
        horaAlmocoFim: null,
      },
    });
  }

  console.log('Horários de trabalho dos barbeiros configurados!');

  // 7. Criar Clientes de Teste
  const senhaHashCliente = await bcrypt.hash('cliente123', 10);
  const clientePedro = await prisma.usuario.create({
    data: {
      nome: 'Pedro Henrique',
      email: 'pedro@cliente.com',
      senha: senhaHashCliente,
      telefone: '(11) 96666-4444',
      role: 'CLIENTE',
    },
  });

  const clienteAna = await prisma.usuario.create({
    data: {
      nome: 'Ana Souza',
      email: 'ana@cliente.com',
      senha: senhaHashCliente,
      telefone: '(11) 95555-5555',
      role: 'CLIENTE',
    },
  });

  console.log('Clientes criados:');
  console.log(' - pedro@cliente.com / cliente123');
  console.log(' - ana@cliente.com / cliente123');

  // 8. Criar Bloqueio de Horário de Teste para Marcos (Hoje à tarde, ex: médico)
  const hojeStr = new Date().toISOString().split('T')[0];
  await prisma.bloqueioHorario.create({
    data: {
      barbeiroId: perfilMarcos.id,
      data: hojeStr,
      oDiaTodo: false,
      horaInicio: '14:00',
      horaFim: '16:00',
      motivo: 'Exame de rotina no médico',
    },
  });

  console.log(`Bloqueio de horário criado para Marcos hoje (${hojeStr}) entre 14:00 e 16:00`);

  // 9. Criar Agendamentos de Teste para Hoje
  // Carlos agendado às 09:30 com Pedro
  await prisma.agendamento.create({
    data: {
      clienteId: clientePedro.id,
      barbeiroId: perfilCarlos.id,
      servicoId: corte.id,
      data: hojeStr,
      horario: '09:30',
      status: 'CONCLUIDO', // Já concluído para alimentar faturamento
      precoPago: corte.preco,
      observacoes: 'Cortar baixo nas laterais',
    },
  });

  // Carlos agendado às 11:00 com Ana
  await prisma.agendamento.create({
    data: {
      clienteId: clienteAna.id,
      barbeiroId: perfilCarlos.id,
      servicoId: sobrancelha.id,
      data: hojeStr,
      horario: '11:00',
      status: 'CONFIRMADO', // Ativo para hoje
      precoPago: sobrancelha.preco,
    },
  });

  // Marcos agendado às 10:00 com Pedro (Combo)
  await prisma.agendamento.create({
    data: {
      clienteId: clientePedro.id,
      barbeiroId: perfilMarcos.id,
      servicoId: combo.id,
      data: hojeStr,
      horario: '10:00',
      status: 'CONFIRMADO', // Ativo para hoje
      precoPago: combo.preco,
    },
  });

  console.log('Agendamentos de teste criados!');
  console.log('Semeadura do banco de dados concluída com sucesso!');
}

main()
  .catch((e) => {
    console.error('Erro na semeadura do banco de dados:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
