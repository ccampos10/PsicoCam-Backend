const authService = require('../services/authService');

const mensajeError = (error) => {
    if (error && error.status) {
        return error.message;
    }

    return 'Error interno al procesar la solicitud de autenticación.';
};

// SCRUM-540: controlador de ruta POST /api/login
const authController = {
    async iniciarSesion(req, res) {
        try {
            const resultado = await authService.iniciarSesion(req.body);

            return res.status(200).json(resultado);
        } catch (error) {
            const status = error.status || 500;
            return res.status(status).json({ error: mensajeError(error) });
        }
    }
};

module.exports = authController;
