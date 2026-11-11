const mongoRepository = require("../repositories/repositorioDatos");

const {fechaHoraLocal} = require('../utils/fechaHora');
const {puedeGestionarAlerta} = require('../utils/permisosAlerta');
const MAPA_NIVEL = { Rojo: "Alto", Amarillo: "Medio", Verde: "Bajo", verde: "Bajo" };
const MAPA_ESTADO = { Positiva: "correcta", Negativa: "falso positivo", negativa: "falso positivo" };
const MAPA_ESTADO_INVERSO = { correcta: "Positiva", "falso positivo": "Negativa" };

function formatearAlerta(alertaMongo, usuario) {
  const { fecha, hora } = fechaHoraLocal(alertaMongo.fecha_hora_gen);
  const autorizado = puedeGestionarAlerta(usuario, alertaMongo);
  return {
    id: alertaMongo._id.toString(),
    box: `Box ${alertaMongo.numero_BOX}`,
    categoria: alertaMongo.tipo_alerta,
    nivel: MAPA_NIVEL[alertaMongo.nivel_urgencia] ?? alertaMongo.nivel_urgencia,
    fecha,
    hora,
    fecha_generacion: alertaMongo.fecha_hora_gen,
    estado_evaluacion: alertaMongo.clasificacion ? MAPA_ESTADO[alertaMongo.clasificacion] : "neutro",
    fecha_evaluacion: alertaMongo.fecha_hora_clas || null,
    evaluado_por: alertaMongo.evaluado_por || null,
    supervisor: alertaMongo.correo_destino,
    ...(usuario && {puede_evaluar:autorizado}),
    ...(autorizado && {notas_clinicas:alertaMongo.notas_clinicas || ''}),
  };
}

const alertaService = {
  async listarAlertas(usuario) {
    const alertas = await mongoRepository.obtenerAlertas();
    return alertas.filter(alerta => puedeGestionarAlerta(usuario, alerta)).map(alerta => formatearAlerta(alerta, usuario));
  },

  async obtenerAlertaPorId(id, usuario) {
    const alerta = await mongoRepository.obtenerAlertaPorId(id);
    return puedeGestionarAlerta(usuario, alerta) ? formatearAlerta(alerta, usuario) : null;
  },

  async clasificarAlerta(id, nuevoEstadoEvaluacion, notasClinicas, usuario) {
    const clasificacion = MAPA_ESTADO_INVERSO[nuevoEstadoEvaluacion];
    if (!clasificacion) return { error: "estado_invalido" };
    const actualizada = await mongoRepository.clasificarAlerta(id, clasificacion, new Date().toISOString(), notasClinicas, usuario?.correo ?? '');
    return actualizada ? formatearAlerta(actualizada, usuario) : null;
  },

  // SCRUM-778 y SCRUM-779: Crear alerta en la base de datos MongoDB
  async crearAlerta(datosAlerta) {
    return await mongoRepository.crearAlerta(datosAlerta);
  },
};

module.exports = { alertaService };