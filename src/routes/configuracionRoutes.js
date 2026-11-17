const express = require('express');
const configuracionController = require('../controllers/configuracionController');
const { verificarToken } = require('./authMiddleware');
const { requireAdmin } = require('./roleMiddleware');

const router = express.Router();

router.get('/configuracion', verificarToken, configuracionController.obtenerConfiguracion);

router.put('/configuracion', verificarToken, requireAdmin, configuracionController.actualizarConfiguracion);
router.patch('/configuracion', verificarToken, requireAdmin, configuracionController.actualizarConfiguracion);

module.exports = router;
