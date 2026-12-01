import { prisma } from '../lib/prisma.js';

// Liveness: the process is running.
export function healthz(_req, res) {
  res.json({ status: 'ok' });
}

// Readiness: the database answers. MQTT is added in a later step.
export async function readyz(_req, res) {
  let db = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    db = true;
  } catch {
    db = false;
  }
  res.status(db ? 200 : 503).json({ db, mqtt: false });
}