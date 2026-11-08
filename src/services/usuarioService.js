const bcrypt = require('bcrypt');
const usuarioRepository = require('../repositories/usuarioRepository');

const ROLES_VALIDOS = ['supervisor', 'administrador'];
const SALT_ROUNDS = 10;
const LONGITUD_MINIMA_PASSWORD = 6;

const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CAMPOS_SENSIBLES = ['password', 'password_hash', 'contrasena', 'contrasena_hash', 'token_version'];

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

    const correo = typeof datos.correo === 'string' ? datos.correo.trim().toLowerCase() : datos.correo;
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

    if (password.trim().length < LONGITUD_MINIMA_PASSWORD || Buffer.byteLength(password, 'utf8') > 72) {
        throw new ErrorValidacion(`El campo "password" debe tener al menos ${LONGITUD_MINIMA_PASSWORD} caracteres y máximo 72 bytes.`);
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

    async actualizarUsuario(id, datos, actorId) {
        if (!/^\d+$/.test(String(id)) || !esObjeto(datos)) throw new ErrorValidacion('Solicitud inválida.');
        const actual = await usuarioRepository.obtenerPorId(id);
        if (!actual) throw Object.assign(new Error('Usuario no encontrado.'), { status: 404 });
        const permitidos = ['nombre', 'correo', 'rol', 'esta_activo', 'password'];
        if (!Object.keys(datos).length || Object.keys(datos).some(clave => !permitidos.includes(clave))) throw new ErrorValidacion('Campos de usuario inválidos.');
        const campos = { nombre: actual.nombre, correo: actual.correo, rol: actual.rol, esta_activo: actual.esta_activo ? 1 : 0 };
        if ('nombre' in datos) {
            if (typeof datos.nombre !== 'string' || !datos.nombre.trim() || datos.nombre.trim().length > 50) throw new ErrorValidacion('Ingresa un nombre válido.');
            campos.nombre = datos.nombre.trim();
        }
        if ('correo' in datos) {
            if (typeof datos.correo !== 'string' || datos.correo.trim().length > 50 || !FORMATO_CORREO.test(datos.correo.trim())) throw new ErrorValidacion('Ingresa un correo válido.');
            campos.correo = datos.correo.trim().toLowerCase();
            const duplicado = await usuarioRepository.obtenerPorCorreo(campos.correo);
            if (duplicado && duplicado.id !== actual.id) throw new ErrorDuplicado('Ese correo ya está registrado.');
        }
        if ('rol' in datos) {
            if (!ROLES_VALIDOS.includes(datos.rol)) throw new ErrorValidacion('Rol inválido.');
            campos.rol = datos.rol;
        }
        if ('esta_activo' in datos) {
            if (typeof datos.esta_activo !== 'boolean') throw new ErrorValidacion('Estado inválido.');
            campos.esta_activo = datos.esta_activo ? 1 : 0;
        }
        if (String(id) === String(actorId) && (campos.rol !== actual.rol || !campos.esta_activo)) throw Object.assign(new Error('No puedes bloquear ni cambiar el rol de tu propia cuenta.'), { status: 409 });
        if ('password' in datos) {
            if (typeof datos.password !== 'string' || datos.password.trim().length < 6 || Buffer.byteLength(datos.password, 'utf8') > 72) throw new ErrorValidacion('La contraseña debe tener al menos 6 caracteres y máximo 72 bytes.');
            campos.password_hash = await bcrypt.hash(datos.password, SALT_ROUNDS);
            campos.token_version = Number(actual.token_version ?? 0) + 1;
        }
        try {
            const cambios = await usuarioRepository.actualizarUsuario(id, campos);
            if (!cambios) throw Object.assign(new Error('No se puede quitar el último administrador activo o el usuario ya no existe.'), { status: 409 });
            return sanitizarUsuario(await usuarioRepository.obtenerPorId(id));
        } catch (error) {
            if (error.code === 'SQLITE_CONSTRAINT') throw new ErrorDuplicado('Ese correo ya está registrado.');
            throw error;
        }
    },

    async eliminarUsuario(id, actorId) {
        if (!/^\d+$/.test(String(id))) throw new ErrorValidacion('Usuario inválido.');
        if (String(id) === String(actorId)) throw Object.assign(new Error('No puedes eliminar tu propia cuenta.'), { status: 409 });
        if (!await usuarioRepository.obtenerPorId(id)) throw Object.assign(new Error('Usuario no encontrado.'), { status: 404 });
        const cambios = await usuarioRepository.eliminarUsuario(id);
        if (!cambios) throw Object.assign(new Error('No se puede eliminar el último administrador activo o el usuario ya no existe.'), { status: 409 });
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
