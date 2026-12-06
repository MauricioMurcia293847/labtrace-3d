// Inyecta fallos de transporte solo en el proceso de prueba; no altera Supabase ni sus políticas.
// Solo pruebas locales: fallo controlado de transporte. No altera ninguna base.
const original = globalThis.fetch;
globalThis.fetch = async (input, init) => {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
    if (new URL(raw).hostname === new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname)
        throw new Error('FALLO_SUPABASE_CONTROLADO');
    return original(input, init);
};
