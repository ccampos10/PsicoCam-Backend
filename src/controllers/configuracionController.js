const mongoRepository = require('../repositories/repositorioDatos');

const mensajeError = (error) => {
    if (error && error.status) {
        return error.message;
    }

    return 'Error interno al procesar la solicitud de configuración.';
};

const configuracionController = {
    // SCRUM-400 / SCRUM-461, SCRUM-462, SCRUM-463, SCRUM-464, SCRUM-465
    async obtenerConfiguracion(req, res) {
        try {
            const horaOperacion = await mongoRepository.obtenerHoraOperacion();
            const contactoRespaldo = await mongoRepository.obtenerContactoRespaldo();
            const notificacionesCorreo = await mongoRepository.obtenerNotificacionesCorreo();

            return res.status(200).json({
                horaOperacion,
                contactoRespaldo,
                notificacionesCorreo
            });
        } catch (error) {
            return res.status(500).json({ error: mensajeError(error) });
        }
    },

    // SCRUM-401 / SCRUM-466, SCRUM-467, SCRUM-468, SCRUM-469
    async actualizarConfiguracion(req, res) {
        try {
            const { horaOperacion, contactoRespaldo, notificacionesCorreo } = req.body || {};

            if (notificacionesCorreo !== undefined &&
                (!notificacionesCorreo || !['asignado', 'todos'].includes(notificacionesCorreo.modo) ||
                typeof notificacionesCorreo.incluirAdministradores !== 'boolean')) {
                return res.status(400).json({ error: 'Configuración de destinatarios inválida.' });
            }

            const resultados = {};

            if (notificacionesCorreo) {
                resultados.notificacionesCorreo = await mongoRepository.actualizarNotificacionesCorreo({
                    modo: notificacionesCorreo.modo,
                    incluirAdministradores: notificacionesCorreo.incluirAdministradores
                });
            }

            if (horaOperacion) {
                const { hora_inicio, hora_termino } = horaOperacion;
                if (hora_inicio !== undefined || hora_termino !== undefined) {
                    resultados.horaOperacion = await mongoRepository.actualizarHoraOperacion({
                        hora_inicio,
                        hora_termino
                    });
                }
            }

            if (contactoRespaldo) {
                const { correo } = contactoRespaldo;
                if (correo !== undefined) {
                    resultados.contactoRespaldo = await mongoRepository.actualizarContactoRespaldo({
                        correo
                    });
                }
            }

            if (Object.keys(resultados).length === 0) {
                return res.status(400).json({
                    error: 'No se proporcionaron datos válidos para actualizar. Se requiere horaOperacion (hora_inicio, hora_termino) y/o contactoRespaldo (correo).'
                });
            }

            return res.status(200).json(resultados);
        } catch (error) {
            const status = error.status || 500;
            return res.status(status).json({ error: mensajeError(error) });
        }
    }
};

module.exports = configuracionController;
