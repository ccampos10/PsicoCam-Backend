const express = require('express');
const usuarioRoutes = require('./usuarioRoutes');
const authRoutes = require('./authRoutes');
const configuracionRoutes = require('./configuracionRoutes');

const router = express.Router();

router.get('/', (req, res) => {
    res.status(200).json({
        mensaje: 'API de PsicoCam operativa'
    });
});

router.use(usuarioRoutes);
router.use(authRoutes);
router.use(configuracionRoutes);

module.exports = router;
