process.env.SQLITE_DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secreto-para-pruebas-seguro-1234';

const test = require('node:test');
const assert = require('node:assert/strict');
const usuarioService = require('../src/services/usuarioService');
const { esPasswordValida } = require('../src/utils/passwordPolicy');
const db = require('../src/config/sqliteConfig');

test('la política de contraseñas exige longitud y complejidad mínimas', async (t) => {
    t.after(() => db.close());

    assert.equal(esPasswordValida('123456'), false);
    assert.equal(esPasswordValida('abcdefgh'), false);
    assert.equal(esPasswordValida('12345678'), false);
    assert.equal(esPasswordValida('clave123'), true);

    await assert.rejects(
        usuarioService.registrarUsuario({ nombre: 'Débil', correo: 'debil@example.cl', password: '123456' }),
        { status: 400 }
    );

    const creado = await usuarioService.registrarUsuario({ nombre: 'Fuerte', correo: 'fuerte@example.cl', password: 'clave123' });
    assert.equal(creado.correo, 'fuerte@example.cl');
});
