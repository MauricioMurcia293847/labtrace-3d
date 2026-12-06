// Busca patrones sensibles tanto en archivos actuales como en commits locales antes de conservar o publicar cambios.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
if (resolve(process.cwd()) !== root)
    throw new Error('Ejecuta la revisión desde el directorio del proyecto.');
const git = (...args) => execFileSync('git', ['-c', 'safe.directory=' + root.replaceAll('\\', '/'), '-c', 'core.excludesfile=' + root.replaceAll('\\', '/') + '/.git/info/exclude', ...args], { encoding: 'utf8', cwd: root, stdio: ['ignore', 'pipe', 'pipe'] }).trim();
const patterns = [/-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/, /sb_secret_[A-Za-z0-9_-]{20,}/, /gh[pousr]_[A-Za-z0-9]{25,}/, /github_pat_[A-Za-z0-9_]{30,}/, /mongodb(?:\+srv)?:\/\/[^\s:/]+:[^\s@/]+@/];
const failures = [];
function scan(name, content) {
    if (content.includes('\0'))
        return;
    const sanitized = name.endsWith('.env.example') ? content.replace('USER:PASSWORD@', '') : content;
    if (patterns.some(pattern => pattern.test(sanitized)))
        failures.push(name);
    const path = name.includes(':') ? name.slice(name.indexOf(':') + 1) : name;
    if (/(?:^|\/)\.env(?:\.|$)/.test(path) && !name.endsWith('.env.example'))
        failures.push(name + ' (archivo de entorno versionado)');
}
const files = git('ls-files', '--cached', '--others', '--exclude-standard').split('\n').filter(Boolean);
for (const file of new Set(files))
    scan(file, readFileSync(resolve(root, file), 'utf8'));
const commits = git('log', '--all', '--format=%H').split('\n').filter(Boolean);
for (const commit of commits)
    for (const file of git('ls-tree', '-r', '--name-only', commit).split('\n').filter(Boolean))
        scan(commit.slice(0, 7) + ':' + file, git('show', commit + ':' + file));
if (failures.length) {
    console.error('Revisar archivos con patrones sensibles (valores omitidos):\n' + [...new Set(failures)].join('\n'));
    process.exitCode = 1;
}
else
    console.log('Sin patrones sensibles detectados en ' + new Set(files).size + ' archivos actuales y ' + commits.length + ' commits. No se mostraron valores de credenciales.');
