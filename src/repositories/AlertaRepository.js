// IMPLEMENTACION ACTUAL CON DATOS DE PRUEBA

const alertas = [
  { _id: "1", numero_BOX: 1, tipo_alerta: "RS", nivel_urgencia: "Rojo", fecha_hora: "2026-09-15T08:42:00", clasificacion: null, correo_destino: "gabriela.sanchez@psicocam.cl" },
  { _id: "2", numero_BOX: 2, tipo_alerta: "VD", nivel_urgencia: "Amarillo", fecha_hora: "2026-09-15T09:10:00", clasificacion: "Positiva", correo_destino: "jorge.mendez@psicocam.cl" },
  { _id: "3", numero_BOX: 3, tipo_alerta: "RS", nivel_urgencia: "Verde", fecha_hora: "2026-09-15T10:05:00", clasificacion: "Negativa", correo_destino: "lucia.ramos@psicocam.cl" },
  { _id: "4", numero_BOX: 4, tipo_alerta: "VD", nivel_urgencia: "Rojo", fecha_hora: "2026-09-16T11:22:00", clasificacion: "Positiva", correo_destino: "marco.salazar@psicocam.cl" },
  { _id: "5", numero_BOX: 5, tipo_alerta: "RS", nivel_urgencia: "Amarillo", fecha_hora: "2026-09-16T12:47:00", clasificacion: null, correo_destino: "cecilia.ortiz@psicocam.cl" },
  { _id: "6", numero_BOX: 1, tipo_alerta: "VD", nivel_urgencia: "Verde", fecha_hora: "2026-09-16T13:15:00", clasificacion: "Negativa", correo_destino: "gabriela.sanchez@psicocam.cl" },
  { _id: "7", numero_BOX: 2, tipo_alerta: "RS", nivel_urgencia: "Rojo", fecha_hora: "2026-09-17T14:32:00", clasificacion: "Positiva", correo_destino: "jorge.mendez@psicocam.cl" },
  { _id: "8", numero_BOX: 2, tipo_alerta: "RS", nivel_urgencia: "Amarillo", fecha_hora: "2026-09-17T14:58:00", clasificacion: "Negativa", correo_destino: "jorge.mendez@psicocam.cl" },
  { _id: "9", numero_BOX: 3, tipo_alerta: "VD", nivel_urgencia: "Rojo", fecha_hora: "2026-09-17T15:40:00", clasificacion: null, correo_destino: "lucia.ramos@psicocam.cl" },
  { _id: "10", numero_BOX: 4, tipo_alerta: "RS", nivel_urgencia: "Verde", fecha_hora: "2026-09-18T09:05:00", clasificacion: "Positiva", correo_destino: "marco.salazar@psicocam.cl" },
  { _id: "11", numero_BOX: 5, tipo_alerta: "VD", nivel_urgencia: "Amarillo", fecha_hora: "2026-09-18T10:26:00", clasificacion: null, correo_destino: "cecilia.ortiz@psicocam.cl" },
  { _id: "12", numero_BOX: 1, tipo_alerta: "RS", nivel_urgencia: "Rojo", fecha_hora: "2026-09-18T16:12:00", clasificacion: "Positiva", correo_destino: "gabriela.sanchez@psicocam.cl" },
  { _id: "13", numero_BOX: 3, tipo_alerta: "VD", nivel_urgencia: "Verde", fecha_hora: "2026-09-19T08:50:00", clasificacion: "Negativa", correo_destino: "lucia.ramos@psicocam.cl" },
  { _id: "14", numero_BOX: 4, tipo_alerta: "RS", nivel_urgencia: "Amarillo", fecha_hora: "2026-09-19T11:38:00", clasificacion: null, correo_destino: "marco.salazar@psicocam.cl" },
  { _id: "15", numero_BOX: 5, tipo_alerta: "VD", nivel_urgencia: "Rojo", fecha_hora: "2026-09-19T17:05:00", clasificacion: "Positiva", correo_destino: "cecilia.ortiz@psicocam.cl" },
];

const AlertaRepository = {
  async findAll() {
    return alertas;
  },
  async findById(id) {
    return alertas.find((a) => a._id === id) ?? null;
  },
  async updateClasificacion(id, clasificacion) {
    const alerta = alertas.find((a) => a._id === id);
    if (!alerta) return null;
    alerta.clasificacion = clasificacion;
    return alerta;
  },
};

module.exports = { AlertaRepository };

// BORRAR TODO LO DE ARRIBA Y DESCOMENTAR LO DE ABAJO
// UNA VEZ EXISTA CONEXION REAL CON MONGODB

// IMPLEMENTACION CON MONGODB
//
// const { ObjectId } = require("mongodb");
// const { getDb } = require("../config/mongo");
//
// const AlertaRepository = {
//   async findAll() {
//     const db = getDb();
//     return db.collection("alertas").find().toArray();
//   },
//   async findById(id) {
//     const db = getDb();
//     if (!ObjectId.isValid(id)) return null;
//     return db.collection("alertas").findOne({ _id: new ObjectId(id) });
//   },
//   async updateClasificacion(id, clasificacion) {
//     const db = getDb();
//     if (!ObjectId.isValid(id)) return null;
//     await db.collection("alertas").updateOne(
//       { _id: new ObjectId(id) },
//       { $set: { clasificacion } }
//     );
//     return db.collection("alertas").findOne({ _id: new ObjectId(id) });
//   },
// };
//
// module.exports = { AlertaRepository };