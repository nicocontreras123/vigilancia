import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function seed() {
  try {
    console.log('🌱 Starting database seeding...');

    // Check if admin user already exists
    const existingAdmin = await prisma.user.findFirst({
      where: { role: 'ADMIN' }
    });

    if (existingAdmin) {
      console.log('ℹ️  Admin user already exists, skipping seed');
      return;
    }

    // Create default admin user
    const hashedPassword = await bcrypt.hash('admin123', 10);

    const admin = await prisma.user.create({
      data: {
        email: 'admin@vigilancia.com',
        password: hashedPassword,
        name: 'Administrator',
        role: 'ADMIN'
      }
    });

    console.log('✅ Created admin user:');
    console.log(`   Email: ${admin.email}`);
    console.log(`   Password: admin123`);
    console.log(`   ⚠️  IMPORTANT: Change this password in production!`);

    // Create a sample camera (optional)
    const sampleCamera = await prisma.camera.create({
      data: {
        name: 'Cámara Principal',
        location: 'Entrada principal',
        rtspUrl: 'rtsp://admin:admin@192.168.1.100:554/stream1',
        ip: '192.168.1.100',
        port: 554,
        username: 'admin',
        password: 'admin',
        isActive: false // Desactivada por defecto hasta configurar
      }
    });

    console.log('✅ Created sample camera:');
    console.log(`   Name: ${sampleCamera.name}`);
    console.log(`   Location: ${sampleCamera.location}`);
    console.log(`   ⚠️  Configure with your actual camera details`);

    console.log('\n✅ Database seeded successfully!');
    console.log('\n📝 Next steps:');
    console.log('   1. Login with admin@vigilancia.com / admin123');
    console.log('   2. Change the admin password');
    console.log('   3. Configure your camera settings');
    console.log('   4. Add known persons and pets');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

seed()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
