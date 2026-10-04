const express = require('express');
const apiRoutes = require('./src/routes/apiRoutes');

const path = require('node:path');
const app = express();
const PORT = process.env.PORT || 3000;
const carpetaFrontend = path.resolve(__dirname, process.env.FRONTEND_DIST || '../PsicoCam-web/dist');

app.use(express.json());

app.use('/api', apiRoutes);

// Entrega el HTML principal del frontend compilado.
app.get('/', (req, res, next) => {
    res.sendFile(path.join(carpetaFrontend, 'index.html'), (error) => {
        if (!error) return;
        if (error.code === 'ENOENT') {
            return res.status(503).type('text').send('Frontend no disponible. Compila PsicoCam-web o configura FRONTEND_DIST.');
        }
        next(error);
    });
});

// Sirve los archivos JavaScript, CSS e imágenes que necesita el frontend.
app.use('/resources', express.static(carpetaFrontend, { index: false }));

app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
});
// hola mundo
