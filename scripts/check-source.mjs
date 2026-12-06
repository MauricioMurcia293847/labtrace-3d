// Comprueba sintaxis sin sustituir TypeScript, la compilación TSX ni las pruebas de ejecución.
import { readdir, readFile } from 'node:fs/promises';
import { stripTypeScriptTypes } from 'node:module';
import { SourceTextModule } from 'node:vm';
async function walk(path) { const result = []; for (const entry of await readdir(path, { withFileTypes: true })) {
    if (['.next', 'node_modules'].includes(entry.name))
        continue;
    const name = path + '/' + entry.name;
    if (entry.isDirectory())
        result.push(...await walk(name));
    else
        result.push(name);
} return result; }
const paths = [...await walk('src'), ...await walk('scripts'), ...await walk('tests'), 'next.config.ts', 'eslint.config.mjs', 'postcss.config.mjs'];
let count = 0;
for (const path of paths) {
    if (path.endsWith('.d.ts') || !(/\.(ts|mjs)$/.test(path)))
        continue;
    let source = await readFile(path, 'utf8');
    if (path.endsWith('.ts'))
        source = stripTypeScriptTypes(source, { mode: 'transform' });
    new SourceTextModule(source);
    count++;
}
console.log(count + ' archivos TS sin JSX/MJS analizados sintácticamente. No es comprobación de tipos ni compilación TSX.');
