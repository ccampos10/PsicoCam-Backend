const { Router } = require("express");
const { listarAlertas, obtenerAlertaPorId, clasificarAlerta } = require("../controllers/alertaController");
const { verificarSesion } = require("../middlewares/auth");

const router = Router();

router.get("/alertas", verificarSesion, listarAlertas);
router.get("/alertas/id", verificarSesion, obtenerAlertaPorId);
router.get("/alertas/clasificar", verificarSesion, clasificarAlerta);

module.exports = router;