const { ObjectId } = require("mongodb");
const { BitacoraRepository } = require("../repositories/BitacoraRepository");

function formatearRegistro(registroMongo) {
  return {
    id: registroMongo._id.toString(),
    fecha: registroMongo.fecha,
    hora: registroMongo.hora,
    usuario: registroMongo.usuario,
    nivel: registroMongo.clasificacion,
    detalle: registroMongo.descripcion,
    alertaId: registroMongo.alerta ? registroMongo.alerta.toString() : null,
  };
}

const bitacoraService = {
  async listarRegistros() {
    const registros = await BitacoraRepository.findAll();
    return registros.map(formatearRegistro);
  },

  async obtenerRegistroPorId(id) {
    const registro = await BitacoraRepository.findById(id);
    return registro ? formatearRegistro(registro) : null;
  },

  async registrarEvento({ usuario, descripcion, alerta = null, clasificacion = "Información" }) {
    const ahora = new Date();
    const nuevoRegistro = await BitacoraRepository.insertar({
      fecha: ahora.toISOString().split("T")[0],
      hora: ahora.toTimeString().slice(0, 5),
      usuario,
      clasificacion,
      descripcion,
      alerta: alerta && ObjectId.isValid(alerta) ? new ObjectId(alerta) : null,
    });
    return formatearRegistro(nuevoRegistro);
  },
};

module.exports = { bitacoraService };