const db = require('../config/sqliteConfig');

const ROLES_VALIDOS = ['supervisor', 'administrador'];

const formatearUsuario = (fila) => {
    if (!fila) return null;
    return {
        ...fila,
        esta_activo: Boolean(fila.esta_activo)
    };
};

const usuarioRepository = {
    crearUsuario({ correo, nombre, password_hash, rol = 'supervisor', esta_activo = true }) {
        return new Promise((resolve, reject) => {
            if (!ROLES_VALIDOS.includes(rol)) {
                return reject(new Error(`Rol inválido. Los roles permitidos son: ${ROLES_VALIDOS.join(', ')}`));
            }

            const sql = `
                INSERT INTO Usuario (correo, nombre, password_hash, rol, esta_activo)
                VALUES (?, ?, ?, ?, ?)
            `;
            const estadoActivo = esta_activo ? 1 : 0;

            db.run(sql, [correo, nombre, password_hash, rol, estadoActivo], function (err) {
                if (err) {
                    return reject(err);
                }
                resolve({
                    id: this.lastID,
                    correo,
                    nombre,
                    rol,
                    esta_activo: Boolean(estadoActivo)
                });
            });
        });
    },

    obtenerUsuarios() {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT id, correo, nombre, rol, esta_activo
                FROM Usuario
            `;
            db.all(sql, [], (err, filas) => {
                if (err) {
                    return reject(err);
                }
                resolve(filas.map(formatearUsuario));
            });
        });
    },

    obtenerPorCorreo(correo) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT id, correo, nombre, password_hash, rol, esta_activo
                FROM Usuario
                WHERE correo = ?
            `;
            db.get(sql, [correo], (err, fila) => {
                if (err) {
                    return reject(err);
                }
                resolve(formatearUsuario(fila));
            });
        });
    },

    // SCRUM-541: consulta de búsqueda de la cuenta por correo en la tabla Usuario
    obtenerPorCorreoParaLogin(correo) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT id, correo, nombre, password_hash, rol, esta_activo
                FROM Usuario
                WHERE correo = ?
            `;
            db.get(sql, [correo], (err, fila) => {
                if (err) {
                    return reject(err);
                }
                resolve(formatearUsuario(fila));
            });
        });
    },

    obtenerPorId(id) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT id, correo, nombre, rol, esta_activo
                FROM Usuario
                WHERE id = ?
            `;
            db.get(sql, [id], (err, fila) => {
                if (err) {
                    return reject(err);
                }
                resolve(formatearUsuario(fila));
            });
        });
    },

    verificarPermisos(id) {
        return new Promise((resolve, reject) => {
            const sql = `
                SELECT id, rol, esta_activo
                FROM Usuario
                WHERE id = ? AND esta_activo = 1
            `;
            db.get(sql, [id], (err, fila) => {
                if (err) {
                    return reject(err);
                }
                resolve(formatearUsuario(fila));
            });
        });
    }
};

module.exports = usuarioRepository;