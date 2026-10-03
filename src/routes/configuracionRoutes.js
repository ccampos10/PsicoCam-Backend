const express = require('express');
const configuracionController = require('../controllers/configuracionController');
const { verificarToken } = require('./authMiddleware');
const { requireAdmin } = require('./roleMiddleware');

const router = express.Router();

// SCRUM-400: Obtener configuración - requiere autenticación
router.get('/configuracion', verificarToken, configuracionController.obtenerConfiguracion);

// SCRUM-401: Actualizar configuración - requiere autenticación y rol administrador
router.put('/configuracion', verificarToken, requireAdmin, configuracionController.actualizarConfiguracion);
router.patch('/configuracion', verificarToken, requireAdmin, configuracionController.actualizarConfiguracion);

module.exports = router;