const mongoRepository = require("../repositories/repositorioDatos");

function formatearRegistro(registroMongo) {
  const [fecha, hora] = registroMongo.fecha_hora.split("T");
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
