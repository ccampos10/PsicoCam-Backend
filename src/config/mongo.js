const { MongoClient } = require("mongodb");
require("dotenv").config();

const uri = process.env.MONGO_URI;
const nombreBaseDatos = process.env.MONGO_DB_NAME || "psicocam";

let cliente;
let db;

async function conectarMongo() {
  if (db) return db;
  cliente = new MongoClient(uri);
  await cliente.connect();
  db = cliente.db(nombreBaseDatos);
  console.log(`Conectado a MongoDB (${nombreBaseDatos})`);
  return db;
}

function getDb() {
  if (!db) throw new Error("La base de datos no está inicializada. Llama a conectarMongo() primero.");
  return db;
}

module.exports = { conectarMongo, getDb };