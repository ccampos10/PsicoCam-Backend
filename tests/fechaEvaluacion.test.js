process.env.USE_IN_MEMORY_DATA = 'true';
const test = require('node:test');
const assert = require('node:assert/strict');
const { alertaService } = require('../src/services/alertaService');
const datos = require('../src/repositories/repositorioDatos');
const admin = {rol:'administrador'};

test('la evaluación registra quién evaluó y los registros antiguos devuelven null', async () => {
    const antigua = await datos.crearAlerta({
        numero_BOX: 9, tipo_alerta: 'VD', nivel_urgencia: 'Amarillo',
        fecha_hora_gen: '2026-10-21T10:00:00.000Z', clasificacion: '',
        correo_destino: 'ana@example.cl'
    });
    assert.equal((await alertaService.obtenerAlertaPorId(antigua._id, admin)).evaluado_por, null);
    const evaluada = await alertaService.clasificarAlerta(antigua._id, 'correcta', undefined, {rol:'administrador', correo:'admin@example.cl'});
    assert.equal(evaluada.evaluado_por, 'admin@example.cl');
    assert.equal((await alertaService.obtenerAlertaPorId(antigua._id, admin)).evaluado_por, 'admin@example.cl');
});
