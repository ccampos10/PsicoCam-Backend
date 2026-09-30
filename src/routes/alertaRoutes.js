const { Router } = require("express");
const { listarAlertas, obtenerAlertaPorId, clasificarAlerta } = require("../controllers/alertaController");

const router = Router();

router.get("/alertas", listarAlertas);
router.get("/alertas/:id", obtenerAlertaPorId);
router.patch("/alertas/:id/clasificacion", clasificarAlerta);

module.exports = router;