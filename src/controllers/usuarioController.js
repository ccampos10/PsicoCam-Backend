const usuarioService = require('../services/usuarioService');

const mensajeError = (error) => {
    if (error && error.status) {
        return error.message;
    }

    return 'Error interno al procesar la solicitud de usuarios.';
};

const usuarioController = {
    async actualizarUsuario(req, res) {
        try { return res.json(await usuarioService.actualizarUsuario(req.params.id, req.body, req.usuario.id)); }
        catch (error) { return res.status(error.status || 500).json({ error: mensajeError(error) }); }
    },
    async eliminarUsuario(req, res) {
        try { await usuarioService.eliminarUsuario(req.params.id, req.usuario.id); return res.json({ mensaje: 'Usuario eliminado.' }); }
        catch (error) { return res.status(error.status || 500).json({ error: mensajeError(error) }); }
    },
    // SCRUM-398 / SCRUM-457, SCRUM-458, SCRUM-459, SCRUM-460
    async obtenerUsuarios(req, res) {
        try {
            const usuarios = await usuarioService.listarUsuarios();

            return res.status(200).json(usuarios);
        } catch (error) {
            return res.status(500).json({ error: mensajeError(error) });
        }
    },

    // SCRUM-397 / SCRUM-452, SCRUM-453, SCRUM-454, SCRUM-455, SCRUM-456
    async crearUsuario(req, res) {
        try {
            const usuario = await usuarioService.registrarUsuario(req.body);

            return res.status(201).json(usuario);
        } catch (error) {
            const status = error.status || 500;
            return res.status(status).json({ error: mensajeError(error) });
        }
    }
};

module.exports = usuarioController;
