const express = require('express');
const { rateLimit } = require('express-rate-limit');
const authController = require('../controllers/authController');
const { verificarToken } = require('./authMiddleware');
const { RATE_WINDOW_MS, RATE_MAX } = require('../config/loginConfig');

const router = express.Router();

const loginLimiter = rateLimit({
    windowMs: RATE_WINDOW_MS,
    limit: RATE_MAX,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({
        error: 'Demasiados intentos de inicio de sesión. Intente nuevamente más tarde.'
    })
});

const restablecimientoLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (req, res) => res.status(429).json({
        error: 'Demasiadas solicitudes. Intente nuevamente más tarde.'
    })
});

router.post('/login', loginLimiter, authController.iniciarSesion);
router.post('/recuperar-contrasena', restablecimientoLimiter, authController.solicitarRestablecimiento);
router.post('/restablecer-contrasena', restablecimientoLimiter, authController.restablecerPassword);
router.post('/logout', verificarToken, authController.cerrarSesion);

module.exports = router;
