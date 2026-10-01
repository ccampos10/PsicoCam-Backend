const { Router } = require("express");
const { listarRegistros, obtenerRegistroPorId } = require("../controllers/bitacoraController");
const { verificarSesion } = require("../middlewares/auth");

const router = Router();

router.get("/bitacora", verificarSesion, listarRegistros);
router.get("/bitacora/id", verificarSesion, obtenerRegistroPorId);

module.exports = router;