const { alertaService } = require("../services/alertaService");
const { bitacoraService } = require("../services/bitacoraService");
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
    const { id } = req.query;
    if (!id) return enviarError(res, 400, "Falta el parámetro id");
    const alerta = await alertaService.obtenerAlertaPorId(id);
    if (!alerta) return enviarError(res, 404, "Alerta no encontrada");
    res.status(200).json(alerta);
  } catch (error) {
    enviarError(res, 500, "Error al obtener la alerta");
  }
}

async function clasificarAlerta(req, res) {
  try {
    const { id, clasificacion } = req.query;
    if (!id || !clasificacion) return enviarError(res, 400, "Faltan parámetros id o clasificacion");

    const resultado = await alertaService.clasificarAlerta(id, clasificacion.toLowerCase());
    if (!resultado) return enviarError(res, 404, "Alerta no encontrada");
    if (resultado.error) return enviarError(res, 400, "Valor de clasificación inválido");

    await bitacoraService.registrarEvento({
      usuario: req.usuario?.correo || req.usuario?.id || "desconocido",
      accion: "clasificar_alerta",
      descripcion: `Alerta ${id} clasificada como "${resultado.estado_evaluacion}"`,
      alerta: id,
    });

    res.status(200).json(resultado);
  } catch (error) {
    enviarError(res, 500, "Error al clasificar la alerta");
  }
}

module.exports = { listarAlertas, obtenerAlertaPorId, clasificarAlerta };