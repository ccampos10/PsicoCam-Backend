const { bitacoraService } = require("../services/bitacoraService");
const { enviarError } = require("../utils/respuestas");

async function listarRegistros(req, res) {
  try {
    const registros = await bitacoraService.listarRegistros();
    res.status(200).json(registros);
  } catch (error) {
    enviarError(res, 500, "Error al obtener la bitácora");
  }
}

async function obtenerRegistroPorId(req, res) {
  try {
    const { id } = req.query;
    if (!id) return enviarError(res, 400, "Falta el parámetro id");
    const registro = await bitacoraService.obtenerRegistroPorId(id);
    if (!registro) return enviarError(res, 404, "Registro no encontrado");
    res.status(200).json(registro);
  } catch (error) {
    enviarError(res, 500, "Error al obtener el registro");
  }
}

module.exports = { listarRegistros, obtenerRegistroPorId };