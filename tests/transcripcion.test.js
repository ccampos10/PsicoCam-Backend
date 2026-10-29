process.env.SQLITE_DB_PATH = ':memory:';
process.env.USE_IN_MEMORY_DATA = 'true';
process.env.JWT_SECRET = 'secreto-para-pruebas';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const usuarios = require('../src/services/usuarioService');
const datos = require('../src/repositories/repositorioDatos');
const db = require('../src/config/sqliteConfig');
const rutas = require('../src/routes/alertaRoutes');

test('solo el supervisor asignado y administradores activos acceden a la transcripción', async t => {
    const asignado = await usuarios.registrarUsuario({ nombre: 'Ana', correo: 'ana@example.cl', password: 'clave123' });
    const otro = await usuarios.registrarUsuario({ nombre: 'Otro', correo: 'otro@example.cl', password: 'clave123' });
    const admin = await usuarios.registrarUsuario({ nombre: 'Admin', correo: 'admin@example.cl', password: 'clave123', rol: 'administrador' });
    const desactivado = await usuarios.registrarUsuario({ nombre: 'Inactivo', correo: 'inactivo@example.cl', password: 'clave123', rol: 'administrador', esta_activo: false });
    const alerta = await datos.crearAlerta({
        numero_BOX: 3, tipo_alerta: 'RS', nivel_urgencia: 'Rojo', fecha_hora_gen: '2026-10-21T10:00:00Z',
        correo_destino: 'Ana@Example.cl', clasificacion: '',
        conversacion: [{ persona: 'Profesional', frase: 'Contenido de prueba', detectado: false }]
    });
    const app = express();
    app.use('/api', rutas);
    const server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    t.after(() => { server.close(); db.close(); });
    const url = `http://127.0.0.1:${server.address().port}/api/alertas/transcripcion?id=${alerta._id}`;
    const token = usuario => jwt.sign({ id: usuario.id, correo: usuario.correo, rol: usuario.rol }, process.env.JWT_SECRET);
    const pedir = async usuario => {
        const res = await fetch(url, { headers: usuario ? { Authorization: `Bearer ${token(usuario)}` } : {} });
        return { status: res.status, data: await res.json(), cache: res.headers.get('cache-control') };
    };
    assert.equal((await pedir()).status, 401);
    assert.equal((await pedir(otro)).status, 403);
    assert.equal((await pedir(desactivado)).status, 403);
    assert.equal((await pedir({ ...otro, rol: 'administrador' })).status, 403);
    for (const usuario of [asignado, admin]) {
        const respuesta = await pedir(usuario);
        assert.equal(respuesta.status, 200);
        assert.equal(respuesta.cache, 'no-store');
        assert.equal(respuesta.data.conversacion[0].frase, 'Contenido de prueba');
    }
    const resLista = await fetch(`http://127.0.0.1:${server.address().port}/api/alertas`, { headers: { Authorization: `Bearer ${token(otro)}` } });
    assert.equal((await resLista.json()).find(a => a.id === alerta._id).conversacion, undefined);
});
