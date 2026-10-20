const { Router } = require("express");
const { listarAlertas, obtenerAlertaPorId, clasificarAlerta } = require("../controllers/alertaController");
const { verificarToken } = require("./authMiddleware");

const router = Router();

router.get("/alertas", verificarToken, listarAlertas);
router.get("/alertas/id", verificarToken, obtenerAlertaPorId);
router.get("/alertas/clasificar", verificarToken, clasificarAlerta);

module.exports = router;