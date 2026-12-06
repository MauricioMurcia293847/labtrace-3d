// Casos locales y deterministas: comprueban contratos sin modificar registros de las bases reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { loginSchema } from '../src/validation/schemas.ts';
const email = 'login-check@labtrace.example';
test('login acepta credenciales existentes de seis caracteres y otras longitudes', () => {
    for (const length of [1, 6, 7, 8, 129, 256]) {
        const password = randomBytes(length).toString('hex').slice(0, length);
        assert.equal(loginSchema.parse({ email, password }).password, password);
    }
});
test('login conserva exactamente espacios y caracteres de la contraseña', () => {
    const password = ' ' + randomBytes(3).toString('hex') + ' ';
    assert.equal(loginSchema.parse({ email, password }).password, password);
});
test('login rechaza entradas vacías, tipos incorrectos y campos adicionales', () => {
    for (const input of [{ email, password: '' }, { email, password: 123 }, { email }, { email: 'invalid', password: randomBytes(3).toString('hex') }, { email, password: randomBytes(3).toString('hex'), role: 'admin' }])
        assert.equal(loginSchema.safeParse(input).success, false);
});
