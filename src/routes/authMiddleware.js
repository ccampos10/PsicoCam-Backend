const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/jwtConfig');
const { NOMBRE_COOKIE_SESION } = require('../config/sessionCookie');
const usuarioRepository = require('../repositories/usuarioRepository');

const leerCookie = (req, nombre) => {
    const cabecera = req.headers.cookie;
    if (!cabecera) return null;
    for (const parte of cabecera.split(';')) {
        const separador = parte.indexOf('=');
        if (separador === -1) continue;
        if (parte.slice(0, separador).trim() === nombre) {
            return decodeURIComponent(parte.slice(separador + 1));
        }
    }
    return null;
};

const verificarToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;
    const token = leerCookie(req, NOMBRE_COOKIE_SESION)
        || (authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null);

    if (!token) {
        return res.status(401).json({
            error: 'Acceso denegado. Token no proporcionado o formato inválido.'
        });
    }

    try {
        const payload = jwt.verify(token, JWT_SECRET);
        const usuario = await usuarioRepository.obtenerPorId(payload.id || payload.sub);
        if (!usuario || !usuario.esta_activo) {
            return res.status(403).json({ error: 'La cuenta no existe o está desactivada.' });
        }
        if (Number(payload.tv ?? 0) !== Number(usuario.token_version ?? 0)) {
            return res.status(401).json({ error: 'La sesión fue revocada.' });
        }
        req.usuario = { ...payload, id: usuario.id, correo: usuario.correo, rol: usuario.rol };
        return next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                error: 'Acceso denegado. El token ha expirado.'
            });
        }

        if (error.name !== 'JsonWebTokenError' && error.name !== 'NotBeforeError') {
            return res.status(500).json({ error: 'No se pudo verificar la cuenta.' });
        }

        return res.status(401).json({
            error: 'Acceso denegado. Token inválido.'
        });
    }
};

module.exports = { verificarToken };
