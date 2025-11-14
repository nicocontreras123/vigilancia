import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config();

const prisma = new PrismaClient();

async function testConnection() {
  try {
    console.log('🔍 Testing database connection...');

    await prisma.$connect();
    console.log('✅ Successfully connected to database!');

    // Test query
    const userCount = await prisma.user.count();
    console.log(`📊 Users in database: ${userCount}`);

    const cameraCount = await prisma.camera.count();
    console.log(`📹 Cameras in database: ${cameraCount}`);

    const personCount = await prisma.knownPerson.count();
    console.log(`👤 Known persons in database: ${personCount}`);

    const petCount = await prisma.knownPet.count();
    console.log(`🐾 Known pets in database: ${petCount}`);

    await prisma.$disconnect();
    console.log('✅ Connection test completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Connection test failed:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

testConnection();
