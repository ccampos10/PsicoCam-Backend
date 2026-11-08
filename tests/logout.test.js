process.env.SQLITE_DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secreto-para-pruebas';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const usuarios = require('../src/services/usuarioService');
const authRoutes = require('../src/routes/authRoutes');
const usuarioRoutes = require('../src/routes/usuarioRoutes');
const cuentaRoutes = require('../src/routes/cuentaRoutes');
const db = require('../src/config/sqliteConfig');

test('el logout revoca los tokens del usuario y el cambio de contraseña invalida la sesión', async (t) => {
    await usuarios.registrarUsuario({ nombre: 'Admin', correo: 'admin@example.cl', password: 'clave123', rol: 'administrador' });
    await usuarios.registrarUsuario({ nombre: 'Ana', correo: 'ana@example.cl', password: 'clave123' });

    const app = express();
    app.use(express.json());
    app.use('/api', authRoutes, usuarioRoutes, cuentaRoutes);
    const server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    t.after(() => { server.close(); db.close(); });

    const base = `http://127.0.0.1:${server.address().port}/api`;
    const pedir = async (ruta, metodo = 'GET', datos, token) => {
        const respuesta = await fetch(base + ruta, {
            method: metodo,
            headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
            ...(datos ? { body: JSON.stringify(datos) } : {})
        });
        return { status: respuesta.status, cuerpo: await respuesta.json() };
    };
    const entrar = async (correo, password = 'clave123') =>
        (await pedir('/login', 'POST', { correo, password })).cuerpo.token;

    const tokenAdmin = await entrar('admin@example.cl');
    const tokenAna = await entrar('ana@example.cl');
    assert.equal((await pedir('/usuarios', 'GET', null, tokenAdmin)).status, 200);

    assert.equal((await pedir('/logout', 'POST', null, tokenAdmin)).status, 200);
    assert.equal((await pedir('/usuarios', 'GET', null, tokenAdmin)).status, 401);
    assert.equal((await pedir('/cuenta', 'GET', null, tokenAna)).status, 200);

    assert.equal((await pedir('/cuenta/contrasena', 'PUT', { passwordActual: 'clave123', passwordNueva: 'nueva123' }, tokenAna)).status, 200);
    assert.equal((await pedir('/cuenta', 'GET', null, tokenAna)).status, 401);
    assert.ok(await entrar('ana@example.cl', 'nueva123'));
});
