process.env.SQLITE_DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secreto-para-pruebas-seguro-1234';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const usuarioService = require('../src/services/usuarioService');
const authRoutes = require('../src/routes/authRoutes');
const cuentaRoutes = require('../src/routes/cuentaRoutes');
const db = require('../src/config/sqliteConfig');

test('Mi cuenta usa SQLite, protege los datos y permite cambiar credenciales', async (t) => {
    const app = express();
    app.use(express.json());
    app.use('/api', authRoutes, cuentaRoutes);
    const server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    t.after(() => { server.close(); db.close(); });
    const url = `http://127.0.0.1:${server.address().port}/api`;
    const pedir = async (ruta, metodo = 'GET', datos, cookie) => {
        const respuesta = await fetch(url + ruta, {
            method: metodo,
            headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}) },
            ...(datos ? { body: JSON.stringify(datos) } : {})
        });
        return { status: respuesta.status, cuerpo: await respuesta.json(), headers: respuesta.headers };
    };

    await usuarioService.registrarUsuario({ nombre: 'Ana', correo: 'ana@example.cl', password: 'clave123' });
    await usuarioService.registrarUsuario({ nombre: 'Otra', correo: 'otra@example.cl', password: 'clave456' });
    assert.equal((await pedir('/cuenta')).status, 401);
    const login = await pedir('/login', 'POST', { correo: 'ana@example.cl', password: 'clave123' });
    assert.equal(login.status, 200);
    assert.equal(login.cuerpo.token, undefined);
    const token = login.headers.get('set-cookie').split(';')[0];
    const cuenta = await pedir('/cuenta', 'GET', null, token);
    assert.equal(cuenta.cuerpo.nombre, 'Ana');
    assert.equal(cuenta.cuerpo.password_hash, undefined);
    assert.equal((await pedir('/cuenta', 'PATCH', { nombre: 'Ana', correo: 'otra@example.cl', passwordActual: 'clave123' }, token)).status, 409);
    assert.equal((await pedir('/cuenta', 'PATCH', { nombre: 'Ana', correo: 'nuevo@example.cl', passwordActual: 'incorrecta' }, token)).status, 403);
    const actualizacion = await pedir('/cuenta', 'PATCH', { nombre: 'Ana Nueva', correo: 'nuevo@example.cl', passwordActual: 'clave123', rol: 'administrador' }, token);
    assert.equal(actualizacion.status, 200);
    assert.equal(actualizacion.cuerpo.usuario.rol, 'supervisor');
    assert.equal(actualizacion.cuerpo.usuario.correo, 'nuevo@example.cl');
    assert.equal((await pedir('/cuenta', 'GET', null, token)).cuerpo.nombre, 'Ana Nueva');
    assert.equal((await pedir('/cuenta/contrasena', 'PUT', { passwordActual: 'incorrecta', passwordNueva: 'nueva123' }, token)).status, 403);
    assert.equal((await pedir('/cuenta/contrasena', 'PUT', { passwordActual: 'clave123', passwordNueva: '123' }, token)).status, 400);
    assert.equal((await pedir('/cuenta/contrasena', 'PUT', { passwordActual: 'clave123', passwordNueva: 'nueva123' }, token)).status, 200);
    assert.equal((await pedir('/login', 'POST', { correo: 'nuevo@example.cl', password: 'clave123' })).status, 401);
    assert.equal((await pedir('/login', 'POST', { correo: 'nuevo@example.cl', password: 'nueva123' })).status, 200);
});
