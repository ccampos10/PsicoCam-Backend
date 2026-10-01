const { ObjectId } = require("mongodb");
const { getDb } = require("../config/mongo");

const AlertaRepository = {
  async findAll() {
    const db = getDb();
    return db.collection("alertas").find().toArray();
  },
  async findById(id) {
    const db = getDb();
    if (!ObjectId.isValid(id)) return null;
    return db.collection("alertas").findOne({ _id: new ObjectId(id) });
  },
  async updateClasificacion(id, clasificacion) {
    const db = getDb();
    if (!ObjectId.isValid(id)) return null;
    await db.collection("alertas").updateOne(
      { _id: new ObjectId(id) },
      { $set: { clasificacion } }
    );
    return db.collection("alertas").findOne({ _id: new ObjectId(id) });
  },
};

module.exports = { AlertaRepository };