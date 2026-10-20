require('dotenv').config();

const express = require('express');
const path = require('node:path');
const crypto = require('node:crypto');
const app = express();
const PORT = process.env.PORT || 3000;
const carpetaFrontend = path.resolve(__dirname, process.env.FRONTEND_DIST || '../PsicoCam-web/dist');

app.use(express.json());

// Datos temporales de desarrollo: se reemplazarán por SQLite y contraseñas cifradas.
const usuarios = [
    { id: 1, nombre: 'Administrador PsicoCam', correo: 'admin@psicocam.cl', contrasena: 'admin123', rol: 'Administrador', estado: 'Activo', rutasPermitidas: ['/dashboard', '/alertas', '/historial', '/bitacora', '/usuarios', '/configuracion', '/mi-cuenta'] },
    { id: 2, nombre: 'Dr. Juan Pérez', correo: 'juan.perez@psicocam.cl', contrasena: 'usuario123', rol: 'Profesional', estado: 'Activo', rutasPermitidas: ['/dashboard', '/alertas', '/historial', '/configuracion', '/mi-cuenta'] },
];
const alertas = require(path.resolve(__dirname, '../PsicoCam-web/src/services/mockData.json'));
const bitacora = [{ nivel: 'Información', descripcion: 'Inicio del servicio de monitoreo', alerta: null, fecha: '24/09/2026', hora: '11:18', usuario: 'Sistema' }, { nivel: 'Advertencia', descripcion: 'Alerta pendiente de evaluación', alerta: 'ID-001', fecha: '24/09/2026', hora: '11:18', usuario: 'Sistema' }];
let configuracion = { horaInicio: '08:00', horaTermino: '22:00', correoCliente: 'atencion.cliente@universidad.cl' };
const sesiones = new Map();
const perfilPublico = ({ contrasena, ...perfil }) => perfil;
const sesionDe = req => sesiones.get(req.headers.authorization?.replace('Bearer ', ''));
const exigirSesion = (req, res, next) => { if (!sesionDe(req)) return res.status(401).json({ error: 'Sesión no válida.' }); next(); };

app.post('/api/sesion', (req, res) => {
    const { usuario, contrasena } = req.body || {};
    const perfil = usuarios.find(item => item.estado === 'Activo' && (item.correo === usuario || item.nombre === usuario) && item.contrasena === contrasena);
    if (!perfil) return res.status(401).json({ error: 'Credenciales inválidas.' });
    const token = crypto.randomUUID(); sesiones.set(token, perfil.id);
    res.json({ usuario: perfilPublico(perfil), token });
});
app.get('/api/sesion', (req, res) => { const id = sesionDe(req); const perfil = usuarios.find(item => item.id === id); if (!perfil) return res.status(401).json({ error: 'Sesión no válida.' }); res.json({ usuario: perfilPublico(perfil) }); });
app.delete('/api/sesion', (req, res) => { const token = req.headers.authorization?.replace('Bearer ', ''); if (token) sesiones.delete(token); res.status(204).end(); });
app.get('/api/bitacora', exigirSesion, (req, res) => res.json(bitacora));
app.get('/api/alertas', exigirSesion, (req, res) => { const { categoria, nivel, fecha } = req.query; res.json(alertas.filter(item => (!categoria || item.categoria === categoria) && (!nivel || item.nivel === nivel) && (!fecha || item.fecha === fecha))); });
app.put('/api/alertas/:id/evaluacion', exigirSesion, (req, res) => { const alerta = alertas.find(item => String(item.id) === req.params.id); if (!alerta) return res.status(404).json({ error: 'Alerta no encontrada.' }); alerta.estado = `Evaluada (${req.body.estadoEvaluacion})`; res.json(alerta); });
app.get('/api/configuracion', exigirSesion, (req, res) => res.json(configuracion));
app.put('/api/configuracion', exigirSesion, (req, res) => { configuracion = { ...configuracion, ...req.body }; res.json(configuracion); });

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
