const nodemailer = require('nodemailer');

const escaparHtml = (valor) => String(valor).replace(/[&<>"']/g, (caracter) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[caracter]));

const configuracionSmtp = () => {
    const host = process.env.SMTP_HOST?.trim();
    const user = process.env.SMTP_USER?.trim();
    const password = process.env.SMTP_PASSWORD;
    const port = Number(process.env.SMTP_PORT || 587);
    if (!host || !user || !password || !Number.isInteger(port) || port < 1 || port > 65535) {
        throw new Error('La configuracion SMTP esta incompleta.');
    }
    return {
        host,
        port,
        secure: process.env.SMTP_SECURE === 'true' || port === 465,
        auth: { user, pass: password },
        tls: { minVersion: 'TLSv1.2' }
    };
};

const correoService = {
    async enviarRestablecimiento({ correo, nombre, enlace, minutosVigencia }) {
        const transporte = nodemailer.createTransport(configuracionSmtp());
        const nombreRemitente = process.env.SMTP_FROM_NAME?.trim() || 'PsicoCam';
        const direccionRemitente = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim();
        const nombreSeguro = escaparHtml(nombre || 'usuario');
        const enlaceSeguro = escaparHtml(enlace);
        const asunto = 'Restablecimiento de contraseña - PsicoCam';
        const descripcion = `Recibimos una solicitud para restablecer la contraseña de tu cuenta PsicoCam. Este enlace vence en ${minutosVigencia} minutos y solo puede utilizarse una vez.`;

        await transporte.sendMail({
            from: { name: nombreRemitente, address: direccionRemitente },
            to: correo,
            subject: asunto,
            text: `Hola ${nombre || 'usuario'},\n\n${descripcion}\n\nRestablecer contraseña: ${enlace}\n\nSi no realizaste esta solicitud, ignora este mensaje. Tu contraseña no cambiará.`,
            html: `<p>Hola ${nombreSeguro},</p><p>${escaparHtml(descripcion)}</p><p><a href="${enlaceSeguro}">Restablecer contraseña</a></p><p>Si no realizaste esta solicitud, ignora este mensaje. Tu contraseña no cambiará.</p>`
        });
    }
};

module.exports = correoService;
