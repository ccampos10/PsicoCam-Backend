process.env.SQLITE_DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secreto-para-pruebas-seguro-1234';
process.env.APP_PUBLIC_URL = 'https://psicocam.example.cl';

const test = require('node:test');
const assert = require('node:assert/strict');
const usuarioService = require('../src/services/usuarioService');
const authService = require('../src/services/authService');
const correoService = require('../src/services/correoService');
const usuarioRepository = require('../src/repositories/usuarioRepository');
const db = require('../src/config/sqliteConfig');

test('restablece la contraseña con un enlace temporal y de un solo uso', async (t) => {
    t.after(() => db.close());
    const usuario = await usuarioService.registrarUsuario({
        nombre: 'Ana', correo: 'ana@example.cl', password: 'anterior123'
    });
    const versionInicial = (await usuarioRepository.obtenerPorId(usuario.id)).token_version;
    let correoEnviado;
    const enviarOriginal = correoService.enviarRestablecimiento;
    correoService.enviarRestablecimiento = async (datos) => { correoEnviado = datos; };
    t.after(() => { correoService.enviarRestablecimiento = enviarOriginal; });

    const solicitud = await authService.solicitarRestablecimiento({ correo: 'ana@example.cl' });
    assert.match(solicitud.mensaje, /Si el correo corresponde/);
    assert.equal(correoEnviado.correo, 'ana@example.cl');
    assert.equal(correoEnviado.minutosVigencia, 30);

    const token = new URL(correoEnviado.enlace).searchParams.get('token');
    assert.match(token, /^[a-f0-9]{64}$/);
    const resultado = await authService.restablecerPassword({ token, password: 'nuevaClave123' });
    assert.match(resultado.mensaje, /restablecida/);

    await assert.rejects(
        authService.restablecerPassword({ token, password: 'otraClave123' }),
        { status: 400 }
    );
    await assert.rejects(
        authService.iniciarSesion({ correo: 'ana@example.cl', password: 'anterior123' }, '127.0.0.1'),
        { status: 401 }
    );
    const sesion = await authService.iniciarSesion({ correo: 'ana@example.cl', password: 'nuevaClave123' }, '127.0.0.1');
    assert.equal(sesion.usuario.correo, 'ana@example.cl');
    assert.equal((await usuarioRepository.obtenerPorId(usuario.id)).token_version, versionInicial + 1);
    const desconocido = await authService.solicitarRestablecimiento({ correo: 'desconocido@example.cl' });
    assert.equal(desconocido.mensaje, solicitud.mensaje);
});
