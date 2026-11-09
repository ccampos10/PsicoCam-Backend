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
    registrarUltimoAcceso(id, fecha) {
        return new Promise((resolve, reject) => {
            db.run('UPDATE Usuario SET ultimo_acceso = ? WHERE id = ? AND esta_activo = 1', [fecha, id], function (error) {
                if (error) return reject(error);
                resolve(this.changes);
            });
        });
    },
    obtenerIntentoLogin(clave) {
        return new Promise((resolve, reject) => {
            db.get('SELECT clave, intentos, bloqueado_hasta, actualizado_en FROM LoginIntento WHERE clave = ?', [clave], (error, fila) => {
                if (error) return reject(error);
                resolve(fila || null);
            });
        });
    },
    registrarIntentoFallido(clave, maxIntentos, bloqueoMs, fecha) {
        const bloqueadoHasta = new Date(new Date(fecha).getTime() + bloqueoMs).toISOString();
        return new Promise((resolve, reject) => {
            db.run(`
                INSERT INTO LoginIntento (clave, intentos, bloqueado_hasta, actualizado_en)
                VALUES (?, 1, CASE WHEN 1 >= ? THEN ? ELSE NULL END, ?)
                ON CONFLICT(clave) DO UPDATE SET
                    intentos = LoginIntento.intentos + 1,
                    bloqueado_hasta = CASE WHEN LoginIntento.intentos + 1 >= ? THEN ? ELSE NULL END,
                    actualizado_en = excluded.actualizado_en
            `, [clave, maxIntentos, bloqueadoHasta, fecha, maxIntentos, bloqueadoHasta], (error) => {
                if (error) return reject(error);
                db.get('SELECT clave, intentos, bloqueado_hasta, actualizado_en FROM LoginIntento WHERE clave = ?', [clave], (errorLectura, fila) => {
                    if (errorLectura) return reject(errorLectura);
                    resolve(fila || null);
                });
            });
        });
    },
    limpiarIntentosLogin(clave) {
        return new Promise((resolve, reject) => {
            db.run('DELETE FROM LoginIntento WHERE clave = ?', [clave], function (error) {
                if (error) return reject(error);
                resolve(this.changes);
            });
        });
    },
    incrementarTokenVersion(id) {
        return new Promise((resolve, reject) => {
            db.run('UPDATE Usuario SET token_version = token_version + 1 WHERE id = ? AND esta_activo = 1', [id], function (error) {
                if (error) return reject(error);
                resolve(this.changes);
            });
        });
    },

    actualizarUsuario(id, campos) {
        return new Promise((resolve, reject) => {
            const nombres = Object.keys(campos);
            if (!nombres.length) return resolve(0);
            const sql = `UPDATE Usuario SET ${nombres.map(nombre => nombre + ' = ?').join(', ')}
                WHERE id = ? AND (rol != 'administrador' OR esta_activo = 0
                OR (? = 'administrador' AND ? = 1)
                OR (SELECT COUNT(*) FROM Usuario WHERE rol = 'administrador' AND esta_activo = 1) > 1)`;
            db.run(sql, [...nombres.map(nombre => campos[nombre]), id, campos.rol, campos.esta_activo], function (error) {
                if (error) return reject(error);
                resolve(this.changes);
            });
        });
    },

    eliminarUsuario(id) {
        return new Promise((resolve, reject) => {
            db.run(`DELETE FROM Usuario WHERE id = ? AND (rol != 'administrador' OR esta_activo = 0
                OR (SELECT COUNT(*) FROM Usuario WHERE rol = 'administrador' AND esta_activo = 1) > 1)`, [id], function (error) {
                if (error) return reject(error);
                resolve(this.changes);
            });
        });
    },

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
                SELECT id, correo, nombre, rol, esta_activo, ultimo_acceso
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
                WHERE correo = ? COLLATE NOCASE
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
                SELECT id, correo, nombre, password_hash, rol, esta_activo, token_version
                FROM Usuario
                WHERE correo = ? COLLATE NOCASE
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
                SELECT id, correo, nombre, rol, esta_activo, ultimo_acceso, token_version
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
