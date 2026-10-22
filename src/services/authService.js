const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const usuarioRepository = require('../repositories/usuarioRepository');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/jwtConfig');

const SALT_ROUNDS = 10;
const FORMATO_CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const HASH_SENUelo = bcrypt.hashSync('psicocam_sin_usuario', SALT_ROUNDS);

class ErrorValidacion extends Error {
    constructor(mensaje) {
        super(mensaje);
        this.name = 'ErrorValidacion';
        this.status = 400;
    }
}

const esObjeto = (valor) => typeof valor === 'object' && valor !== null && !Array.isArray(valor);
const normalizarTexto = (valor) => (typeof valor === 'string' ? valor.trim() : valor);

const sanitizarUsuario = (usuario) => {
    if (!usuario) return null;

    return Object.keys(usuario)
        .filter((campo) => campo !== 'password_hash')
        .reduce((salida, campo) => {
            salida[campo] = usuario[campo];
            return salida;
        }, {});
};

const mensajeCredencialesInvalidas = 'Credenciales inválidas. Verifique su correo y contraseña.';

// SCRUM-542: librería criptográfica para contrastar contraseña
// SCRUM-543: ensamblar y devolver el JWT al cliente tras validar la sesión
const authService = {
    ErrorValidacion,

    async iniciarSesion(datos) {
        if (!esObjeto(datos)) {
            throw new ErrorValidacion('El cuerpo de la petición debe ser un JSON con las credenciales.');
        }

        const correo = normalizarTexto(datos.correo);
        const password = datos.password !== undefined ? datos.password : datos.contrasena;

        if (!correo) {
            throw new ErrorValidacion('El campo "correo" es obligatorio.');
        }

        if (!FORMATO_CORREO.test(correo)) {
            throw new ErrorValidacion('El campo "correo" no tiene un formato válido.');
        }

        if (typeof password !== 'string' || !password.trim()) {
            throw new ErrorValidacion('El campo "password" es obligatorio.');
        }

        const usuario = await usuarioRepository.obtenerPorCorreoParaLogin(correo);

        let esValido = false;
        if (usuario && usuario.esta_activo) {
            esValido = await bcrypt.compare(password, usuario.password_hash);
        } else {
            await bcrypt.compare(password, HASH_SENUelo);
        }

        if (!esValido) {
            const error = new Error(mensajeCredencialesInvalidas);
            error.name = 'ErrorAutenticacion';
            error.status = 401;
            throw error;
        }

        const payload = {
            id: usuario.id,
            correo: usuario.correo,
            nombre: usuario.nombre,
            rol: usuario.rol,
            sub: usuario.id
        };

        const token = jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

        const ultimoAcceso = new Date().toISOString();
        if (!await usuarioRepository.registrarUltimoAcceso(usuario.id, ultimoAcceso)) {
            const error = new Error(mensajeCredencialesInvalidas);
            error.status = 401;
            throw error;
        }
        usuario.ultimo_acceso = ultimoAcceso;

        const expiresIn = JWT_EXPIRES_IN;

        return {
            token,
            token_type: 'Bearer',
            expires_in: expiresIn,
            usuario: sanitizarUsuario(usuario)
        };
    }
};

module.exports = authService;
