/**
 * Promove um usuário existente a ADMIN pelo email.
 *
 * Uso:
 *   npx ts-node prisma/seed-admin.ts <email>
 *   ou
 *   npm run seed:admin -- <email>
 *
 * O usuário precisa já estar cadastrado (e idealmente com email verificado)
 * antes de ser promovido.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error('Erro: informe o email. Ex.: npm run seed:admin -- admin@exemplo.com');
    process.exit(1);
  }

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`Erro: nenhum usuário encontrado com o email "${email}". Cadastre-o primeiro.`);
    process.exit(1);
  }

  const updated = await prisma.user.update({
    where: { email },
    data: { role: 'ADMIN' },
    select: { id: true, name: true, email: true, role: true },
  });

  console.log('Usuário promovido a ADMIN com sucesso:');
  console.log(updated);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
