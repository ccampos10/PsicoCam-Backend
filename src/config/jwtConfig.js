const LONGITUD_MINIMA_SECRETO = 32;

function validarSecretoJwt(valor) {
    if (typeof valor !== 'string' || valor.trim().length < LONGITUD_MINIMA_SECRETO) {
        throw new Error(`JWT_SECRET es obligatorio y debe tener al menos ${LONGITUD_MINIMA_SECRETO} caracteres.`);
    }
    return valor;
}

module.exports = {
    JWT_SECRET: validarSecretoJwt(process.env.JWT_SECRET),
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h',
    validarSecretoJwt
};
