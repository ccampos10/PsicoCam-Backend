process.env.SQLITE_DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secreto-para-pruebas-seguro-1234';
process.env.LOGIN_RATE_MAX = '3';
process.env.LOGIN_RATE_WINDOW_MS = '60000';
process.env.LOGIN_MAX_INTENTOS = '1000';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const usuarios = require('../src/services/usuarioService');
const authRoutes = require('../src/routes/authRoutes');
const db = require('../src/config/sqliteConfig');

test('limita por IP los intentos de login y devuelve 429 con Retry-After', async (t) => {
    await usuarios.registrarUsuario({ nombre: 'Ana', correo: 'ana@example.cl', password: 'clave123' });

    const app = express();
    app.use(express.json());
    app.use('/api', authRoutes);
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    t.after(() => { server.close(); db.close(); });

    const url = `http://127.0.0.1:${server.address().port}/api/login`;
    const login = async () => {
        const res = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ correo: 'ana@example.cl', password: 'incorrecta' })
        });
        return { status: res.status, retryAfter: res.headers.get('retry-after') };
    };

    const estados = [];
    for (let i = 0; i < 5; i++) estados.push(await login());

    assert.ok(estados.every(({ status }) => status === 401 || status === 429));
    assert.ok(estados.some(({ status }) => status === 429));
    assert.ok(estados.find(({ status }) => status === 429).retryAfter);
});
