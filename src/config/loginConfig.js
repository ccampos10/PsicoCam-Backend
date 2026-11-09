const numeroPositivo = (valor, defecto) => {
    const numero = Number(valor);
    return Number.isFinite(numero) && numero > 0 ? numero : defecto;
};

module.exports = {
    RATE_WINDOW_MS: numeroPositivo(process.env.LOGIN_RATE_WINDOW_MS, 60 * 1000),
    RATE_MAX: numeroPositivo(process.env.LOGIN_RATE_MAX, 10),
    MAX_INTENTOS: numeroPositivo(process.env.LOGIN_MAX_INTENTOS, 10),
    BLOQUEO_MS: numeroPositivo(process.env.LOGIN_BLOQUEO_MS, 15 * 60 * 1000),
    VENTANA_MS: numeroPositivo(process.env.LOGIN_VENTANA_MS, 15 * 60 * 1000),
};
