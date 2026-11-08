process.env.SQLITE_DB_PATH = ':memory:';
process.env.USE_IN_MEMORY_DATA = 'true';
process.env.JWT_SECRET = 'qa-evaluaciones-aisladas-seguro-1234';
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const jwt = require('jsonwebtoken');
const usuarios = require('../src/services/usuarioService');
const datos = require('../src/repositories/repositorioDatos');
const db = require('../src/config/sqliteConfig');
const rutas = require('../src/routes/alertaRoutes');

test('ambas rutas de evaluación protegen asignación, notas y auditoría', async t => {
  const asignado = await usuarios.registrarUsuario({nombre:'Asignado',correo:'asignado@example.cl',password:'clave123'});
  const otro = await usuarios.registrarUsuario({nombre:'Otro',correo:'otro@example.cl',password:'clave123'});
  const admin = await usuarios.registrarUsuario({nombre:'Admin',correo:'admin@example.cl',password:'clave123',rol:'administrador'});
  const alerta = await datos.crearAlerta({numero_BOX:3,tipo_alerta:'RS',nivel_urgencia:'Rojo',fecha_hora_gen:'2026-11-06T01:30:00Z',clasificacion:'',correo_destino:'Asignado@Example.cl'});
  const app = express(); app.use(express.json()); app.use('/api',rutas);
  const server = app.listen(0,'127.0.0.1'); await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>{server.close();db.close()});
  const base = `http://127.0.0.1:${server.address().port}/api`;
  async function pedir(ruta,usuario,method='GET',body) {
    const token = usuario ? jwt.sign({id:usuario.id,rol:usuario.rol,correo:usuario.correo},process.env.JWT_SECRET) : '';
    const r=await fetch(base+ruta,{method,headers:{'Content-Type':'application/json',...(token&&{Authorization:'Bearer '+token})},...(body&&{body:JSON.stringify(body)})});
    return {status:r.status,body:await r.json()};
  }
  const ruta=`/alertas/${alerta._id}/evaluacion`;
  assert.equal((await pedir(ruta,null,'PATCH',{clasificacion:'correcta'})).status,401);
  assert.equal((await pedir(ruta,otro,'PATCH',{clasificacion:'correcta',notasClinicas:'No permitido'})).status,403);
  assert.equal((await pedir(`/alertas/clasificar?id=${alerta._id}&clasificacion=correcta`,otro)).status,403);
  assert.equal((await datos.obtenerAlertaPorId(alerta._id)).clasificacion,'');
  assert.equal((await pedir(ruta,asignado,'PATCH',{clasificacion:'neutro'})).status,400);
  assert.equal((await pedir(ruta,asignado,'PATCH',{clasificacion:'correcta',notasClinicas:'a'.repeat(5001)})).status,400);
  const guardada=await pedir(ruta,asignado,'PATCH',{clasificacion:'correcta',notasClinicas:'Nota sintética de prueba'});
  assert.equal(guardada.status,200);assert.equal(guardada.body.notas_clinicas,'Nota sintética de prueba');assert.ok(guardada.body.fecha_evaluacion);
  const ajena=await pedir('/alertas/id?id='+alerta._id,otro);assert.equal(ajena.status,404);assert.equal(ajena.body.id,undefined);assert.equal(ajena.body.notas_clinicas,undefined);
  const auditoria=await pedir('/alertas/bitacora?id='+alerta._id,asignado);assert.equal(auditoria.status,200);assert.equal(auditoria.body.length,1);assert.equal(auditoria.body[0].resultado,'Evaluado');assert.equal(auditoria.body[0].detalle.includes('Nota sintética'),false);
  assert.equal((await pedir('/alertas/bitacora?id='+alerta._id,otro)).status,403);
  assert.equal((await pedir(`/alertas/clasificar?id=${alerta._id}&clasificacion=falso%20positivo`,admin)).status,200);
  assert.equal((await datos.obtenerAlertaPorId(alerta._id)).notas_clinicas,'Nota sintética de prueba');
});
