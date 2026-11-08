const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/jwtConfig');
const usuarioRepository = require('../repositories/usuarioRepository');

const verificarToken = async (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            error: 'Acceso denegado. Token no proporcionado o formato inválido.'
        });
    }

    const token = authHeader.split(' ')[1];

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
