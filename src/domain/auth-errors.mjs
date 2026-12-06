// Distingue credenciales rechazadas de una caída del proveedor para no confundir al usuario.
export function authFailureStatus(error) {
    if (!error)
        return 401;
    if (error.name === 'AuthSessionMissingError' || [400, 401, 403].includes(error.status))
        return 401;
    return 503;
}
