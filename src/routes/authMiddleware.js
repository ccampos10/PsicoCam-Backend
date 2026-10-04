const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('../config/jwtConfig');

const verificarToken = (req, res, next) => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
            error: 'Acceso denegado. Token no proporcionado o formato inválido.'
        });
    }

    const token = authHeader.split(' ')[1];

    try {
        const payload = jwt.verify(token, JWT_SECRET);
        req.usuario = payload;
        return next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({
                error: 'Acceso denegado. El token ha expirado.'
            });
        }

        return res.status(401).json({
            error: 'Acceso denegado. Token inválido.'
        });
    }
};

module.exports = { verificarToken };