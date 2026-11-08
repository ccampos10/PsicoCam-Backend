const express = require('express');
const bcrypt = require('bcrypt');
const db = require('../config/sqliteConfig');
const { verificarToken } = require('./authMiddleware');
const authService = require('../services/authService');

const router = express.Router();
const consultar = (sql, parametros) => new Promise((resolve, reject) => {
    db.get(sql, parametros, (error, fila) => error ? reject(error) : resolve(fila));
});
const ejecutar = (sql, parametros) => new Promise((resolve, reject) => {
    db.run(sql, parametros, function (error) { error ? reject(error) : resolve(this.changes); });
});
const perfil = ({ id, nombre, correo, rol, esta_activo }) => ({
    id, nombre, correo, rol, esta_activo: Boolean(esta_activo)
});

router.use('/cuenta', verificarToken, async (req, res, next) => {
    try {
        req.cuenta = await consultar('SELECT * FROM Usuario WHERE id = ? AND esta_activo = 1', [req.usuario.id]);
        if (!req.cuenta) return res.status(401).json({ error: 'La cuenta no existe o está desactivada.' });
        return next();
    } catch (error) { return next(error); }
});

router.get('/cuenta', (req, res) => res.json(perfil(req.cuenta)));

router.patch('/cuenta', async (req, res, next) => {
    try {
        const { nombre, correo, passwordActual } = req.body || {};
        if (typeof nombre !== 'string' || !nombre.trim() || nombre.trim().length > 50 ||
            typeof correo !== 'string' || correo.trim().length > 50 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
            return res.status(400).json({ error: 'Ingresa un nombre y un correo válidos (máximo 50 caracteres).' });
        }
        if (typeof passwordActual !== 'string' || !await bcrypt.compare(passwordActual, req.cuenta.password_hash)) {
            return res.status(403).json({ error: 'La contraseña actual no es correcta.' });
        }
        const actualizado = await ejecutar('UPDATE Usuario SET nombre = ?, correo = ? WHERE id = ? AND esta_activo = 1',
            [nombre.trim(), correo.trim(), req.cuenta.id]);
        if (!actualizado) return res.status(401).json({ error: 'La cuenta ya no está activa.' });
        return res.json(await authService.iniciarSesion({ correo: correo.trim(), password: passwordActual }));
    } catch (error) {
        if (error.code === 'SQLITE_CONSTRAINT') return res.status(409).json({ error: 'Ese correo ya está registrado.' });
        return next(error);
    }
});

router.put('/cuenta/contrasena', async (req, res, next) => {
    try {
        const { passwordActual, passwordNueva } = req.body || {};
        if (typeof passwordNueva !== 'string' || passwordNueva.trim().length < 6 || Buffer.byteLength(passwordNueva, 'utf8') > 72) {
            return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 6 caracteres y un máximo de 72 bytes.' });
        }
        if (typeof passwordActual !== 'string' || !await bcrypt.compare(passwordActual, req.cuenta.password_hash)) {
            return res.status(403).json({ error: 'La contraseña actual no es correcta.' });
        }
        const hash = await bcrypt.hash(passwordNueva, 10);
        const actualizado = await ejecutar('UPDATE Usuario SET password_hash = ?, token_version = token_version + 1 WHERE id = ? AND esta_activo = 1 AND password_hash = ?',
            [hash, req.cuenta.id, req.cuenta.password_hash]);
        if (!actualizado) return res.status(409).json({ error: 'La cuenta cambió. Vuelve a intentarlo.' });
        return res.json({ mensaje: 'Contraseña actualizada.' });
    } catch (error) { return next(error); }
});

module.exports = router;
