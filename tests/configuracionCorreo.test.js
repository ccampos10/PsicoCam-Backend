process.env.SQLITE_DB_PATH = ':memory:';
process.env.USE_IN_MEMORY_DATA = 'true';
process.env.JWT_SECRET = 'secreto-para-pruebas-seguro-1234';
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const usuarios = require('../src/services/usuarioService');
const db = require('../src/config/sqliteConfig');
const auth = require('../src/routes/authRoutes');
const configuracion = require('../src/routes/configuracionRoutes');

test('solo administradores guardan destinatarios válidos y se recupera la configuración', async t => {
    await usuarios.registrarUsuario({ nombre: 'Admin', correo: 'admin@example.cl', password: 'clave123', rol: 'administrador' });
    await usuarios.registrarUsuario({ nombre: 'Profesional', correo: 'prof@example.cl', password: 'clave123' });
    const app = express();
    app.use(express.json());
    app.use('/api', auth, configuracion);
    const server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    t.after(() => { server.close(); db.close(); });
    const base = `http://127.0.0.1:${server.address().port}/api`;
    async function pedir(ruta, method = 'GET', body, cookie) {
        const response = await fetch(base + ruta, { method, headers: { 'Content-Type': 'application/json', ...(cookie && { Cookie: cookie }) }, ...(body && { body: JSON.stringify(body) }) });
        return { status: response.status, body: await response.json(), headers: response.headers };
    }
    const tokenAdmin = (await pedir('/login', 'POST', { correo: 'admin@example.cl', password: 'clave123' })).headers.get('set-cookie').split(';')[0];
    const tokenProf = (await pedir('/login', 'POST', { correo: 'prof@example.cl', password: 'clave123' })).headers.get('set-cookie').split(';')[0];
    const config = { notificacionesCorreo: { modo: 'todos', incluirAdministradores: true } };
    assert.equal((await pedir('/configuracion', 'PUT', config, tokenProf)).status, 403);
    assert.equal((await pedir('/configuracion', 'PUT', { notificacionesCorreo: { modo: 'invalido', incluirAdministradores: true } }, tokenAdmin)).status, 400);
    assert.equal((await pedir('/configuracion', 'PUT', config, tokenAdmin)).status, 200);
    assert.deepEqual((await pedir('/configuracion', 'GET', undefined, tokenAdmin)).body.notificacionesCorreo, config.notificacionesCorreo);
});
