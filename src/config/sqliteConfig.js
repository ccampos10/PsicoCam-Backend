const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = process.env.SQLITE_DB_PATH || path.resolve(__dirname, '../../psicocam.sqlite');

const db = new sqlite3.Database(DB_PATH, (err) => {
    if (err) {
        console.error('Error al conectar con la base de datos SQLite:', err.message);
    }
});

db.serialize(() => {
    db.run('PRAGMA foreign_keys = ON');
    db.run(`
        CREATE TABLE IF NOT EXISTS Usuario (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            correo VARCHAR(50) UNIQUE NOT NULL,
            nombre VARCHAR(50) NOT NULL,
            password_hash VARCHAR(255) NOT NULL,
            rol VARCHAR(25) NOT NULL CHECK (rol IN ('supervisor', 'administrador')),
            esta_activo BOOLEAN NOT NULL DEFAULT 1
        )
    `);
    // Migración aditiva
    db.run('ALTER TABLE Usuario ADD COLUMN ultimo_acceso TEXT', (error) => {
        if (error && !/duplicate column name: ultimo_acceso/i.test(error.message)) {
            throw error;
        }
    });
    db.run('ALTER TABLE Usuario ADD COLUMN token_version INTEGER NOT NULL DEFAULT 0', (error) => {
        if (error && !/duplicate column name: token_version/i.test(error.message)) {
            throw error;
        }
    });
    db.run(`
        CREATE TABLE IF NOT EXISTS LoginIntento (
            clave TEXT PRIMARY KEY,
            intentos INTEGER NOT NULL DEFAULT 0,
            bloqueado_hasta TEXT,
            actualizado_en TEXT NOT NULL
        )
    `);
    db.run(`
        CREATE TABLE IF NOT EXISTS RestablecimientoPassword (
            usuario_id INTEGER PRIMARY KEY,
            token_hash TEXT UNIQUE NOT NULL,
            expira_en TEXT NOT NULL,
            creado_en TEXT NOT NULL,
            FOREIGN KEY (usuario_id) REFERENCES Usuario(id) ON DELETE CASCADE
        )
    `);
    db.run('DELETE FROM LoginIntento WHERE actualizado_en < ?', [new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()]);
    db.run('DELETE FROM RestablecimientoPassword WHERE expira_en <= ?', [new Date().toISOString()]);
});

module.exports = db;
