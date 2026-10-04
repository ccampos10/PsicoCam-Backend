const usuarioRepository = require('../repositories/usuarioRepository');

const ROL_ADMINISTRADOR = 'administrador';

const obtenerIdToken = (req) => {
    const payload = req.usuario || {};
    return payload.id || payload.sub || payload.usuarioId || null;
};

// Verifica que la cuenta autenticada exista, esté activa y tenga rol 'administrador'
const requireAdmin = async (req, res, next) => {
    const payload = req.usuario || {};

    if (payload.rol !== ROL_ADMINISTRADOR) {
        const id = obtenerIdToken(req);

        if (!id) {
            return res.status(403).json({
                error: 'Acceso denegado. Se requiere rol administrador.'
            });
        }

        try {
            const usuario = await usuarioRepository.verificarPermisos(id);

            if (!usuario || usuario.rol !== ROL_ADMINISTRADOR) {
                return res.status(403).json({
                    error: 'Acceso denegado. Se requiere rol administrador.'
                });
            }
        } catch (error) {
            return res.status(500).json({
                error: 'Error interno al verificar los permisos del usuario.'
            });
        }
    }

    return next();
};

module.exports = { requireAdmin };