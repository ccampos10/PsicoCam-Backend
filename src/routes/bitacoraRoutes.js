const { Router } = require("express");
const { listarRegistros, obtenerRegistroPorId } = require("../controllers/bitacoraController");
const { verificarToken } = require("./authMiddleware");

const router = Router();

router.get("/bitacora", verificarToken, listarRegistros);
router.get("/bitacora/id", verificarToken, obtenerRegistroPorId);

module.exports = router;