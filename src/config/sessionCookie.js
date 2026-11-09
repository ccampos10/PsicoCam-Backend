const NOMBRE_COOKIE_SESION = 'psicocam_session';
// Alineado con JWT_EXPIRES_IN por defecto (8 h) en jwtConfig.js.
const DURACION_COOKIE_MS = 8 * 60 * 60 * 1000;

const opcionesCookieSesion = (recordar = false) => ({
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production',
    path: '/api',
    ...(recordar ? { maxAge: DURACION_COOKIE_MS } : {})
});

module.exports = { NOMBRE_COOKIE_SESION, opcionesCookieSesion };
