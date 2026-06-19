import { PrismaClient, Role } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const username = 'superadmin';
  const plainPassword = 'admin123';
  const name = 'System Super Admin';
  const email = 'superadmin@parking.com';

  const hashedPassword = await bcrypt.hash(plainPassword, 10);

  console.log('🌱 Seeding database...');

  const superadmin = await prisma.user.upsert({
    where: { username },
    update: {
      password: hashedPassword,
      name,
      role: Role.SUPER_ADMIN,
      isActive: true,
    },
    create: {
      username,
      name,
      password: hashedPassword,
      role: Role.SUPER_ADMIN,
      isActive: true,
      email,
    },
  });

  console.log(`✅ Super admin user seeded successfully: ${superadmin.username} (${superadmin.id})`);
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
