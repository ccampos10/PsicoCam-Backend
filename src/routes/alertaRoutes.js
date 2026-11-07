const { Router } = require("express");
const { listarAlertas, obtenerAlertaPorId, clasificarAlerta, obtenerAuditoriaAlerta } = require("../controllers/alertaController");
const { verificarToken } = require("./authMiddleware");
const { obtenerTranscripcion } = require("../controllers/transcripcionController");

const router = Router();

router.get("/alertas", verificarToken, listarAlertas);
router.get("/alertas/id", verificarToken, obtenerAlertaPorId);
router.get("/alertas/transcripcion", verificarToken, obtenerTranscripcion);
router.get('/alertas/bitacora', verificarToken, obtenerAuditoriaAlerta);
router.patch('/alertas/:id/evaluacion', verificarToken, clasificarAlerta);
// Ruta anterior conservada con la misma comprobación de permisos.
router.get("/alertas/clasificar", verificarToken, clasificarAlerta);

module.exports = router;
