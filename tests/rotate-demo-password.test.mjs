// Casos locales y deterministas: comprueban contratos sin modificar registros de las bases reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { PassThrough } from 'node:stream';
import { hiddenInput, rotate } from '../scripts/rotate-demo-password.mjs';
function fixture(options = {}) {
    const current = randomBytes(24).toString('base64url'), next = randomBytes(24).toString('base64url');
    const user = { id: randomBytes(16).toString('hex'), email: 'demo@labtrace.example' };
    const calls = [];
    let changed = false, revoked = false;
    const makeClient = () => ({
        auth: {
            async signInWithPassword({ email, password }) {
                calls.push('login');
                assert.equal(email, user.email);
                if (options.loginError)
                    return { error: options.loginError };
                if (password === current && changed)
                    return { error: { code: options.oldRejectCode ?? 'invalid_credentials' } };
                if (password === next && !changed && !options.verifyOnly)
                    return { error: { code: 'invalid_credentials' } };
                return { data: { user, session: { refresh_token: randomBytes(32).toString('hex') } } };
            },
            async getUser() { return { data: { user: options.wrongIdentity ? { ...user, id: 'different' } : user } }; },
            async updateUser(attributes) {
                calls.push('update');
                assert.deepEqual(Object.keys(attributes).sort(), ['current_password', 'password']);
                assert.equal(attributes.password, next);
                assert.equal(attributes.current_password, current);
                if (options.updateThrows)
                    throw new Error(current + next);
                if (options.updateError)
                    return { error: options.updateError };
                changed = true;
                return { data: { user } };
            },
            async signOut({ scope }) { calls.push('logout:' + scope); if (scope === 'global')
                revoked = true; return options.logoutError ? { error: { code: 'unexpected_failure' } } : { error: null }; },
            async refreshSession() { calls.push('refresh'); assert.equal(revoked, true); return options.refreshAccepted ? { data: { session: {} } } : { error: { code: options.refreshCode ?? 'refresh_token_not_found' } }; },
        },
        async rpc(name) { assert.equal(name, 'es_autorizado'); return { data: options.denied ? false : true }; },
        from(name) { assert.ok(['laboratorios', 'equipos'].includes(name)); return { async select(column, settings) { assert.equal(column, 'id'); assert.deepEqual(settings, { count: 'exact', head: true }); return options.readError ? { error: { code: 'network' } } : { count: name === 'laboratorios' ? 2 : 40, error: null }; } }; },
    });
    if (options.verifyOnly)
        changed = true;
    return { current, next, makeClient, calls };
}
test('rotación conserva identidad, verifica ambas claves, revoca refresh y solo cuenta registros', async () => {
    const f = fixture();
    const report = await rotate(f);
    assert.equal(report.validacion_completada, true);
    assert.equal(report.limpieza_sesiones, true);
    assert.equal(report.refresh_sesion_anterior_rechazado, true);
    assert.equal(report.password_anterior_rechazada, true);
    assert.deepEqual(report.conteos_supabase, { laboratorios: 2, equipos: 40 });
    assert.equal(report.rotacion_completada, true);
    assert.equal(report.lecturas_supabase_completadas, true);
    assert.ok(f.calls.indexOf('logout:global') < f.calls.indexOf('refresh'));
    assert.ok(!JSON.stringify(report).includes(f.current));
    assert.ok(!JSON.stringify(report).includes(f.next));
});
for (const code of ['reauthentication_needed', 'insufficient_aal', 'reauthentication_not_valid'])
    test('bloqueo oficial sin eludir protección: ' + code, async () => {
        const f = fixture({ updateError: { code, status: 400, message: randomBytes(32).toString('hex') } });
        const report = await rotate(f);
        assert.equal(report.validacion_completada, false);
        assert.equal(report.cambio_estado, 'rechazado');
        assert.equal(report.codigo_auth, code);
        assert.equal(report.confirmacion_adicional_requerida, true);
        assert.ok(!f.calls.includes('refresh'));
        assert.ok(!f.calls.includes('logout:global'));
    });
