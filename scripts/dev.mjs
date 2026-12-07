import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

if (existsSync('.env')) process.loadEnvFile('.env');

const children = [];
let stopping = false;

function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill();
}

function launch(args) {
  const child = spawn(process.execPath, args, { stdio: 'inherit' });
  children.push(child);
  child.on('exit', code => stop(code ?? 1));
  child.on('error', error => {
    console.error(error.message);
    stop(1);
  });
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));

launch(['--watch', 'server/index.js']);
const host = process.env.HOST && process.env.HOST !== '0.0.0.0' ? process.env.HOST : '127.0.0.1';
const healthUrl = `http://${host}:${process.env.PORT || 3001}/api/health`;
const deadline = Date.now() + 30_000;
while (!stopping && Date.now() < deadline) {
  try {
    const response = await fetch(healthUrl, { signal: AbortSignal.timeout(500) });
    if (response.ok) {
      launch(['node_modules/vite/bin/vite.js']);
      break;
    }
  } catch {
    // PostgreSQL is still initializing.
  }
  await delay(200);
}
if (!stopping && children.length === 1) {
  console.error('La API de Forma no respondió durante el arranque.');
  stop(1);
}
