require('dotenv').config();

// Fail-fast: sin un JWT_SECRET válido el backend no debe arrancar.
try {
    require('./src/config/jwtConfig');
} catch (error) {
    console.error(`Configuración inválida: ${error.message}`);
    process.exit(1);
}

const express = require('express');
const helmet = require('helmet');
const path = require('node:path');
const apiRoutes = require('./src/routes/apiRoutes');
const { conectarMongoDB } = require('./src/config/mongoConfig');
const usuarioRepository = require('./src/repositories/usuarioRepository');
const usuarioService = require('./src/services/usuarioService');
const { MENSAJE_PASSWORD, esPasswordValida } = require('./src/utils/passwordPolicy');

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
const HOST = process.env.HOST || '127.0.0.1';
const carpetaFrontend = path.resolve(__dirname, process.env.FRONTEND_DIST || './frontend-dist');
const usarDatosEnMemoria = process.env.USE_IN_MEMORY_DATA === 'true';

const trustProxy = process.env.TRUST_PROXY;
if (trustProxy) {
    app.set('trust proxy', /^\d+$/.test(trustProxy) ? Number(trustProxy) : trustProxy);
}

app.use(express.json());
app.get('/', (req, res, next) => {
    const dominioOrigen = process.env.REDIRECT_FROM_HOST;
    const dominioDestino = process.env.REDIRECT_TO_URL;

    if (dominioOrigen && dominioDestino && req.hostname === dominioOrigen) {
        return res.redirect(302, dominioDestino);
    }

    next();
});
app.use('/api', apiRoutes);
app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta de API no encontrada.' }));

// Rechaza rutas con segmentos ocultos o de navegación antes del fallback SPA.
app.use((req, res, next) => {
    let ruta;
    try {
        ruta = decodeURIComponent(req.originalUrl.split('?')[0]).replace(/\\/g, '/');
    } catch {
        return res.status(404).type('text').send('No encontrado.');
    }
    const sospechosa = ruta.includes('\0')
        || /%2e|%2f/i.test(ruta)
        || ruta.split('/').some((parte) => parte.startsWith('.'));
    if (sospechosa) return res.status(404).type('text').send('No encontrado.');
    next();
});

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

// Respuestas de error uniformes y sin stack traces.
app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);

    if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
        return res.status(400).json({ error: 'JSON inválido.' });
    }
    if (err?.type === 'entity.too.large') {
        return res.status(413).json({ error: 'Cuerpo de la petición demasiado grande.' });
    }

    const status = err.status || err.statusCode || 500;
    if (status >= 500) console.error(err);
    return res.status(status).json({ error: status >= 500 ? 'Error interno del servidor.' : 'Solicitud inválida.' });
});

async function crearAdministradorDesarrollo() {
    if (process.env.SEED_DEV_ADMIN !== 'true') return;

    const password = process.env.DEV_ADMIN_PASSWORD;
    if (!password) {
        throw new Error('DEV_ADMIN_PASSWORD es obligatorio cuando SEED_DEV_ADMIN=true.');
    }
    if (!esPasswordValida(password)) {
        throw new Error(`DEV_ADMIN_PASSWORD inválida. ${MENSAJE_PASSWORD}`);
    }

    const correo = process.env.DEV_ADMIN_EMAIL || 'admin@psicocam.cl';
    const existente = await usuarioRepository.obtenerPorCorreo(correo);
    if (existente) return;

    await usuarioService.registrarUsuario({
        correo,
        nombre: process.env.DEV_ADMIN_NAME || 'Administrador PsicoCam',
        password,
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
        app.listen(PORT, HOST, () => console.log(`Servidor ejecutandose en http://${HOST}:${PORT}`));
    } catch (error) {
        console.error('No se pudo iniciar el servidor:', error.message);
        process.exitCode = 1;
    }
}

iniciarServidor();
