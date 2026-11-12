const mongoRepository = require("../repositories/repositorioDatos");
const {puedeGestionarAlerta} = require("../utils/permisosAlerta");

const formatoFechaHora = new Intl.DateTimeFormat("es-CL", {
  timeZone: "America/Santiago",
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function formatearRegistro(registroMongo) {
  const fechaHora = registroMongo.fecha_hora || "";
  let [fecha, hora] = fechaHora.split("T");
  if (/(?:Z|[+-]\d{2}:\d{2})$/i.test(fechaHora)) {
    const instante = new Date(fechaHora);
    if (!Number.isNaN(instante.getTime())) {
      const partes = Object.fromEntries(formatoFechaHora.formatToParts(instante).map(({ type, value }) => [type, value]));
      fecha = `${partes.year}-${partes.month}-${partes.day}`;
      hora = `${partes.hour}:${partes.minute}`;
    }
  }
  return {
    id: registroMongo._id.toString(),
    fecha,
    hora: hora?.slice(0, 5),
    usuario: registroMongo.usuario,
    nivel: registroMongo.clasificacion,
    accion: registroMongo.accion,
    detalle: registroMongo.detalle,
    tipo: registroMongo.tipo_evento || '',
    resultado: registroMongo.resultado || '',
    alertaId: registroMongo.alerta ? registroMongo.alerta.toString() : null,
  };
}

const bitacoraService = {
  async crearRegistro({ fecha_hora, usuario, clasificacion, accion, detalle, alerta = null }) {
    const registro = await mongoRepository.crearRegistroBitacora({
      fecha_hora, usuario, clasificacion, accion, detalle, alerta,
    });
    return formatearRegistro(registro.toObject ? registro.toObject() : registro);
  },

  async listarRegistros(usuario) {
    if (!usuario || !['administrador', 'supervisor'].includes(usuario.rol)) return [];
    const registros = await mongoRepository.obtenerBitacora();
    if (usuario.rol === 'administrador') return registros.map(formatearRegistro);
    const alertas = await mongoRepository.obtenerAlertas();
    const visibles = new Set(alertas.filter(alerta => puedeGestionarAlerta(usuario, alerta)).map(alerta => String(alerta._id)));
    return registros.filter(registro => !registro.alerta || visibles.has(String(registro.alerta))).map(formatearRegistro);
  },

  async obtenerRegistroPorId(id, usuario) {
    if (!usuario || !['administrador', 'supervisor'].includes(usuario.rol)) return null;
    const registro = await mongoRepository.obtenerRegistroBitacoraPorId(id);
    if (!registro) return null;
    if (registro.alerta && usuario.rol !== 'administrador') {
      const alerta = await mongoRepository.obtenerAlertaPorId(registro.alerta);
      if (!puedeGestionarAlerta(usuario, alerta)) return null;
    }
    return formatearRegistro(registro);
  },

  async listarRegistrosPorAlerta(id) {
    return (await mongoRepository.obtenerBitacora({alerta:id})).map(formatearRegistro).sort((a,b)=>(b.fecha+'T'+b.hora).localeCompare(a.fecha+'T'+a.hora));
  },

  async registrarEvento({ usuario, accion, descripcion, alerta = null, clasificacion = "Información", tipo = '', resultado = '' }) {
    const nuevoRegistro = await mongoRepository.crearRegistroBitacora({
      fecha_hora: new Date().toISOString(),
      usuario: usuario || "sistema",
      clasificacion,
      accion,
      detalle: descripcion,
      tipo_evento: tipo,
      resultado,
      alerta,
    });
    return formatearRegistro(nuevoRegistro.toObject ? nuevoRegistro.toObject() : nuevoRegistro);
  },
};

module.exports = { bitacoraService };
