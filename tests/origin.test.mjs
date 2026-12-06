// Casos locales y deterministas: comprueban contratos sin modificar registros de las bases reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { originAllowed } from '../src/domain/request-origin.mjs';
test('acepta localhost y loopback sin normalización que cambie el origen', () => {
    assert.equal(originAllowed('http://127.0.0.1:3100', '127.0.0.1:3100', 'http:'), true);
    assert.equal(originAllowed('http://localhost:3100', 'localhost:3100', 'http:'), true);
    assert.equal(originAllowed('http://127.0.0.1:3100', 'localhost:3100', 'http:'), false);
});
test('rechaza origen ausente, nulo, ajeno, puerto o protocolo distintos', () => {
    for (const origin of [null, 'null', 'https://ajeno.invalid', 'http://labtrace.example', 'https://labtrace.example:444'])
        assert.equal(originAllowed(origin, 'labtrace.example', 'https:'), false);
    assert.equal(originAllowed('https://labtrace.example', 'labtrace.example', 'https:'), true);
});
test('rechaza host malformado y credenciales en host', () => {
    for (const host of [null, '', 'user@labtrace.example', 'labtrace.example/path', 'labtrace.example?x=1'])
        assert.equal(originAllowed('https://labtrace.example', host, 'https:'), false);
});
