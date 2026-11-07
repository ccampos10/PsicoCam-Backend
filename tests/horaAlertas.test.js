process.env.USE_IN_MEMORY_DATA = 'true';
const test = require('node:test');
const assert = require('node:assert/strict');
const {alertaService} = require('../src/services/alertaService');
const datos = require('../src/repositories/repositorioDatos');
test('fecha y hora de alertas respetan Santiago, cambio de día y datos antiguos',async()=>{
  for(const [instante,fecha,hora] of [['2026-11-06T01:30:00Z','2026-11-05','22:30'],['2026-07-06T11:30:00Z','2026-07-06','07:30'],['2026-11-06T11:30:00Z','2026-11-06','08:30'],['2026-11-06T11:30:00','2026-11-06','11:30']]){
    const raw=await datos.crearAlerta({numero_BOX:1,tipo_alerta:'VD',nivel_urgencia:'Verde',fecha_hora_gen:instante,correo_destino:'qa@example.cl'});
    const alerta=await alertaService.obtenerAlertaPorId(raw._id, {rol:'supervisor',correo:'qa@example.cl'});assert.equal(alerta.fecha,fecha);assert.equal(alerta.hora,hora);assert.equal(alerta.fecha_generacion,instante);
  }
});
