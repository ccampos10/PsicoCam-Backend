process.env.SQLITE_DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secreto-para-pruebas-seguro-1234';
process.env.LOGIN_RATE_MAX = '1000';
process.env.LOGIN_MAX_INTENTOS = '3';
process.env.LOGIN_BLOQUEO_MS = '100';
process.env.LOGIN_VENTANA_MS = '1000';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const usuarios = require('../src/services/usuarioService');
const authRoutes = require('../src/routes/authRoutes');
const db = require('../src/config/sqliteConfig');

const esperar = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

test('bloquea temporalmente los intentos fallidos sin revelar si el correo existe', async (t) => {
    await usuarios.registrarUsuario({ nombre: 'Ana', correo: 'ana@example.cl', password: 'clave123' });
    await usuarios.registrarUsuario({ nombre: 'Bea', correo: 'bea@example.cl', password: 'clave123' });

    const app = express();
    app.use(express.json());
    app.use('/api', authRoutes);
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    t.after(() => { server.close(); db.close(); });

    const url = `http://127.0.0.1:${server.address().port}/api/login`;
    const login = async (correo, password) => {
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ correo, password })
        });
        return { status: res.status, body: await res.json(), retryAfter: res.headers.get('retry-after') };
    };

    assert.equal((await login('ana@example.cl', 'mala1')).status, 401);
    assert.equal((await login('ana@example.cl', 'mala2')).status, 401);
    const bloqueada = await login('ana@example.cl', 'mala3');
    assert.equal(bloqueada.status, 429);
    assert.ok(bloqueada.retryAfter);

    assert.equal((await login('ana@example.cl', 'clave123')).status, 429);

    await esperar(150);
    assert.equal((await login('ana@example.cl', 'clave123')).status, 200);

    assert.equal((await login('noexiste@example.cl', 'mala1')).status, 401);
    assert.equal((await login('noexiste@example.cl', 'mala2')).status, 401);
    const desconocida = await login('noexiste@example.cl', 'mala3');
    assert.equal(desconocida.status, 429);
    assert.equal(desconocida.body.error, bloqueada.body.error);

    assert.equal((await login('bea@example.cl', 'mala1')).status, 401);
    assert.equal((await login('bea@example.cl', 'mala2')).status, 401);
    assert.equal((await login('bea@example.cl', 'clave123')).status, 200);
    assert.equal((await login('bea@example.cl', 'mala3')).status, 401);
});
