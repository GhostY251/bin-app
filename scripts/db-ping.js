import 'dotenv/config';
import { prisma } from '../src/lib/prisma.js';

// Asks the database to answer 1, to prove the connection works.
try {
  const rows = await prisma.$queryRaw`SELECT 1 AS ok`;
  console.log('Database answers:', rows);
} catch (err) {
  console.error('Cannot reach the database:', err.message);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}