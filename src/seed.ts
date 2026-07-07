import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

/**
 * Seed mínimo de produção: limpa o banco e cria apenas o usuário
 * administrador inicial. Serviços, barbeiros, horários e agendamentos
 * são cadastrados pela própria interface do sistema.
 *
 * Credenciais controladas por variáveis de ambiente:
 *   ADMIN_NOME, ADMIN_EMAIL, ADMIN_SENHA
 */
async function main() {
  const nome = process.env.ADMIN_NOME || 'Administrador';
  const email = process.env.ADMIN_EMAIL || 'admin@coletivo.com';
  const senha = process.env.ADMIN_SENHA;

  if (!senha || senha.length < 8) {
    throw new Error(
      'Defina ADMIN_SENHA no arquivo .env (mínimo de 8 caracteres) antes de rodar o seed.'
    );
  }

  console.log('Limpando o banco de dados...');
  await prisma.agendamento.deleteMany({});
  await prisma.bloqueioHorario.deleteMany({});
  await prisma.horarioTrabalho.deleteMany({});
  await prisma.barbeiroPerfil.deleteMany({});
  await prisma.usuario.deleteMany({});
  await prisma.servico.deleteMany({});

  const senhaHash = await bcrypt.hash(senha, 10);
  await prisma.usuario.create({
    data: {
      nome,
      email,
      senha: senhaHash,
      role: 'ADMIN',
    },
  });

  console.log(`Administrador criado: ${email}`);
  console.log('Banco pronto para uso. Troque a senha no primeiro acesso (menu Alterar Senha).');
}

main()
  .catch((e) => {
    console.error('Erro ao executar o seed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
