const mongoRepository = require("../repositories/repositorioDatos");

const MAPA_NIVEL = { Rojo: "Alto", Amarillo: "Medio", Verde: "Bajo", verde: "Bajo" };
const MAPA_ESTADO = { Positiva: "correcta", Negativa: "falso positivo", negativa: "falso positivo" };
const MAPA_ESTADO_INVERSO = { correcta: "Positiva", "falso positivo": "Negativa" };

function formatearAlerta(alertaMongo) {
  const [fecha, hora] = alertaMongo.fecha_hora_gen.split("T");
  return {
    id: alertaMongo._id.toString(),
    box: `Box ${alertaMongo.numero_BOX}`,
    categoria: alertaMongo.tipo_alerta,
    nivel: MAPA_NIVEL[alertaMongo.nivel_urgencia] ?? alertaMongo.nivel_urgencia,
    fecha,
    hora: hora?.slice(0, 5),
    fecha_generacion: alertaMongo.fecha_hora_gen,
    estado_evaluacion: alertaMongo.clasificacion ? MAPA_ESTADO[alertaMongo.clasificacion] : "neutro",
    fecha_evaluacion: alertaMongo.fecha_hora_clas || null,
    supervisor: alertaMongo.correo_destino,
  };
}

const alertaService = {
  async listarAlertas() {
    const alertas = await mongoRepository.obtenerAlertas();
    return alertas.map(formatearAlerta);
  },

  async obtenerAlertaPorId(id) {
    const alerta = await mongoRepository.obtenerAlertaPorId(id);
    return alerta ? formatearAlerta(alerta) : null;
  },

  async clasificarAlerta(id, nuevoEstadoEvaluacion) {
    const clasificacion = MAPA_ESTADO_INVERSO[nuevoEstadoEvaluacion];
    if (!clasificacion) return { error: "estado_invalido" };
    const actualizada = await mongoRepository.clasificarAlerta(id, clasificacion);
    return actualizada ? formatearAlerta(actualizada) : null;
  },
};

module.exports = { alertaService };
