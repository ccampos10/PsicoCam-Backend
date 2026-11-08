require('dotenv').config();

const express = require('express');
const helmet = require('helmet');
const path = require('node:path');
const apiRoutes = require('./src/routes/apiRoutes');
const { conectarMongoDB } = require('./src/config/mongoConfig');
const usuarioRepository = require('./src/repositories/usuarioRepository');
const usuarioService = require('./src/services/usuarioService');

const app = express();
app.disable('x-powered-by');
app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            'upgrade-insecure-requests': process.env.NODE_ENV === 'production' ? [] : null,
        },
    },
}));
const PORT = process.env.PORT || 3000;
const carpetaFrontend = path.resolve(__dirname, process.env.FRONTEND_DIST || '../PsicoCam-web/dist');
const usarDatosEnMemoria = process.env.USE_IN_MEMORY_DATA === 'true';

const trustProxy = process.env.TRUST_PROXY;
if (trustProxy) {
    app.set('trust proxy', /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);
}

app.use(express.json());
app.use('/api', apiRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta de API no encontrada.' }));
app.use('/resources', express.static(carpetaFrontend, { index: false }));
app.use(express.static(carpetaFrontend, { index: false }));

app.get('/{*splat}', (req, res, next) => {
    res.sendFile(path.join(carpetaFrontend, 'index.html'), (error) => {
        if (!error) return;
        if (error.code === 'ENOENT') {
            return res.status(503).type('text').send('Frontend no disponible. Compila PsicoCam-web o configura FRONTEND_DIST.');
        }
        next(error);
    });
});

async function crearAdministradorDesarrollo() {
    if (process.env.SEED_DEV_ADMIN !== 'true') return;

    const correo = process.env.DEV_ADMIN_EMAIL || 'admin@psicocam.cl';
    const existente = await usuarioRepository.obtenerPorCorreo(correo);
    if (existente) return;

    await usuarioService.registrarUsuario({
        correo,
        nombre: process.env.DEV_ADMIN_NAME || 'Administrador PsicoCam',
        password: process.env.DEV_ADMIN_PASSWORD || 'admin123',
        rol: 'administrador',
        esta_activo: true,
    });
    console.log(`Administrador de desarrollo creado: ${correo}`);
}

async function iniciarServidor() {
    try {
        if (usarDatosEnMemoria) {
            console.log('Usando datos en memoria para desarrollo local.');
        } else {
            await conectarMongoDB();
        }
        await crearAdministradorDesarrollo();
        app.listen(PORT, () => console.log(`Servidor ejecutandose en http://localhost:${PORT}`));
    } catch (error) {
        console.error('No se pudo iniciar el servidor:', error.message);
        process.exitCode = 1;
    }
}

iniciarServidor();
