const { Router } = require("express");
const { 
  listarAlertas, 
  obtenerAlertaPorId, 
  clasificarAlerta, 
  obtenerAuditoriaAlerta,
  crearAlerta // <-- Importar crearAlerta
} = require("../controllers/alertaController");
const { verificarToken } = require("./authMiddleware");
const { obtenerTranscripcion } = require("../controllers/transcripcionController");

const router = Router();

// SCRUM-780: Ruta POST /alertas protegida con verificarToken
router.post("/alertas", verificarToken, crearAlerta);

router.get("/alertas", verificarToken, listarAlertas);
router.get("/alertas/id", verificarToken, obtenerAlertaPorId);
router.get("/alertas/transcripcion", verificarToken, obtenerTranscripcion);
router.get('/alertas/bitacora', verificarToken, obtenerAuditoriaAlerta);
router.patch('/alertas/:id/evaluacion', verificarToken, clasificarAlerta);
router.get("/alertas/clasificar", verificarToken, clasificarAlerta);

module.exports = router;