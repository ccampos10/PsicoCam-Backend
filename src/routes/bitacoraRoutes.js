const { Router } = require("express");
const { listarRegistros, obtenerRegistroPorId, crearRegistro } = require("../controllers/bitacoraController");
const { verificarToken } = require("./authMiddleware");

const router = Router();

router.post("/bitacora", verificarToken, crearRegistro);

router.get("/bitacora", verificarToken, listarRegistros);
router.get("/bitacora/id", verificarToken, obtenerRegistroPorId);

module.exports = router;