const { bitacoraService } = require("../services/bitacoraService");
const { enviarError } = require("../utils/respuestas");

async function listarRegistros(req, res) {
  res.set("Cache-Control", "no-store");
  try {
    const registros = await bitacoraService.listarRegistros(req.usuario);
    res.status(200).json(registros);
  } catch (error) {
    enviarError(res, 500, "Error al obtener la bitácora");
  }
}

async function obtenerRegistroPorId(req, res) {
  res.set("Cache-Control", "no-store");
  try {
    const { id } = req.query;
    if (!id) return enviarError(res, 400, "Falta el parámetro id");
    const registro = await bitacoraService.obtenerRegistroPorId(id, req.usuario);
    if (!registro) return enviarError(res, 404, "Registro no encontrado");
    res.status(200).json(registro);
  } catch (error) {
    enviarError(res, 500, "Error al obtener el registro");
  }
}


async function crearRegistro(req, res) {
  const datos = req.body;
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    return enviarError(res, 400, 'El cuerpo debe ser un objeto JSON.');
  }
  for (const campo of ['fecha_hora', 'usuario', 'clasificacion', 'accion', 'detalle']) {
    if (typeof datos[campo] !== 'string' || !datos[campo].trim()) {
      return enviarError(res, 400, 'Falta un texto valido en ' + campo);
    }
  }
  const fecha = datos.fecha_hora;
  const formato = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2})?$/;
  const dia = new Date(fecha.slice(0, 10) + 'T00:00:00Z');
  if (!formato.test(fecha) || Number.isNaN(Date.parse(fecha)) ||
      Number.isNaN(dia.getTime()) || dia.toISOString().slice(0, 10) !== fecha.slice(0, 10) ||
      Number(fecha.slice(11, 13)) > 23 || Number(fecha.slice(14, 16)) > 59 || Number(fecha.slice(17, 19)) > 59) {
    return enviarError(res, 400, 'fecha_hora debe ser una fecha ISO valida.');
  }
  if (!['Información', 'Informacion', 'advertencia', 'Advertencia', 'grave', 'Grave'].includes(datos.clasificacion)) {
    return enviarError(res, 400, 'Clasificacion invalida.');
  }
  if (datos.alerta != null && (typeof datos.alerta !== 'string' || !/^[a-f0-9]{24}$/i.test(datos.alerta))) {
    return enviarError(res, 400, 'alerta debe ser un ObjectId valido o null.');
  }
  try {
    const registro = await bitacoraService.crearRegistro(datos);
    return res.status(201).json(registro);
  } catch (error) {
    return enviarError(res, 500, 'Error al crear el registro de bitacora.');
  }
}

module.exports = { listarRegistros, obtenerRegistroPorId, crearRegistro };
