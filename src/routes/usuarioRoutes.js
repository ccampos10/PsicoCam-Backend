const express = require('express');
const usuarioController = require('../controllers/usuarioController');
const { verificarToken } = require('./authMiddleware');
const { requireAdmin } = require('./roleMiddleware');

const router = express.Router();

// SCRUM-398: listado exclusivo para cuentas de administrador
router.get('/usuarios', verificarToken, requireAdmin, usuarioController.obtenerUsuarios);

// SCRUM-397: alta de usuarios autenticada
router.post('/usuarios', verificarToken, requireAdmin, usuarioController.crearUsuario);
router.patch('/usuarios/:id', verificarToken, requireAdmin, usuarioController.actualizarUsuario);
router.delete('/usuarios/:id', verificarToken, requireAdmin, usuarioController.eliminarUsuario);

module.exports = router;
