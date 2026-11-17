const authService = require('../services/authService');
const { NOMBRE_COOKIE_SESION, opcionesCookieSesion } = require('../config/sessionCookie');

const mensajeError = (error) => {
    if (error && error.status) {
        return error.message;
    }

    return 'Error interno al procesar la solicitud de autenticación.';
};

const authController = {
    async solicitarRestablecimiento(req, res) {
        try {
            return res.status(200).json(await authService.solicitarRestablecimiento(req.body));
        } catch (error) {
            return res.status(error.status || 500).json({ error: mensajeError(error) });
        }
    },

    async restablecerPassword(req, res) {
        try {
            return res.status(200).json(await authService.restablecerPassword(req.body));
        } catch (error) {
            return res.status(error.status || 500).json({ error: mensajeError(error) });
        }
    },

    async cerrarSesion(req, res) {
        try {
            await authService.cerrarSesion(req.usuario.id);
            res.clearCookie(NOMBRE_COOKIE_SESION, opcionesCookieSesion());
            return res.status(200).json({ mensaje: 'Sesión cerrada.' });
        } catch (error) {
            return res.status(error.status || 500).json({ error: mensajeError(error) });
        }
    },

    async iniciarSesion(req, res) {
        try {
            const resultado = await authService.iniciarSesion(req.body, req.ip);

            res.cookie(
                NOMBRE_COOKIE_SESION,
                resultado.token,
                opcionesCookieSesion(req.body?.recordarme === true)
            );
            return res.status(200).json({ usuario: resultado.usuario });
        } catch (error) {
            const status = error.status || 500;
            if (error.retryAfter) res.set('Retry-After', String(error.retryAfter));
            return res.status(status).json({ error: mensajeError(error) });
        }
    }
};

module.exports = authController;
