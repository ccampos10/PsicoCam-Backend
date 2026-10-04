const bcrypt = require('bcrypt');
const usuarioRepository = require('../repositories/usuarioRepository');

const ROLES_VALIDOS = ['supervisor', 'administrador'];
const SALT_ROUNDS = 10;
const LONGITUD_MINIMA_PASSWORD = 6;

const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CAMPOS_SENSIBLES = ['password', 'password_hash', 'contrasena', 'contrasena_hash'];

class ErrorValidacion extends Error {
    constructor(mensaje) {
        super(mensaje);
        this.name = 'ErrorValidacion';
        this.status = 400;
    }
}

class ErrorDuplicado extends Error {
    constructor(mensaje) {
        super(mensaje);
        this.name = 'ErrorDuplicado';
        this.status = 409;
    }
}

const esObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);

// Elimina cualquier hash o credencial antes de armar la respuesta
const sanitizarUsuario = (usuario) => {
    if (!usuario) return null;

    return Object.keys(usuario)
        .filter((campo) => !CAMPOS_SENSIBLES.includes(campo))
        .reduce((salida, campo) => {
            salida[campo] = usuario[campo];
            return salida;
        }, {});
};

const normalizarTexto = (valor) => (typeof valor === 'string' ? valor.trim() : valor);

const validarPayloadCrearUsuario = (datos) => {
    if (!esObjeto(datos)) {
        throw new ErrorValidacion('El cuerpo de la petición debe ser un JSON con los datos del usuario.');
    }

    const correo = normalizarTexto(datos.correo);
    const nombre = normalizarTexto(datos.nombre);
    const password = datos.password;

    if (!correo) {
        throw new ErrorValidacion('El campo "correo" es obligatorio.');
    }

    if (!FORMATO_CORREO.test(correo)) {
        throw new ErrorValidacion('El campo "correo" no tiene un formato válido.');
    }

    if (!nombre) {
        throw new ErrorValidacion('El campo "nombre" es obligatorio.');
    }

    if (typeof password !== 'string' || !password.trim()) {
        throw new ErrorValidacion('El campo "password" es obligatorio.');
    }

    if (password.length < LONGITUD_MINIMA_PASSWORD) {
        throw new ErrorValidacion(`El campo "password" debe tener al menos ${LONGITUD_MINIMA_PASSWORD} caracteres.`);
    }

    const rol = datos.rol === undefined || datos.rol === null || datos.rol === ''
        ? 'supervisor'
        : normalizarTexto(datos.rol);

    if (!ROLES_VALIDOS.includes(rol)) {
        throw new ErrorValidacion(`Rol inválido. Los roles permitidos son: ${ROLES_VALIDOS.join(', ')}`);
    }

    const esta_activo = datos.esta_activo === undefined || datos.esta_activo === null
        ? true
        : Boolean(datos.esta_activo);

    return { correo, nombre, password, rol, esta_activo };
};

const usuarioService = {
    ErrorValidacion,
    ErrorDuplicado,

    async listarUsuarios() {
        const usuarios = await usuarioRepository.obtenerUsuarios();
        return usuarios.map(sanitizarUsuario);
    },

    async registrarUsuario(datos) {
        const { correo, nombre, password, rol, esta_activo } = validarPayloadCrearUsuario(datos);

        const existente = await usuarioRepository.obtenerPorCorreo(correo);
        if (existente) {
            throw new ErrorDuplicado(`Ya existe un usuario registrado con el correo ${correo}.`);
        }

        const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

        try {
            const creado = await usuarioRepository.crearUsuario({ correo, nombre, password_hash, rol, esta_activo });
            return sanitizarUsuario(creado);
        } catch (error) {
            if (error.code === 'SQLITE_CONSTRAINT' || /UNIQUE constraint failed/i.test(error.message || '')) {
                throw new ErrorDuplicado(`Ya existe un usuario registrado con el correo ${correo}.`);
            }
            throw error;
        }
    }
};

module.exports = usuarioService;