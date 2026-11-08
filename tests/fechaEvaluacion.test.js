process.env.USE_IN_MEMORY_DATA = 'true';
const test = require('node:test');
const assert = require('node:assert/strict');
const { alertaService } = require('../src/services/alertaService');
const datos = require('../src/repositories/repositorioDatos');
const admin = {rol:'administrador'};

test('la evaluación registra y devuelve su fecha, y conserva los registros sin fecha', async () => {
    const sinFecha = await datos.crearAlerta({
        numero_BOX: 8, tipo_alerta: 'RS', nivel_urgencia: 'Rojo',
        fecha_hora_gen: '2026-10-21T10:00:00.000Z', clasificacion: 'Positiva',
        correo_destino: 'ana@example.cl'
    });
    assert.equal((await alertaService.obtenerAlertaPorId(sinFecha._id, admin)).fecha_evaluacion, null);
    assert.equal((await alertaService.obtenerAlertaPorId(sinFecha._id, admin)).fecha_generacion, sinFecha.fecha_hora_gen);
    const evaluada = await alertaService.clasificarAlerta('alerta-desarrollo-1', 'correcta');
    assert.ok(Number.isFinite(Date.parse(evaluada.fecha_evaluacion)));
    assert.equal((await alertaService.obtenerAlertaPorId(evaluada.id, admin)).fecha_evaluacion, evaluada.fecha_evaluacion);
    assert.equal((await alertaService.listarAlertas(admin)).find(item => item.id === evaluada.id).fecha_evaluacion, evaluada.fecha_evaluacion);
});
