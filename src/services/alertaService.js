const { AlertaRepository } = require("../repositories/AlertaRepository");

const MAPA_NIVEL = { Rojo: "Alto", Amarillo: "Medio", Verde: "Bajo" };
const MAPA_ESTADO = { Positiva: "correcta", Negativa: "falso positivo" };
const MAPA_ESTADO_INVERSO = { correcta: "Positiva", "falso positivo": "Negativa" };

function formatearAlerta(alertaMongo) {
  const [fecha, hora] = alertaMongo.fecha_hora.split("T");
  return {
    id: alertaMongo._id.toString(),
    box: `Box ${alertaMongo.numero_BOX}`,
    categoria: alertaMongo.tipo_alerta,
    nivel: MAPA_NIVEL[alertaMongo.nivel_urgencia] ?? alertaMongo.nivel_urgencia,
    fecha,
    hora: hora?.slice(0, 5),
    estado_evaluacion: alertaMongo.clasificacion ? MAPA_ESTADO[alertaMongo.clasificacion] : "neutro",
    supervisor: alertaMongo.correo_destino,
  };
}

const alertaService = {
  async listarAlertas() {
    const alertas = await AlertaRepository.findAll();
    return alertas.map(formatearAlerta);
  },

  async obtenerAlertaPorId(id) {
    const alerta = await AlertaRepository.findById(id);
    return alerta ? formatearAlerta(alerta) : null;
  },

  async clasificarAlerta(id, nuevoEstadoEvaluacion) {
    const clasificacion = MAPA_ESTADO_INVERSO[nuevoEstadoEvaluacion];
    if (!clasificacion) return { error: "estado_invalido" };
    const actualizada = await AlertaRepository.updateClasificacion(id, clasificacion);
    return actualizada ? formatearAlerta(actualizada) : null;
  },
};

module.exports = { alertaService };