// Revisa configuración pública y cierre de acceso anónimo sin mostrar valores privados del entorno.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { execFileSync } from 'node:child_process';
const file = '.env.local';
if (!existsSync(file)) {
    console.log('ENV_LOCAL_AUSENTE');
    process.exit(1);
}
const env = parseEnv(readFileSync(file, 'utf8')), example = parseEnv(readFileSync('.env.example', 'utf8'));
const root = process.cwd().replaceAll('\\', '/');
const git = (...args) => execFileSync('git', ['-c', 'safe.directory=' + root, '-c', 'core.excludesfile=' + root + '/.git/info/exclude', ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
let ignored = false;
try {
    git('check-ignore', '--quiet', file);
    ignored = true;
}
catch { }
const tracked = git('ls-files', '--', file).length > 0;
const variables = Object.fromEntries(Object.keys(example).map(key => [key, env[key]?.trim() ? 'presente_no_vacia' : Object.hasOwn(env, key) ? 'vacia' : 'ausente']));
let validURL = false;
try {
    const url = new URL(env.NEXT_PUBLIC_SUPABASE_URL);
    validURL = url.protocol === 'https:' && url.hostname.endsWith('.supabase.co') && !url.username && !url.password && !url.search && !url.hash;
}
catch { }
const publicKey = env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.startsWith('sb_publishable_') === true;
const report = { fecha: new Date().toISOString(), archivo_existe: true, variables, excluido_git: ignored, versionado: tracked, url_https_supabase: validURL, clave_publicable_formato: publicKey, consultas: [] };
if (!ignored || tracked || !validURL || !publicKey) {
    console.log(JSON.stringify(report, null, 2));
    process.exit(1);
}
for (const path of ['/auth/v1/health', '/auth/v1/settings', '/rest/v1/laboratorios?select=id&limit=1', '/rest/v1/equipos?select=id&limit=1']) {
    const result = { endpoint: path.split('?')[0] };
    try {
        const response = await fetch(new URL(path, env.NEXT_PUBLIC_SUPABASE_URL), { headers: { apikey: env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY }, signal: AbortSignal.timeout(15000) });
        const data = await response.json().catch(() => null);
        result.http = response.status;
        if (typeof data?.code === 'string' && /^[A-Z0-9_]+$/.test(data.code))
            result.codigo = data.code;
        if (path.endsWith('settings') && response.ok) {
            result.registro_publico_desactivado = data.disable_signup === true;
            result.proveedor_email = data.external?.email === true;
        }
    }
    catch {
        result.error = 'CONEXION_NO_COMPLETADA';
        process.exitCode = 1;
    }
    report.consultas.push(result);
}
console.log(JSON.stringify(report, null, 2));
if (process.argv.includes('--save'))
    writeFileSync('docs/evidencias/supabase-conectividad.json', JSON.stringify(report, null, 2) + '\n');
