import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function checkUser() {
  try {
    const users = await prisma.user.findMany();

    console.log('\n👥 Usuarios en la base de datos:\n');
    for (const user of users) {
      console.log(`📧 Email: ${user.email}`);
      console.log(`👤 Nombre: ${user.name}`);
      console.log(`🔑 Role: ${user.role}`);
      console.log(`🆔 ID: ${user.id}`);
      console.log(`📅 Creado: ${user.createdAt}`);

      // Probar password
      const testPassword = 'admin123';
      const isValid = await bcrypt.compare(testPassword, user.password);
      console.log(`🔐 Password 'admin123' válido: ${isValid ? '✅ SÍ' : '❌ NO'}`);
      console.log('---');
    }

    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ Error:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

checkUser();
