process.env.SQLITE_DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secreto-para-pruebas-seguro-1234';
const test = require('node:test');
const assert = require('node:assert/strict');
const usuarios = require('../src/services/usuarioService');
const auth = require('../src/services/authService');
const db = require('../src/config/sqliteConfig');

test('registra únicamente accesos correctos y los incluye en el listado y perfil', async t => {
    t.after(() => db.close());
    const usuario = await usuarios.registrarUsuario({ nombre: 'Ana', correo: 'ana@example.cl', password: 'clave123' });
    const listado = async () => (await usuarios.listarUsuarios()).find(u => u.id === usuario.id);
    assert.equal((await listado()).ultimo_acceso, null);
    await assert.rejects(auth.iniciarSesion({ correo: 'ana@example.cl', password: 'incorrecta' }));
    assert.equal((await listado()).ultimo_acceso, null);
    const antes = Date.now();
    const sesion = await auth.iniciarSesion({ correo: 'ana@example.cl', password: 'clave123' });
    const acceso = (await listado()).ultimo_acceso;
    assert.ok(Date.parse(acceso) >= antes && Date.parse(acceso) <= Date.now());
    assert.equal(sesion.usuario.ultimo_acceso, acceso);
    const editado = await usuarios.actualizarUsuario(usuario.id, { nombre: 'Ana Nueva' }, 999);
    assert.equal(editado.ultimo_acceso, acceso);
    await assert.rejects(auth.iniciarSesion({ correo: 'ana@example.cl', password: 'incorrecta' }));
    assert.equal((await listado()).ultimo_acceso, acceso);
});
