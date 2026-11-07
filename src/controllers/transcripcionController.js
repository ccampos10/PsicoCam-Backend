const {puedeGestionarAlerta} = require('../utils/permisosAlerta');
const usuarioRepository = require('../repositories/usuarioRepository');
const repositorioDatos = require('../repositories/repositorioDatos');

async function obtenerTranscripcion(req, res) {
    res.set('Cache-Control', 'no-store');
    const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!id) return res.status(400).json({ error: 'Falta el identificador de la alerta.' });

    try {
        const usuario = await usuarioRepository.obtenerPorId(req.usuario.id || req.usuario.sub);
        if (!usuario || !usuario.esta_activo) {
            return res.status(403).json({ error: 'La cuenta no está activa.' });
        }
        const alerta = await repositorioDatos.obtenerAlertaPorId(id);
        if (!alerta) return res.status(404).json({ error: 'Alerta no encontrada.' });

        if (!puedeGestionarAlerta(usuario, alerta)) {
            return res.status(403).json({ error: 'No tienes permisos para ver esta transcripción.' });
        }
        return res.json({
            conversacion: Array.isArray(alerta.conversacion) ? alerta.conversacion.map(item => ({
                persona: item.persona,
                frase: item.frase,
                detectado: Boolean(item.detectado)
            })) : []
        });
    } catch (error) {
        if (error.name === 'CastError') return res.status(404).json({ error: 'Alerta no encontrada.' });
        return res.status(500).json({ error: 'No se pudo obtener la transcripción.' });
    }
}

module.exports = { obtenerTranscripcion };
