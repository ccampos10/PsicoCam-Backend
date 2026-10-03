const express = require('express');
const usuarioRoutes = require('./usuarioRoutes');

const router = express.Router();

router.get('/', (req, res) => {
    res.status(200).json({
        mensaje: 'API de PsicoCam operativa'
    });
});

router.use(usuarioRoutes);

module.exports = router;