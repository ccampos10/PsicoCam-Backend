const { ObjectId } = require("mongodb");
const { getDb } = require("../config/mongo");

const BitacoraRepository = {
  async findAll() {
    const db = getDb();
    return db.collection("bitacora").find().toArray();
  },
  async findById(id) {
    const db = getDb();
    if (!ObjectId.isValid(id)) return null;
    return db.collection("bitacora").findOne({ _id: new ObjectId(id) });
  },
  async insertar(datos) {
    const db = getDb();
    const resultado = await db.collection("bitacora").insertOne(datos);
    return { _id: resultado.insertedId, ...datos };
  },
};

module.exports = { BitacoraRepository };