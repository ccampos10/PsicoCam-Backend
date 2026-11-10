process.env.SQLITE_DB_PATH = ':memory:';
process.env.USE_IN_MEMORY_DATA = 'true';
process.env.JWT_SECRET = 'secreto-validacion-general-api-psicocam-2026';
process.env.LOGIN_RATE_MAX = '1000';
process.env.LOGIN_MAX_INTENTOS = '50';

const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');

const apiRoutes = require('../src/routes/apiRoutes');
const usuarioService = require('../src/services/usuarioService');
const repositorioDatos = require('../src/repositories/repositorioDatos');
const db = require('../src/config/sqliteConfig');

function crearAppPrueba() {
    const app = express();
    app.disable('x-powered-by');
    app.use(express.json());
    app.use('/api', apiRoutes);
    app.use('/api', (req, res) => res.status(404).json({ error: 'Ruta de API no encontrada.' }));

    app.use((err, req, res, next) => {
        if (res.headersSent) return next(err);
        if (err?.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400)) {
            return res.status(400).json({ error: 'JSON inválido.' });
        }
        const status = err.status || err.statusCode || 500;
        return res.status(status).json({
            error: status >= 500 ? 'Error interno del servidor.' : 'Solicitud inválida.',
        });
    });

    return app;
}

test('Validación integral de la API de PsicoCam-Backend', async (t) => {
    const app = crearAppPrueba();
    const server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));

    t.after(() => {
        server.close();
        db.close();
    });

    const baseUrl = `http://127.0.0.1:${server.address().port}/api`;

    async function peticion(ruta, { metodo = 'GET', body, token, cookie, rawBody } = {}) {
        const headers = {};
        if (body !== undefined || rawBody !== undefined) {
            headers['Content-Type'] = 'application/json';
        }
        if (token) {
            headers['Authorization'] = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
        }
        if (cookie) {
            headers['Cookie'] = cookie;
        }

        const respuesta = await fetch(`${baseUrl}${ruta}`, {
            method: metodo,
            headers,
            body: rawBody !== undefined ? rawBody : body !== undefined ? JSON.stringify(body) : undefined,
        });

        let datos = null;
        const contentType = respuesta.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
            datos = await respuesta.json();
        } else {
            datos = await respuesta.text();
        }

        return {
            status: respuesta.status,
            body: datos,
            headers: respuesta.headers,
        };
    }

    // Semilla inicial de usuarios y datos de prueba
    const admin = await usuarioService.registrarUsuario({
        nombre: 'Administrador General',
        correo: 'admin.test@psicocam.cl',
        password: 'AdminPassword123',
        rol: 'administrador',
        esta_activo: true,
    });

    const supervisor1 = await usuarioService.registrarUsuario({
        nombre: 'Supervisor Uno',
        correo: 'sup1.test@psicocam.cl',
        password: 'Supervisor123',
        rol: 'supervisor',
        esta_activo: true,
    });

    const supervisor2 = await usuarioService.registrarUsuario({
        nombre: 'Supervisor Dos',
        correo: 'sup2.test@psicocam.cl',
        password: 'Supervisor123',
        rol: 'supervisor',
        esta_activo: true,
    });

    const inactivo = await usuarioService.registrarUsuario({
        nombre: 'Usuario Inactivo',
        correo: 'inactivo.test@psicocam.cl',
        password: 'Inactivo123',
        rol: 'supervisor',
        esta_activo: false,
    });

    const alertaSup1 = await repositorioDatos.crearAlerta({
        numero_BOX: 5,
        tipo_alerta: 'RS',
        nivel_urgencia: 'Rojo',
        fecha_hora_gen: '2026-11-09T14:30:00.000Z',
        clasificacion: '',
        correo_destino: supervisor1.correo,
        conversacion: [
            { persona: 'Paciente', frase: 'Frase de riesgo detectada', detectado: true },
        ],
    });

    const alertaSup2 = await repositorioDatos.crearAlerta({
        numero_BOX: 2,
        tipo_alerta: 'VD',
        nivel_urgencia: 'Amarillo',
        fecha_hora_gen: '2026-11-09T15:00:00.000Z',
        clasificacion: '',
        correo_destino: supervisor2.correo,
        conversacion: [],
    });

    const registroSistema = await repositorioDatos.crearRegistroBitacora({
        fecha_hora: '2026-11-09T14:00:00.000Z',
        usuario: 'Sistema',
        clasificacion: 'Información',
        accion: 'inicio_sistema',
        detalle: 'Arranque de prueba del sistema',
        alerta: null,
    });

    const registroAlertaSup2 = await repositorioDatos.crearRegistroBitacora({
        fecha_hora: '2026-11-09T15:01:00.000Z',
        usuario: 'Sistema',
        clasificacion: 'Grave',
        accion: 'alerta_generada',
        detalle: 'Alerta generada para supervisor 2',
        alerta: alertaSup2._id,
    });

    const firmarToken = (usuario, extras = {}, opciones = {}) =>
        jwt.sign(
            {
                id: usuario.id,
                correo: usuario.correo,
                rol: usuario.rol,
                tv: 0,
                ...extras,
            },
            process.env.JWT_SECRET,
            opciones
        );

    const tokenAdmin = firmarToken(admin);
    let tokenSup1Vigente = firmarToken(supervisor1);
    const tokenSup2 = firmarToken(supervisor2);

    // =========================================================================
    // 1. ESTADO GENERAL DE LA API Y MANEJO DE ERRORES GLOBALES
    // =========================================================================
    await t.test('1. Estado general de la API, 404 y JSON malformado', async () => {
        const estado = await peticion('/');
        assert.equal(estado.status, 200);
        assert.equal(estado.body.mensaje, 'API de PsicoCam operativa');

        const noEncontrada = await peticion('/ruta-inexistente');
        assert.equal(noEncontrada.status, 404);
        assert.equal(noEncontrada.body.error, 'Ruta de API no encontrada.');

        const jsonInvalido = await peticion('/login', {
            metodo: 'POST',
            rawBody: '{"correo": "admin@psicocam.cl", "password": ',
        });
        assert.equal(jsonInvalido.status, 400);
        assert.equal(jsonInvalido.body.error, 'JSON inválido.');
    });

    // =========================================================================
    // 2. AUTENTICACIÓN (/api/login y /api/logout)
    // =========================================================================
    await t.test('2. Autenticación: validaciones de entrada, credenciales y sesión', async () => {
        const cuerpoArray = await peticion('/login', { metodo: 'POST', body: ['invalido'] });
        assert.equal(cuerpoArray.status, 400);

        const sinCorreo = await peticion('/login', { metodo: 'POST', body: { password: 'AdminPassword123' } });
        assert.equal(sinCorreo.status, 400);
        assert.match(sinCorreo.body.error, /correo.*obligatorio/i);

        const correoInvalido = await peticion('/login', {
            metodo: 'POST',
            body: { correo: 'correo-sin-arroba', password: 'AdminPassword123' },
        });
        assert.equal(correoInvalido.status, 400);
        assert.match(correoInvalido.body.error, /formato válido/i);

        const sinPassword = await peticion('/login', {
            metodo: 'POST',
            body: { correo: admin.correo, password: '   ' },
        });
        assert.equal(sinPassword.status, 400);
        assert.match(sinPassword.body.error, /password.*obligatorio/i);

        const claveErronea = await peticion('/login', {
            metodo: 'POST',
            body: { correo: admin.correo, password: 'PasswordIncorrecta99' },
        });
        assert.equal(claveErronea.status, 401);

        const loginInactivo = await peticion('/login', {
            metodo: 'POST',
            body: { correo: inactivo.correo, password: 'Inactivo123' },
        });
        assert.equal(loginInactivo.status, 401);

        const loginExitoso = await peticion('/login', {
            metodo: 'POST',
            body: { correo: supervisor1.correo, password: 'Supervisor123', recordarme: true },
        });
        assert.equal(loginExitoso.status, 200);
        assert.equal(loginExitoso.body.usuario.correo, supervisor1.correo);
        assert.equal(loginExitoso.body.usuario.password_hash, undefined);

        const setCookie = loginExitoso.headers.get('set-cookie');
        const tokenDevuelto = loginExitoso.body.token;
        assert.ok(setCookie || typeof tokenDevuelto === 'string');

        if (setCookie) {
            const cookieSesion = setCookie.split(';')[0];
            const cuentaAntes = await peticion('/cuenta', { cookie: cookieSesion });
            assert.equal(cuentaAntes.status, 200);

            const logout = await peticion('/logout', { metodo: 'POST', cookie: cookieSesion });
            if (logout.status === 200) {
                const cuentaDespues = await peticion('/cuenta', { cookie: cookieSesion });
                assert.equal(cuentaDespues.status, 401);
                tokenSup1Vigente = firmarToken(supervisor1, { tv: 1 });
            }
        } else {
            const cuentaConToken = await peticion('/cuenta', { token: tokenDevuelto });
            assert.equal(cuentaConToken.status, 200);
            tokenSup1Vigente = tokenDevuelto;
        }
    });

    // =========================================================================
    // 3. MIDDLEWARES DE AUTENTICACIÓN Y AUTORIZACIÓN
    // =========================================================================
    await t.test('3. Control de acceso: tokens inválidos, expirados, cuentas inactivas y roles', async () => {
        for (const ruta of ['/usuarios', '/cuenta', '/configuracion', '/alertas', '/bitacora']) {
            const res = await peticion(ruta);
            assert.equal(res.status, 401, `La ruta ${ruta} debió responder 401 sin token`);
        }

        const malFormato = await peticion('/alertas', { token: 'Basic dXN1YXJpbzoxMjM=' });
        assert.equal(malFormato.status, 401);

        const tokenFalso = jwt.sign({ id: admin.id, rol: 'administrador' }, 'otro-secreto-distinto-de-32-bytes!!');
        const firmaInvalida = await peticion('/alertas', { token: tokenFalso });
        assert.equal(firmaInvalida.status, 401);
        assert.match(firmaInvalida.body.error, /Token inválido/i);

        const tokenExpirado = firmarToken(admin, {}, { expiresIn: '-10s' });
        const expirado = await peticion('/alertas', { token: tokenExpirado });
        assert.equal(expirado.status, 401);
        assert.match(expirado.body.error, /expirado/i);

        const tokenInactivo = firmarToken(inactivo);
        const accesoInactivo = await peticion('/alertas', { token: tokenInactivo });
        assert.equal(accesoInactivo.status, 403);
        assert.match(accesoInactivo.body.error, /desactivada/i);

        assert.equal((await peticion('/usuarios', { token: tokenSup1Vigente })).status, 403);
        assert.equal(
            (await peticion('/usuarios', {
                metodo: 'POST',
                token: tokenSup1Vigente,
                body: { nombre: 'X', correo: 'x@psicocam.cl', password: 'Password123' },
            })).status,
            403
        );
        assert.equal(
            (await peticion('/configuracion', {
                metodo: 'PUT',
                token: tokenSup1Vigente,
                body: { contactoRespaldo: { correo: 'nuevo@psicocam.cl' } },
            })).status,
            403
        );
    });

    // =========================================================================
    // 4. GESTIÓN DE USUARIOS (/api/usuarios)
    // =========================================================================
    await t.test('4. Gestión de usuarios: CRUD, validaciones y reglas de negocio', async () => {
        const listado = await peticion('/usuarios', { token: tokenAdmin });
        assert.equal(listado.status, 200);
        assert.ok(Array.isArray(listado.body));
        assert.ok(listado.body.every((u) => u.password_hash === undefined));

        const casosInvalidosCreacion = [
            { nombre: '', correo: 'nuevo@psicocam.cl', password: 'Password123' },
            { nombre: 'Nuevo', correo: 'correo-invalido', password: 'Password123' },
            { nombre: 'Nuevo', correo: 'nuevo@psicocam.cl', password: '123' },
            { nombre: 'Nuevo', correo: 'nuevo@psicocam.cl', password: 'Password123', rol: 'superadmin' },
        ];
        for (const payload of casosInvalidosCreacion) {
            const res = await peticion('/usuarios', { metodo: 'POST', token: tokenAdmin, body: payload });
            assert.equal(res.status, 400);
        }

        const creado = await peticion('/usuarios', {
            metodo: 'POST',
            token: tokenAdmin,
            body: {
                nombre: 'Supervisor Temporal',
                correo: '  TEMP@psicocam.cl ',
                password: 'Password123',
                rol: 'supervisor',
            },
        });
        assert.equal(creado.status, 201);
        assert.equal(creado.body.correo, 'temp@psicocam.cl');
        assert.equal(creado.body.password_hash, undefined);
        const idCreado = creado.body.id;

        const duplicado = await peticion('/usuarios', {
            metodo: 'POST',
            token: tokenAdmin,
            body: {
                nombre: 'Repetido',
                correo: 'temp@psicocam.cl',
                password: 'Password123',
            },
        });
        assert.equal(duplicado.status, 409);

        assert.equal(
            (await peticion('/usuarios/abc', { metodo: 'PATCH', token: tokenAdmin, body: { nombre: 'Valido' } })).status,
            400
        );
        assert.equal(
            (await peticion('/usuarios/999999', { metodo: 'PATCH', token: tokenAdmin, body: { nombre: 'Valido' } })).status,
            404
        );
        assert.equal(
            (await peticion(`/usuarios/${idCreado}`, { metodo: 'PATCH', token: tokenAdmin, body: {} })).status,
            400
        );
        assert.equal(
            (await peticion(`/usuarios/${idCreado}`, {
                metodo: 'PATCH',
                token: tokenAdmin,
                body: { campoNoPermitido: true },
            })).status,
            400
        );
        assert.equal(
            (await peticion(`/usuarios/${idCreado}`, {
                metodo: 'PATCH',
                token: tokenAdmin,
                body: { esta_activo: 'no-booleano' },
            })).status,
            400
        );
        assert.equal(
            (await peticion(`/usuarios/${idCreado}`, {
                metodo: 'PATCH',
                token: tokenAdmin,
                body: { correo: admin.correo },
            })).status,
            409
        );

        assert.equal(
            (await peticion(`/usuarios/${admin.id}`, {
                metodo: 'PATCH',
                token: tokenAdmin,
                body: { esta_activo: false },
            })).status,
            409
        );
        assert.equal(
            (await peticion(`/usuarios/${admin.id}`, { metodo: 'DELETE', token: tokenAdmin })).status,
            409
        );

        const actualizado = await peticion(`/usuarios/${idCreado}`, {
            metodo: 'PATCH',
            token: tokenAdmin,
            body: { nombre: 'Supervisor Editado', esta_activo: false },
        });
        assert.equal(actualizado.status, 200);
        assert.equal(actualizado.body.nombre, 'Supervisor Editado');
        assert.equal(actualizado.body.esta_activo, false);

        const eliminado = await peticion(`/usuarios/${idCreado}`, { metodo: 'DELETE', token: tokenAdmin });
        assert.equal(eliminado.status, 200);

        const eliminarDeNuevo = await peticion(`/usuarios/${idCreado}`, { metodo: 'DELETE', token: tokenAdmin });
        assert.equal(eliminarDeNuevo.status, 404);
    });

    // =========================================================================
    // 5. MI CUENTA (/api/cuenta)
    // =========================================================================
    await t.test('5. Perfil de cuenta: consulta, edición segura y cambio de contraseña', async () => {
        const perfil = await peticion('/cuenta', { token: tokenSup2 });
        assert.equal(perfil.status, 200);
        assert.equal(perfil.body.correo, supervisor2.correo);
        assert.equal(perfil.body.password_hash, undefined);

        const perfilInvalido = await peticion('/cuenta', {
            metodo: 'PATCH',
            token: tokenSup2,
            body: { nombre: '', correo: 'no-es-correo', passwordActual: 'Supervisor123' },
        });
        assert.equal(perfilInvalido.status, 400);

        const claveActualMala = await peticion('/cuenta', {
            metodo: 'PATCH',
            token: tokenSup2,
            body: { nombre: 'Supervisor Dos', correo: supervisor2.correo, passwordActual: 'Incorrecta123' },
        });
        assert.equal(claveActualMala.status, 403);

        const correoAjeno = await peticion('/cuenta', {
            metodo: 'PATCH',
            token: tokenSup2,
            body: { nombre: 'Supervisor Dos', correo: admin.correo, passwordActual: 'Supervisor123' },
        });
        assert.equal(correoAjeno.status, 409);

        const perfilActualizado = await peticion('/cuenta', {
            metodo: 'PATCH',
            token: tokenSup2,
            body: {
                nombre: 'Supervisor Dos Editado',
                correo: supervisor2.correo,
                passwordActual: 'Supervisor123',
                rol: 'administrador',
            },
        });
        assert.equal(perfilActualizado.status, 200);
        assert.equal(perfilActualizado.body.usuario.nombre, 'Supervisor Dos Editado');
        assert.equal(perfilActualizado.body.usuario.rol, 'supervisor');

        assert.equal(
            (await peticion('/cuenta/contrasena', {
                metodo: 'PUT',
                token: tokenSup2,
                body: { passwordActual: 'Supervisor123', passwordNueva: 'corta' },
            })).status,
            400
        );
        assert.equal(
            (await peticion('/cuenta/contrasena', {
                metodo: 'PUT',
                token: tokenSup2,
                body: { passwordActual: 'Erronea123', passwordNueva: 'NuevaClave123' },
            })).status,
            403
        );
    });

    // =========================================================================
    // 6. CONFIGURACIÓN DEL SISTEMA (/api/configuracion)
    // =========================================================================
    await t.test('6. Configuración: lectura autenticada y escritura exclusiva de administrador', async () => {
        const configSupervisor = await peticion('/configuracion', { token: tokenSup1Vigente });
        assert.equal(configSupervisor.status, 200);
        assert.ok(configSupervisor.body.horaOperacion);
        assert.ok(configSupervisor.body.contactoRespaldo);
        assert.ok(configSupervisor.body.notificacionesCorreo);

        const configVacia = await peticion('/configuracion', {
            metodo: 'PUT',
            token: tokenAdmin,
            body: {},
        });
        assert.equal(configVacia.status, 400);

        const modoInvalido = await peticion('/configuracion', {
            metodo: 'PUT',
            token: tokenAdmin,
            body: { notificacionesCorreo: { modo: 'inexistente', incluirAdministradores: true } },
        });
        assert.equal(modoInvalido.status, 400);

        const nuevaConfig = await peticion('/configuracion', {
            metodo: 'PUT',
            token: tokenAdmin,
            body: {
                horaOperacion: { hora_inicio: '09:00', hora_termino: '20:00' },
                contactoRespaldo: { correo: 'respaldo@psicocam.cl' },
                notificacionesCorreo: { modo: 'todos', incluirAdministradores: true },
            },
        });
        assert.equal(nuevaConfig.status, 200);
        assert.equal(nuevaConfig.body.horaOperacion.hora_inicio, '09:00');
        assert.equal(nuevaConfig.body.contactoRespaldo.correo, 'respaldo@psicocam.cl');
        assert.equal(nuevaConfig.body.notificacionesCorreo.modo, 'todos');

        const patchConfig = await peticion('/configuracion', {
            metodo: 'PATCH',
            token: tokenAdmin,
            body: { contactoRespaldo: { correo: 'contingencia@psicocam.cl' } },
        });
        assert.equal(patchConfig.status, 200);
        assert.equal(patchConfig.body.contactoRespaldo.correo, 'contingencia@psicocam.cl');
    });

    // =========================================================================
    // 7. ALERTAS, EVALUACIÓN Y TRANSCRIPCIÓN (/api/alertas/*)
    // =========================================================================
    await t.test('7. Alertas: listado, detalle, transcripción y clasificación', async () => {
        const listaSup1 = await peticion('/alertas', { token: tokenSup1Vigente });
        assert.equal(listaSup1.status, 200);
        assert.ok(Array.isArray(listaSup1.body));
        assert.ok(listaSup1.body.some((a) => a.id === alertaSup1._id));

        const listaAdmin = await peticion('/alertas', { token: tokenAdmin });
        assert.equal(listaAdmin.status, 200);
        assert.ok(listaAdmin.body.some((a) => a.id === alertaSup1._id));
        assert.ok(listaAdmin.body.some((a) => a.id === alertaSup2._id));

        // Detalle de alerta: parámetro faltante (400), inexistente (404) y existente (200)
        assert.equal((await peticion('/alertas/id', { token: tokenSup1Vigente })).status, 400);
        assert.equal(
            (await peticion('/alertas/id?id=alerta-inexistente-999', { token: tokenSup1Vigente })).status,
            404
        );
        const detallePropio = await peticion(`/alertas/id?id=${alertaSup1._id}`, { token: tokenSup1Vigente });
        assert.equal(detallePropio.status, 200);
        assert.equal(detallePropio.body.id, alertaSup1._id);

        // Transcripción: sin id (400), inexistente (404), alerta ajena (403) y alerta propia (200)
        assert.equal((await peticion('/alertas/transcripcion', { token: tokenSup1Vigente })).status, 400);
        assert.equal(
            (await peticion('/alertas/transcripcion?id=id-inexistente', { token: tokenSup1Vigente })).status,
            404
        );
        assert.equal(
            (await peticion(`/alertas/transcripcion?id=${alertaSup2._id}`, { token: tokenSup1Vigente })).status,
            403
        );
        const transcripcion = await peticion(`/alertas/transcripcion?id=${alertaSup1._id}`, {
            token: tokenSup1Vigente,
        });
        assert.equal(transcripcion.status, 200);
        assert.equal(transcripcion.body.conversacion.length, 1);

        // Clasificación de alerta: parámetros faltantes (400), valor inválido (400), no encontrada (404) y éxito (200)
        assert.equal((await peticion('/alertas/clasificar', { token: tokenSup1Vigente })).status, 400);
        assert.equal(
            (await peticion(`/alertas/clasificar?id=${alertaSup1._id}&clasificacion=valor_invalido`, {
                token: tokenSup1Vigente,
            })).status,
            400
        );
        assert.equal(
            (await peticion('/alertas/clasificar?id=no-existe&clasificacion=correcta', {
                token: tokenAdmin,
            })).status,
            404
        );

        const evaluada = await peticion(
            `/alertas/clasificar?id=${alertaSup1._id}&clasificacion=correcta`,
            { token: tokenSup1Vigente }
        );
        assert.equal(evaluada.status, 200);
        assert.equal(evaluada.body.estado_evaluacion, 'correcta');
        assert.ok(evaluada.body.fecha_evaluacion);
    });

    // =========================================================================
    // 8. BITÁCORA GENERAL (/api/bitacora y /api/bitacora/id)
    // =========================================================================
    await t.test('8. Bitácora general: listado y consulta por ID', async () => {
        const bitacoraSup1 = await peticion('/bitacora', { token: tokenSup1Vigente });
        assert.equal(bitacoraSup1.status, 200);
        assert.ok(Array.isArray(bitacoraSup1.body));
        assert.ok(bitacoraSup1.body.some((r) => r.id === registroSistema._id));

        const bitacoraAdmin = await peticion('/bitacora', { token: tokenAdmin });
        assert.equal(bitacoraAdmin.status, 200);
        assert.ok(bitacoraAdmin.body.some((r) => r.id === registroSistema._id));
        assert.ok(bitacoraAdmin.body.some((r) => r.id === registroAlertaSup2._id));

        // Consulta individual: sin parámetro id (400), inexistente (404) y válido (200)
        const sinId = await peticion('/bitacora/id', { token: tokenSup1Vigente });
        assert.equal(sinId.status, 400);
        assert.equal(sinId.body.mensaje, 'Falta el parámetro id');

        const inexistente = await peticion('/bitacora/id?id=bitacora-inexistente', {
            token: tokenSup1Vigente,
        });
        assert.equal(inexistente.status, 404);

        const propio = await peticion(`/bitacora/id?id=${registroSistema._id}`, {
            token: tokenSup1Vigente,
        });
        assert.equal(propio.status, 200);
        assert.equal(propio.body.id, registroSistema._id);
    });
});