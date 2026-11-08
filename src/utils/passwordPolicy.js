const LONGITUD_MINIMA = 8;
const LONGITUD_MAXIMA_BYTES = 72;

const MENSAJE_PASSWORD = `La contraseña debe tener al menos ${LONGITUD_MINIMA} caracteres e incluir una letra y un número.`;

const esPasswordValida = (password) => {
    if (typeof password !== 'string') return false;
    const valor = password.trim();
    return valor.length >= LONGITUD_MINIMA &&
        Buffer.byteLength(password, 'utf8') <= LONGITUD_MAXIMA_BYTES &&
        /[A-Za-z]/.test(valor) &&
        /\d/.test(valor);
};

module.exports = { LONGITUD_MINIMA, LONGITUD_MAXIMA_BYTES, MENSAJE_PASSWORD, esPasswordValida };
