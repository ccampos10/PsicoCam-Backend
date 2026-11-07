process.env.USE_IN_MEMORY_DATA = 'true';
const test = require('node:test');
const assert = require('node:assert/strict');
const datos = require('../src/repositories/repositorioDatos');
const { bitacoraService } = require('../src/services/bitacoraService');

test('convierte fecha y hora UTC a Santiago respetando el horario de verano e invierno', async () => {
  const muestras = [
    ['2026-10-22T01:35:00.000Z', '2026-10-21', '22:35'],
    ['2026-06-01T01:35:00.000Z', '2026-05-31', '21:35'],
    ['2026-10-22T03:35:00+02:00', '2026-10-21', '22:35'],
    ['2026-10-22T01:35:00', '2026-10-22', '01:35'],
  ];
  for (const [fecha_hora, fecha, hora] of muestras) {
    const guardado = await datos.crearRegistroBitacora({ fecha_hora, usuario: 'Sistema', clasificacion: 'Información', accion: 'prueba', detalle: '' });
    const registro = await bitacoraService.obtenerRegistroPorId(guardado._id, {rol:'administrador'});
    assert.equal(registro.fecha, fecha);
    assert.equal(registro.hora, hora);
  }
});
