import { env } from './config/env.js';

console.log(`Config OK. The server will listen on port ${env.PORT} (${env.NODE_ENV}).`);