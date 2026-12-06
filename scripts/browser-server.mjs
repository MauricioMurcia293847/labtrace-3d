// Aísla la compilación del navegador y vacía las conexiones reales para que las pruebas no alcancen las bases.
import { spawnSync, spawn } from 'node:child_process';
const env = { ...process.env, LABTRACE_TEST_BUILD: '1', NEXT_PUBLIC_SUPABASE_URL: '', NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: '', MONGODB_URI: '', MONGODB_DB: 'labtrace', SEED_EMAIL: '', SEED_PASSWORD: '', NEXT_TELEMETRY_DISABLED: '1' };
const next = 'node_modules/next/dist/bin/next';
const build = spawnSync(process.execPath, [next, 'build'], { env, stdio: 'inherit' });
if (build.status !== 0)
    process.exit(build.status ?? 1);
const server = spawn(process.execPath, [next, 'start', '--hostname', '127.0.0.1', '--port', '3100'], { env, stdio: 'inherit' });
process.on('SIGTERM', () => server.kill());
process.on('SIGINT', () => server.kill());
server.on('error', () => { process.exitCode = 1; });
server.on('exit', code => process.exit(code ?? 0));
