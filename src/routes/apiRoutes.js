const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
    res.status(200).json({
        mensaje: 'API de PsicoCam operativa'
    });
});

module.exports = router;