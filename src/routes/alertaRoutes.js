const { Router } = require("express");
const { listarAlertas, obtenerAlertaPorId, clasificarAlerta } = require("../controllers/alertaController");
const { verificarToken } = require("./authMiddleware");
const { obtenerTranscripcion } = require("../controllers/transcripcionController");

const router = Router();

router.get("/alertas", verificarToken, listarAlertas);
router.get("/alertas/id", verificarToken, obtenerAlertaPorId);
router.get("/alertas/transcripcion", verificarToken, obtenerTranscripcion);
router.get("/alertas/clasificar", verificarToken, clasificarAlerta);

module.exports = router;
