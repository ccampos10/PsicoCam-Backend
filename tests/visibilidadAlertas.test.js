process.env.SQLITE_DB_PATH = ':memory:';
process.env.USE_IN_MEMORY_DATA = 'true';
process.env.JWT_SECRET = 'qa-visibilidad-aislada-seguro-1234';
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const usuarios = require('../src/services/usuarioService');
const datos = require('../src/repositories/repositorioDatos');
const db = require('../src/config/sqliteConfig');
const {alertaService} = require('../src/services/alertaService');
const {puedeGestionarAlerta} = require('../src/utils/permisosAlerta');

test('la API limita la visibilidad de alertas y su bitácora al asignado y administradores', async t => {
  const ana = await usuarios.registrarUsuario({nombre:'Ana',correo:'ana@example.cl',password:'clave123'});
  const bea = await usuarios.registrarUsuario({nombre:'Bea',correo:'bea@example.cl',password:'clave123'});
  const sinAsignacion = await usuarios.registrarUsuario({nombre:'Sin asignación',correo:'sin@example.cl',password:'clave123'});
  const admin = await usuarios.registrarUsuario({nombre:'Admin',correo:'admin@example.cl',password:'clave123',rol:'administrador'});
  const crear = (correo_destino, clasificacion = '') => datos.crearAlerta({numero_BOX:3,tipo_alerta:'RS',nivel_urgencia:'Rojo',fecha_hora_gen:'2026-11-06T10:00:00Z',correo_destino,clasificacion,notas_clinicas:'Nota privada sintética'});
  const pendienteAna = await crear('  Ana@Example.CL ');
  const evaluadaAna = await crear(ana.correo, 'Positiva');
  const pendienteBea = await crear(bea.correo);
  const evaluadaBea = await crear(bea.correo, 'Negativa');
  const sinSupervisor = await crear('');
  const registro = alerta => datos.crearRegistroBitacora({fecha_hora:'2026-11-06T10:00:00Z',usuario:'Sistema',accion:'alerta_generada',detalle:'Detalle privado sintético '+alerta._id,alerta:alerta._id});
  const registroAna = await registro(pendienteAna);
  const registroBea = await registro(pendienteBea);
  const sistema = await datos.crearRegistroBitacora({fecha_hora:'2026-11-06T10:00:00Z',usuario:'Sistema',accion:'inicio',detalle:'Inicio de operación'});
  const app = express(); app.use(express.json());
  app.use('/api', require('../src/routes/alertaRoutes'));
  app.use('/api', require('../src/routes/bitacoraRoutes'));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(() => {server.close(); db.close()});
  const base = `http://127.0.0.1:${server.address().port}/api`;
  async function pedir(ruta, usuario, claims = {}) {
    const token = usuario && jwt.sign({id:usuario.id,correo:usuario.correo,rol:usuario.rol,...claims},process.env.JWT_SECRET);
    const res = await fetch(base+ ruta, {headers:token ? {Authorization:'Bearer '+token} : {}});
    return {status:res.status,body:await res.json(),cache:res.headers.get('cache-control')};
  }
  const ids = respuesta => respuesta.body.map(a => a.id).sort();

  await t.test('lista pendientes y evaluadas propias; oculta alertas ajenas y sin asignar', async () => {
    const respuesta = await pedir('/alertas', ana);
    assert.equal(respuesta.status,200);
    assert.equal(respuesta.cache,'no-store');
    assert.deepEqual(ids(respuesta), [pendienteAna._id,evaluadaAna._id].sort());
    assert.deepEqual(ids(await pedir('/alertas',bea)), [pendienteBea._id,evaluadaBea._id].sort());
    assert.deepEqual((await pedir('/alertas',sinAsignacion)).body, []);
    assert.equal((await pedir('/alertas')).status,401);
  });
  await t.test('administradores conservan todas las alertas', async () => {
    const respuesta = await pedir('/alertas',admin);
    assert.deepEqual(ids(respuesta), (await datos.obtenerAlertas()).map(a=>a._id).sort());
    assert.ok(ids(respuesta).includes(sinSupervisor._id));
  });
  await t.test('el detalle ajeno devuelve 404 sin datos; propietario y admin pueden abrirlo', async () => {
    for (const alerta of [pendienteBea,evaluadaBea,sinSupervisor]) {
      const ajena = await pedir('/alertas/id?id='+alerta._id,ana);
      assert.equal(ajena.status,404);
      assert.equal(ajena.body.id,undefined);
      assert.equal(ajena.body.supervisor,undefined);
      assert.equal(ajena.body.notas_clinicas,undefined);
      assert.deepEqual(ajena.body,(await pedir('/alertas/id?id=no-existe',ana)).body);
    }
    for (const usuario of [ana,admin]) assert.equal((await pedir('/alertas/id?id='+pendienteAna._id,usuario)).status,200);
  });
  await t.test('usa el rol y correo vigentes en SQLite, sin confiar en claims antiguos', async () => {
    assert.deepEqual(ids(await pedir('/alertas',ana,{rol:'administrador',correo:bea.correo})),[pendienteAna._id,evaluadaAna._id].sort());
  });
  await t.test('la bitácora general y su URL tampoco exponen eventos de alertas ajenas', async () => {
    assert.deepEqual(ids(await pedir('/bitacora',ana)),[registroAna._id,sistema._id].sort());
    assert.deepEqual(ids(await pedir('/bitacora',sinAsignacion)),[sistema._id]);
    assert.equal((await pedir('/bitacora/id?id='+registroBea._id,ana)).status,404);
    assert.equal((await pedir('/bitacora/id?id='+registroAna._id,ana)).status,200);
    assert.equal((await pedir('/bitacora/id?id='+registroBea._id,admin)).status,200);
    assert.equal((await pedir('/bitacora',admin)).body.length,3);
    assert.equal((await pedir('/alertas/bitacora?id='+pendienteBea._id,ana)).status,403);
    assert.equal((await pedir('/alertas/transcripcion?id='+pendienteBea._id,ana)).status,403);
  });
  await t.test('sin usuario ni correo válido no se concede acceso a alertas', async () => {
    assert.deepEqual(await alertaService.listarAlertas(),[]);
    assert.equal(await alertaService.obtenerAlertaPorId(pendienteAna._id),null);
    assert.equal(puedeGestionarAlerta({rol:'supervisor',correo:'  '},{correo_destino:''}),false);
  });
});
