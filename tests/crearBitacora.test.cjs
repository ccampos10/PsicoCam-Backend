process.env.USE_IN_MEMORY_DATA = 'true';
process.env.SQLITE_DB_PATH = ':memory:';
process.env.JWT_SECRET = 'secreto-de-prueba-bitacora-123456';
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const usuarios = require('../src/services/usuarioService');
const auth = require('../src/routes/authRoutes');
const rutas = require('../src/routes/bitacoraRoutes');
const datos = require('../src/repositories/repositorioDatos');
const db = require('../src/config/sqliteConfig');

test('POST bitacora autentica, valida y guarda el contrato recibido', async t => {
  await usuarios.registrarUsuario({nombre:'Prueba API', correo:'bitacora@example.cl', password:'clave123'});
  const app = express();
  app.use(express.json());
  app.use('/api', auth, rutas);
  const servidor = app.listen(0, '127.0.0.1');
  await new Promise(resolve => servidor.once('listening', resolve));
  t.after(() => { servidor.close(); db.close(); });
  const base = `http://127.0.0.1:${servidor.address().port}/api`;
  const registro = {fecha_hora:'2026-11-11T10:30:00-03:00', usuario:'Box-1', clasificacion:'Advertencia', accion:'captura', detalle:'Sin señal', alerta:null};
  const post = (body, cookie='') => fetch(base+'/bitacora', {method:'POST', headers:{'Content-Type':'application/json', Cookie:cookie}, body:JSON.stringify(body)});
  assert.equal((await post(registro)).status, 401);
  const login = await fetch(base+'/login', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({correo:'bitacora@example.cl',password:'clave123'})});
  assert.equal(login.status,200);
  const cookie = login.headers.get('set-cookie').split(';')[0];
  const creado = await post({...registro, campoNoPermitido:'ignorar'},cookie);
  assert.equal(creado.status,201);
  const resultado = await creado.json();
  const almacenado = await datos.obtenerRegistroBitacoraPorId(resultado.id);
  for (const campo of Object.keys(registro)) assert.equal(almacenado[campo],registro[campo]);
  assert.equal(almacenado.campoNoPermitido,undefined);
  for (const invalido of [null, [], {...registro, detalle:''}, {...registro,usuario:42}, {...registro,clasificacion:'otra'}, {...registro,alerta:'invalida'}, {...registro,fecha_hora:'2026-02-30T10:00:00'}, {...registro,fecha_hora:'2026-11-11T24:00:00'}]) {
    assert.equal((await post(invalido,cookie)).status,400);
  }
  const original = datos.crearRegistroBitacora;
  datos.crearRegistroBitacora = async () => { throw new Error('dato interno secreto'); };
  try {
    const fallo = await post(registro,cookie);
    assert.equal(fallo.status,500);
    assert.doesNotMatch(await fallo.text(),/secreto/);
  } finally { datos.crearRegistroBitacora = original; }
});
