// Casos locales y deterministas: comprueban contratos sin modificar registros de las bases reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { authFailureStatus } from '../src/domain/auth-errors.mjs';
test('sesión ausente o token inválido requieren autenticación', () => { assert.equal(authFailureStatus({ name: 'AuthSessionMissingError' }), 401); assert.equal(authFailureStatus({ status: 401 }), 401); });
test('fallos de red y servicios no se presentan como credenciales inválidas', () => { assert.equal(authFailureStatus({ name: 'AuthRetryableFetchError', status: 0 }), 503); assert.equal(authFailureStatus({ status: 500 }), 503); });
