function enviarError(res, codigo, mensaje) {
  return res.status(codigo).json({ error: true, codigo, mensaje });
}

module.exports = { enviarError };