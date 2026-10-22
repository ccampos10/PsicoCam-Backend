const mongoRepository = require("../repositories/repositorioDatos");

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
    alertaId: registroMongo.alerta ? registroMongo.alerta.toString() : null,
  };
}

const bitacoraService = {
  async listarRegistros() {
    const registros = await mongoRepository.obtenerBitacora();
    return registros.map(formatearRegistro);
  },

  async obtenerRegistroPorId(id) {
    const registro = await mongoRepository.obtenerRegistroBitacoraPorId(id);
    return registro ? formatearRegistro(registro) : null;
  },

  async registrarEvento({ usuario, accion, descripcion, alerta = null, clasificacion = "Información" }) {
    const nuevoRegistro = await mongoRepository.crearRegistroBitacora({
      fecha_hora: new Date().toISOString(),
      usuario: usuario || "sistema",
      clasificacion,
      accion,
      detalle: descripcion,
      alerta,
    });
    return formatearRegistro(nuevoRegistro.toObject ? nuevoRegistro.toObject() : nuevoRegistro);
  },
};

module.exports = { bitacoraService };
