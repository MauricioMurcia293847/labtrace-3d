// Compara el origen completo, incluido protocolo y puerto; no admite credenciales ni rutas.
export function originAllowed(origin, host, protocol) {
    if (!origin || !host || !['http:', 'https:'].includes(protocol))
        return false;
    try {
        const expected = new URL(protocol + '//' + host);
        if (expected.username || expected.password || expected.pathname !== '/' || expected.search || expected.hash)
            return false;
        return expected.origin === origin;
    }
    catch {
        return false;
    }
}
