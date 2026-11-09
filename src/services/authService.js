const bcrypt = require('bcrypt');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const usuarioRepository = require('../repositories/usuarioRepository');
const { JWT_SECRET, JWT_EXPIRES_IN } = require('../config/jwtConfig');
const { MAX_INTENTOS, BLOQUEO_MS, VENTANA_MS } = require('../config/loginConfig');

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
        .filter((campo) => campo !== 'password_hash' && campo !== 'token_version')
        .reduce((salida, campo) => {
            salida[campo] = usuario[campo];
            return salida;
        }, {});
};

const mensajeCredencialesInvalidas = 'Credenciales inválidas. Verifique su correo y contraseña.';
const mensajeDemasiadosIntentos = 'Demasiados intentos de inicio de sesión. Intente nuevamente más tarde.';

const errorDemasiadosIntentos = (segundos) => {
    const error = new Error(mensajeDemasiadosIntentos);
    error.name = 'ErrorAutenticacion';
    error.status = 429;
    error.retryAfter = segundos;
    return error;
};

const claveIntento = (correo, ip) => crypto
    .createHash('sha256')
    .update(`${correo.trim().toLowerCase()}|${ip || 'sin-ip'}`)
    .digest('hex');

// SCRUM-542: librería criptográfica para contrastar contraseña
// SCRUM-543: ensamblar y devolver el JWT al cliente tras validar la sesión
const authService = {
    ErrorValidacion,

    async cerrarSesion(id) {
        const cambios = await usuarioRepository.incrementarTokenVersion(id);
        if (!cambios) {
            const error = new Error('La cuenta no existe o está desactivada.');
            error.status = 401;
            throw error;
        }
    },

    async iniciarSesion(datos, ip) {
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

        const clave = claveIntento(correo, ip);
        const ahora = Date.now();
        const intento = await usuarioRepository.obtenerIntentoLogin(clave);

        if (intento) {
            const bloqueadoHasta = intento.bloqueado_hasta ? Date.parse(intento.bloqueado_hasta) : 0;
            if (bloqueadoHasta > ahora) {
                throw errorDemasiadosIntentos(Math.max(1, Math.ceil((bloqueadoHasta - ahora) / 1000)));
            }
            const ultimoIntento = Date.parse(intento.actualizado_en) || 0;
            if (bloqueadoHasta || ahora - ultimoIntento > VENTANA_MS) {
                await usuarioRepository.limpiarIntentosLogin(clave);
            }
        }

        const usuario = await usuarioRepository.obtenerPorCorreoParaLogin(correo);

        let esValido = false;
        if (usuario && usuario.esta_activo) {
            esValido = await bcrypt.compare(password, usuario.password_hash);
        } else {
            await bcrypt.compare(password, HASH_SENUelo);
        }

        if (!esValido) {
            const registro = await usuarioRepository.registrarIntentoFallido(
                clave, MAX_INTENTOS, BLOQUEO_MS, new Date().toISOString()
            );
            const bloqueadoHasta = registro?.bloqueado_hasta ? Date.parse(registro.bloqueado_hasta) : 0;
            if (bloqueadoHasta > Date.now()) {
                throw errorDemasiadosIntentos(Math.max(1, Math.ceil((bloqueadoHasta - Date.now()) / 1000)));
            }
            const error = new Error(mensajeCredencialesInvalidas);
            error.name = 'ErrorAutenticacion';
            error.status = 401;
            throw error;
        }

        await usuarioRepository.limpiarIntentosLogin(clave);

        const payload = {
            id: usuario.id,
            correo: usuario.correo,
            nombre: usuario.nombre,
            rol: usuario.rol,
            sub: usuario.id,
            tv: usuario.token_version ?? 0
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
