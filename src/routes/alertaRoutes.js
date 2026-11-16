const { Router } = require("express");
<<<<<<< Updated upstream
const { listarAlertas, obtenerAlertaPorId, clasificarAlerta, obtenerAuditoriaAlerta } = require("../controllers/alertaController");
=======
const { 
  listarAlertas, 
  obtenerAlertaPorId, 
  clasificarAlerta, 
  obtenerAuditoriaAlerta,
  crearAlerta
} = require("../controllers/alertaController");
>>>>>>> Stashed changes
const { verificarToken } = require("./authMiddleware");
const { obtenerTranscripcion } = require("../controllers/transcripcionController");

const router = Router();

<<<<<<< Updated upstream
=======
router.post("/alertas", verificarToken, crearAlerta);

>>>>>>> Stashed changes
router.get("/alertas", verificarToken, listarAlertas);
router.get("/alertas/id", verificarToken, obtenerAlertaPorId);
router.get("/alertas/transcripcion", verificarToken, obtenerTranscripcion);
router.get('/alertas/bitacora', verificarToken, obtenerAuditoriaAlerta);
router.patch('/alertas/:id/evaluacion', verificarToken, clasificarAlerta);
// Ruta anterior conservada con la misma comprobación de permisos.
router.get("/alertas/clasificar", verificarToken, clasificarAlerta);

module.exports = router;
