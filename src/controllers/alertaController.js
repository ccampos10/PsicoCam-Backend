const {alertaService} = require('../services/alertaService');
const {bitacoraService} = require('../services/bitacoraService');
const repo = require('../repositories/repositorioDatos');
const {puedeGestionarAlerta} = require('../utils/permisosAlerta');
const responderError = (res,codigo,error)=>res.status(codigo).json({error,codigo,mensaje:error});
async function listarAlertas(req,res) {
  res.set('Cache-Control','no-store');
  try {res.json(await alertaService.listarAlertas(req.usuario));}
  catch {responderError(res,500,'Error al obtener las alertas');}
}
async function obtenerAlertaPorId(req,res) {
  res.set('Cache-Control','no-store');
  const id=req.query.id;
  if (typeof id!=='string'||!id.trim()) return responderError(res,400,'Falta el parámetro id');
  try {const alerta=await alertaService.obtenerAlertaPorId(id,req.usuario);return alerta?res.json(alerta):responderError(res,404,'Alerta no encontrada');}
  catch(e){return responderError(res,e.name==='CastError'?404:500,e.name==='CastError'?'Alerta no encontrada':'Error al obtener la alerta');}
}
async function clasificarAlerta(req,res) {
  res.set('Cache-Control','no-store');
  const id=req.params.id||req.query.id;
  const clasificacion=req.body?.clasificacion??req.query.clasificacion;
  const notas=req.body?.notasClinicas;
  if(typeof id!=='string'||!id.trim()||typeof clasificacion!=='string')return responderError(res,400,'Faltan parámetros id o clasificacion');
  if(notas!==undefined&&(typeof notas!=='string'||notas.length>5000))return responderError(res,400,'Las notas clínicas deben tener como máximo 5000 caracteres.');
  try {
    const alerta=await repo.obtenerAlertaPorId(id);
    if(!alerta)return responderError(res,404,'Alerta no encontrada');
    if(!puedeGestionarAlerta(req.usuario,alerta))return responderError(res,403,'Solo el supervisor asignado y los administradores pueden evaluar esta alerta.');
    const resultado=await alertaService.clasificarAlerta(id,clasificacion.trim().toLowerCase(),notas,req.usuario);
    if(!resultado)return responderError(res,404,'Alerta no encontrada');
    if(resultado.error)return responderError(res,400,'Valor de clasificación inválido');
    await bitacoraService.registrarEvento({usuario:req.usuario.correo,accion:'clasificar_alerta',descripcion:'Alerta '+id+' clasificada como "'+resultado.estado_evaluacion+'"',alerta:id,tipo:'Atención clínica',resultado:'Evaluado'});
    return res.json(resultado);
  } catch(e){return responderError(res,e.name==='CastError'?404:500,e.name==='CastError'?'Alerta no encontrada':'Error al clasificar la alerta');}
}
async function obtenerAuditoriaAlerta(req,res) {
  res.set('Cache-Control','no-store');
  const id=req.query.id;
  if(typeof id!=='string'||!id.trim())return responderError(res,400,'Falta el identificador de la alerta.');
  try {
    const alerta=await repo.obtenerAlertaPorId(id);
    if(!alerta)return responderError(res,404,'Alerta no encontrada');
    if(!puedeGestionarAlerta(req.usuario,alerta))return responderError(res,403,'No tienes permisos para consultar la auditoría de esta alerta.');
    return res.json(await bitacoraService.listarRegistrosPorAlerta(id));
  }catch(e){return responderError(res,e.name==='CastError'?404:500,e.name==='CastError'?'Alerta no encontrada':'No se pudo obtener la auditoría de la alerta.');}
}
<<<<<<< Updated upstream
module.exports={listarAlertas,obtenerAlertaPorId,clasificarAlerta,obtenerAuditoriaAlerta};
=======

async function crearAlerta(req, res) {
  res.set('Cache-Control', 'no-store');
  const { numero_BOX, tipo_alerta, nivel_urgencia, fecha_hora_gen, correo_destino } = req.body || {};

  if (
    typeof numero_BOX !== 'number' ||
    !Number.isInteger(numero_BOX) ||
    typeof tipo_alerta !== 'string' || !tipo_alerta.trim() ||
    typeof nivel_urgencia !== 'string' || !nivel_urgencia.trim() ||
    typeof fecha_hora_gen !== 'string' || !fecha_hora_gen.trim() ||
    typeof correo_destino !== 'string' || !correo_destino.trim()
  ) {
    return responderError(res, 400, 'Datos de la alerta incompletos o con formato inválido');
  }

  try {
    const nuevaAlerta = await alertaService.crearAlerta(req.body);
    return res.status(201).json(nuevaAlerta);
  } catch (error) {
    return responderError(res, 500, error.message || 'Error al crear la alerta');
  }
}

module.exports = {
  listarAlertas,
  obtenerAlertaPorId,
  clasificarAlerta,
  obtenerAuditoriaAlerta,
  crearAlerta,
};
>>>>>>> Stashed changes
