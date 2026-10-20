const express = require('express');
const authController = require('../controllers/authController');

const router = express.Router();

// SCRUM-540: controlador de ruta POST /api/login
router.post('/login', authController.iniciarSesion);

module.exports = router;
