// Casos locales y deterministas: comprueban contratos sin modificar registros de las bases reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { inspectUri, safeFailure } from '../scripts/check-connections.mjs';
const secret = () => randomBytes(20).toString('hex');
const uri = password => ['mongodb', '+srv://', 'labtrace_app', ':', password, '@cluster.example.mongodb.net/?retryWrites=true&w=majority'].join('');
test('URI acepta caracteres reservados codificados una sola vez sin mostrar credenciales', () => {
    const password = secret() + '@:$/?#[]%';
    const { status, valid } = inspectUri(uri(encodeURIComponent(password)), 'labtrace');
    assert.equal(valid, true);
    assert.equal(status.codificacion_credenciales_valida, true);
    assert.equal(status.doble_codificacion_posible, false);
    assert.ok(!JSON.stringify(status).includes(password));
});
test('URI rechaza contraseñas con delimitadores sin codificar', () => {
    for (const char of ['@', ':', '/', '?', '#', '[', ']', '$', '%'])
        assert.equal(inspectUri(uri(secret() + char), 'labtrace').valid, false);
});
test('URI detecta posible doble codificación sin modificar el secreto', () => {
    const { status } = inspectUri(uri(encodeURIComponent(encodeURIComponent(secret() + '@'))), 'labtrace');
    assert.equal(status.doble_codificacion_posible, true);
});
test('diagnóstico no acepta TLS desactivado ni certificados omitidos', () => {
    for (const query of ['tls=false', 'tlsInsecure=true', 'tlsAllowInvalidCertificates=true', 'tlsAllowInvalidHostnames=true'])
        assert.equal(inspectUri(uri(secret()) + '&' + query, 'labtrace').valid, false);
});
test('URI limita el diagnóstico al usuario y base académicos en Atlas', () => {
    const base = uri(secret());
    for (const value of [base.replace('labtrace_app', 'other'), base.replace('mongodb.net', 'example.org'), base.replace('mongodb+srv:', 'http:')])
        assert.equal(inspectUri(value, 'labtrace').valid, false);
    assert.equal(inspectUri(base, 'other').valid, false);
});
test('clasificación de errores distingue TLS de autenticación y no imprime mensajes', () => {
    const privateText = secret();
    const result = safeFailure({ code: 'ERR_SSL_TLSV1_ALERT_INTERNAL_ERROR', message: privateText + ' SSL alert number 80' });
    assert.equal(result.alerta_tls_80, true);
    assert.equal(result.autenticacion_rechazada, false);
    assert.ok(!JSON.stringify(result).includes(privateText));
    assert.equal(safeFailure({ code: 18 }).autenticacion_rechazada, true);
    assert.equal(safeFailure({ code: 8000, message: 'bad auth: authentication failed' }).autenticacion_rechazada, true);
    assert.equal(safeFailure({ code: 13 }).autorizacion_rechazada, true);
    assert.equal(safeFailure({ code: privateText, message: privateText }).codigo, 'OTRO_ERROR');
});