test('fallo de transporte no declara cambio rechazado ni muestra el error', async () => {
    const f = fixture({ updateThrows: true });
    const report = await rotate(f);
    assert.equal(report.cambio_estado, 'resultado_desconocido');
    assert.equal(report.validacion_completada, false);
    assert.ok(!JSON.stringify(report).includes(f.current));
    assert.ok(!JSON.stringify(report).includes(f.next));
});
for (const options of [{ refreshAccepted: true }, { refreshCode: 'over_request_rate_limit' }, { oldRejectCode: 'over_request_rate_limit' }, { logoutError: true }])
    test('no acredita éxito ante revocación, rechazo o conteos no confirmados ' + JSON.stringify(options), async () => {
        const report = await rotate(fixture(options));
        assert.equal(report.validacion_completada, false);
    });
for (const options of [{ denied: true }, { wrongIdentity: true }])
    test('precondición fallida impide cambiar contraseña ' + JSON.stringify(options), async () => {
        const f = fixture(options);
        const report = await rotate(f);
        assert.equal(report.validacion_completada, false);
        assert.ok(!f.calls.includes('update'));
    });
test('solo verificación permite completar una ejecución parcialmente realizada', async () => {
    const f = fixture({ verifyOnly: true });
    const report = await rotate({ ...f, verifyOnly: true });
    assert.equal(report.validacion_completada, true);
    assert.equal(report.cambio_estado, 'no_intentado');
    assert.ok(!f.calls.includes('update'));
});
function terminal() {
    const input = new PassThrough();
    input.isTTY = true;
    input.isRaw = false;
    input.setRawMode = value => { input.isRaw = value; };
    let text = '';
    const output = { isTTY: true, write: value => { text += value; } };
    return { input, output, text: () => text };
}
test('entrada oculta no escribe caracteres, restaura terminal y permite retroceso', async () => {
    const t = terminal(), secret = randomBytes(16).toString('hex');
    const promise = hiddenInput('Clave: ', t.input, t.output);
    for (const char of secret)
        t.input.emit('keypress', char, {});
    t.input.emit('keypress', undefined, { name: 'backspace' });
    t.input.emit('keypress', undefined, { name: 'return' });
    assert.equal(await promise, secret.slice(0, -1));
    assert.equal(t.text(), 'Clave: \n');
    assert.equal(t.input.isRaw, false);
    assert.equal(t.input.listenerCount('keypress'), 0);
});
test('Ctrl+C cancela sin eco y restaura terminal', async () => {
    const t = terminal();
    const promise = hiddenInput('Clave: ', t.input, t.output);
    t.input.emit('keypress', 'c', { ctrl: true, name: 'c' });
    await assert.rejects(promise, /CANCELADO/);
    assert.equal(t.input.isRaw, false);
    assert.equal(t.text(), 'Clave: \n');
});
test('rechaza entrada redirigida', () => {
    const t = terminal();
    t.input.isTTY = false;
    assert.throws(() => hiddenInput('Clave: ', t.input, t.output), /TERMINAL/);
});
test('Atlas inaccesible no puede bloquear ni recibir llamadas desde la rotaci?n', async () => {
    const f = fixture();
    const mongo = new Proxy({}, { get() { throw new Error('ATLAS_NO_DEBE_USARSE'); } });
    const report = await rotate({ ...f, mongo });
    assert.equal(report.rotacion_completada, true);
});
test('fallo de lecturas Supabase no invalida la rotaci?n ya verificada', async () => {
    const report = await rotate(fixture({ readError: true }));
    assert.equal(report.rotacion_completada, true);
    assert.equal(report.validacion_completada, true);
    assert.equal(report.lecturas_supabase_completadas, false);
    assert.equal(report.bloqueo_lecturas, 'LECTURAS_SUPABASE');
});
