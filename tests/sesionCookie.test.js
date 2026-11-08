process.env.SQLITE_DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secreto-para-pruebas-seguro-1234';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const usuarios = require('../src/services/usuarioService');
const authRoutes = require('../src/routes/authRoutes');
const cuentaRoutes = require('../src/routes/cuentaRoutes');
const db = require('../src/config/sqliteConfig');

test('la sesión viaja en una cookie HttpOnly y se invalida al cerrar sesión', async (t) => {
    await usuarios.registrarUsuario({ nombre: 'Ana', correo: 'ana-cookie@example.cl', password: 'clave123' });

    const app = express();
    app.use(express.json());
    app.use('/api', authRoutes, cuentaRoutes);
    const server = app.listen(0, '127.0.0.1');
    await new Promise(resolve => server.once('listening', resolve));
    t.after(() => { server.close(); db.close(); });

    const base = `http://127.0.0.1:${server.address().port}/api`;
    const login = await fetch(`${base}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: 'ana-cookie@example.cl', password: 'clave123', recordarme: true })
    });

    assert.equal(login.status, 200);
    assert.equal((await login.json()).token, undefined);
    const setCookie = login.headers.get('set-cookie');
    assert.match(setCookie, /psicocam_session=/);
    assert.match(setCookie, /HttpOnly/i);
    assert.match(setCookie, /SameSite=Strict/i);
    assert.match(setCookie, /Path=\/api/i);
    assert.match(setCookie, /Max-Age=/i);

    const cookie = setCookie.split(';')[0];
    const conCookie = await fetch(`${base}/cuenta`, { headers: { Cookie: cookie } });
    assert.equal(conCookie.status, 200);
    assert.equal((await conCookie.json()).correo, 'ana-cookie@example.cl');

    const logout = await fetch(`${base}/logout`, { method: 'POST', headers: { Cookie: cookie } });
    assert.equal(logout.status, 200);
    assert.match(logout.headers.get('set-cookie') || '', /psicocam_session=;/);

    const revocada = await fetch(`${base}/cuenta`, { headers: { Cookie: cookie } });
    assert.equal(revocada.status, 401);
});
