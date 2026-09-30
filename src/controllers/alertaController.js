const { alertaService } = require("../services/alertaService");
const { enviarError } = require("../utils/respuestas");

async function listarAlertas(req, res) {
  try {
    const alertas = await alertaService.listarAlertas();
    res.status(200).json(alertas);
  } catch (error) {
    enviarError(res, 500, "Error al obtener las alertas");
  }
}

async function obtenerAlertaPorId(req, res) {
  try {
    const alerta = await alertaService.obtenerAlertaPorId(req.params.id);
    if (!alerta) return enviarError(res, 404, "Alerta no encontrada");
    res.status(200).json(alerta);
  } catch (error) {
    enviarError(res, 500, "Error al obtener la alerta");
  }
}

async function clasificarAlerta(req, res) {
  try {
    const { estado_evaluacion } = req.body;
    const resultado = await alertaService.clasificarAlerta(req.params.id, estado_evaluacion);
    if (!resultado) return enviarError(res, 404, "Alerta no encontrada");
    if (resultado.error) return enviarError(res, 400, "Estado de evaluación inválido");
    res.status(200).json(resultado);
  } catch (error) {
    enviarError(res, 500, "Error al clasificar la alerta");
  }
}

module.exports = { listarAlertas, obtenerAlertaPorId, clasificarAlerta };