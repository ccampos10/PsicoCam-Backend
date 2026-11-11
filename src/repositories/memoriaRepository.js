const alertas = [
    {
        _id: 'alerta-desarrollo-1',
        numero_BOX: 1,
        tipo_alerta: 'RS',
        nivel_urgencia: 'Rojo',
        fecha_hora_gen: '2026-10-20T10:30:00.000Z',
        clasificacion: '',
        correo_destino: 'admin@psicocam.cl',
        fecha_hora_clas: '',
        conversacion: [],
    },
    {
        _id: 'alerta-desarrollo-2',
        numero_BOX: 2,
        tipo_alerta: 'VD',
        nivel_urgencia: 'Amarillo',
        fecha_hora_gen: '2026-10-20T11:00:00.000Z',
        clasificacion: '',
        correo_destino: 'admin@psicocam.cl',
        fecha_hora_clas: '',
        conversacion: [],
    },
];

const bitacora = [];
let horaOperacion = { hora_inicio: '08:00', hora_termino: '22:00' };
let contactoRespaldo = { correo: 'admin@psicocam.cl' };
let notificacionesCorreo = { modo: 'asignado', incluirAdministradores: false };
let siguienteRegistro = 1;

const memoriaRepository = {
    modelos: {},

    async obtenerAlertas() {
        return alertas;
    },

    async obtenerAlertaPorId(id) {
        return alertas.find((alerta) => String(alerta._id) === String(id)) || null;
    },

    async crearAlerta(datosAlerta) {
        const alerta = { ...datosAlerta, _id: `alerta-desarrollo-${alertas.length + 1}` };
        alertas.push(alerta);
        return alerta;
    },

    async clasificarAlerta(id, clasificacion, fecha_hora_clas = new Date().toISOString(), notasClinicas, evaluadoPor) {
        const alerta = await this.obtenerAlertaPorId(id);
        if (!alerta) return null;
        alerta.clasificacion = clasificacion;
        alerta.fecha_hora_clas = fecha_hora_clas;
        if (notasClinicas !== undefined) alerta.notas_clinicas = notasClinicas;
        if (evaluadoPor !== undefined) alerta.evaluado_por = evaluadoPor;
        return alerta;
    },

    async obtenerBitacora(filtro = {}) {
        return bitacora.filter(registro => Object.entries(filtro).every(([campo,valor]) => String(registro[campo]) === String(valor)));
    },

    async obtenerRegistroBitacoraPorId(id) {
        return bitacora.find((registro) => String(registro._id) === String(id)) || null;
    },

    async crearRegistroBitacora(datosRegistro) {
        const registro = { ...datosRegistro, _id: `bitacora-desarrollo-${siguienteRegistro++}` };
        bitacora.push(registro);
        return registro;
    },

    async obtenerHoraOperacion() {
        return horaOperacion;
    },

    async actualizarHoraOperacion(datos) {
        horaOperacion = { ...horaOperacion, ...datos };
        return horaOperacion;
    },

    async obtenerContactoRespaldo() {
        return contactoRespaldo;
    },

    async actualizarContactoRespaldo(datos) {
        contactoRespaldo = { ...contactoRespaldo, ...datos };
        return contactoRespaldo;
    },

    async obtenerNotificacionesCorreo() {
        return { ...notificacionesCorreo };
    },

    async actualizarNotificacionesCorreo(datos) {
        notificacionesCorreo = { ...datos };
        return { ...notificacionesCorreo };
    },
};

module.exports = memoriaRepository;
