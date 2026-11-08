function puedeGestionarAlerta(usuario, alerta) {
  if (!usuario || !alerta) return false;
  if (usuario.rol === 'administrador') return true;
  return usuario.rol === 'supervisor' && typeof usuario.correo === 'string' && usuario.correo.trim().length > 0 && typeof alerta.correo_destino === 'string' && usuario.correo.trim().toLowerCase() === alerta.correo_destino.trim().toLowerCase();
}
module.exports = { puedeGestionarAlerta };
