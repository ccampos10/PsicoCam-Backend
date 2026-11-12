const { mongoose } = require('../config/mongoConfig');
const { Schema } = mongoose;

const ConversacionSchema = new Schema(
    {
        persona: { type: String, required: true },
        frase: { type: String, required: true },
        detectado: { type: Boolean, required: true }
    },
    { _id: false }
);

const HoraOperacionSchema = new Schema(
    {
        hora_inicio: { type: String, required: true },
        hora_termino: { type: String, required: true }
    },
    { collection: 'hora_operacion', versionKey: false }
);

const ContactoRespaldoSchema = new Schema(
    {
        correo: { type: String, required: true }
    },
    { collection: 'contacto_respaldo', versionKey: false }
);

const NotificacionesCorreoSchema = new Schema({
    modo: { type: String, enum: ['asignado', 'todos'], required: true },
    incluirAdministradores: { type: Boolean, required: true }
}, { collection: 'notificaciones_correo', versionKey: false });

const AlertaSchema = new Schema(
    {
        numero_BOX: {
            type: Number,
            required: true,
            validate: {
                validator: Number.isInteger,
                message: 'numero_BOX debe ser un número entero'
            }
        },
        tipo_alerta: {
            type: String,
            required: true,
            enum: ['RS', 'VD']
        },
        nivel_urgencia: {
            type: String,
            required: true,
            enum: ['Rojo', 'Amarillo', 'verde', 'Verde']
        },
        fecha_hora_gen: { type: String, required: true },
        clasificacion: {
            type: String,
            enum: ['Positiva', 'negativa', 'Negativa', ''],
            default: ''
        },
        correo_destino: { type: String, required: true },
        fecha_hora_clas: { type: String, default: '' },
        evaluado_por: { type: String, default: '' },
        notas_clinicas: { type: String, default: '', maxlength: 5000 },
        conversacion: {
            type: [ConversacionSchema],
            default: []
        }
    },
    { collection: 'alertas', versionKey: false }
);

const BitacoraSchema = new Schema(
    {
        fecha_hora: { type: String, required: true },
        usuario: { type: String, required: true },
        clasificacion: {
            type: String,
            required: true,
            enum: ['Información', 'Informacion', 'advertencia', 'Advertencia', 'grave', 'Grave']
        },
        accion: { type: String, required: true },
        tipo_evento: { type: String, default: '' },
        resultado: { type: String, default: '' },
        detalle: { type: String, required: true },
        alerta: {
            type: Schema.Types.ObjectId,
            ref: 'Alertas',
            default: null
        }
    },
    { collection: 'bitacora', versionKey: false }
);

const HoraOperacion = mongoose.models.HoraOperacion || mongoose.model('HoraOperacion', HoraOperacionSchema);
const ContactoRespaldo = mongoose.models.ContactoRespaldo || mongoose.model('ContactoRespaldo', ContactoRespaldoSchema);
const NotificacionesCorreo = mongoose.models.NotificacionesCorreo || mongoose.model('NotificacionesCorreo', NotificacionesCorreoSchema);
const Alertas = mongoose.models.Alertas || mongoose.model('Alertas', AlertaSchema);
const Bitacora = mongoose.models.Bitacora || mongoose.model('Bitacora', BitacoraSchema);

const mongoRepository = {
    modelos: {
        Alertas,
        Bitacora,
        HoraOperacion,
        ContactoRespaldo
    },

    async obtenerAlertas(filtro = {}) {
        return await Alertas.find(filtro).lean();
    },

    async obtenerAlertaPorId(id) {
        return await Alertas.findById(id).lean();
    },

    async crearAlerta(datosAlerta) {
        const nuevaAlerta = new Alertas(datosAlerta);
        return await nuevaAlerta.save();
    },

    async clasificarAlerta(id, clasificacion, fecha_hora_clas = new Date().toISOString(), notasClinicas, evaluadoPor) {
        return await Alertas.findByIdAndUpdate(
            id,
            { $set: { clasificacion, fecha_hora_clas, ...(notasClinicas !== undefined && { notas_clinicas: notasClinicas }), ...(evaluadoPor !== undefined && { evaluado_por: evaluadoPor }) } },
            { returnDocument: 'after', runValidators: true }
        ).lean();
    },

    async obtenerBitacora(filtro = {}) {
        return await Bitacora.find(filtro).lean();
    },

    async obtenerRegistroBitacoraPorId(id) {
        return await Bitacora.findById(id).lean();
    },

    async crearRegistroBitacora(datosRegistro) {
        const nuevoRegistro = new Bitacora(datosRegistro);
        return await nuevoRegistro.save();
    },

    async obtenerHoraOperacion() {
        return await HoraOperacion.findOne().lean();
    },

    async actualizarHoraOperacion({ hora_inicio, hora_termino }) {
        return await HoraOperacion.findOneAndUpdate(
            {},
            { hora_inicio, hora_termino },
            { new: true, upsert: true, runValidators: true }
        ).lean();
    },

    async obtenerContactoRespaldo() {
        return await ContactoRespaldo.findOne().lean();
    },

    async actualizarContactoRespaldo({ correo }) {
        return await ContactoRespaldo.findOneAndUpdate(
            {},
            { correo },
            { new: true, upsert: true, runValidators: true }
        ).lean();
    },

    async obtenerNotificacionesCorreo() {
        return await NotificacionesCorreo.findOne().lean() || { modo: 'asignado', incluirAdministradores: false };
    },

    async actualizarNotificacionesCorreo(datos) {
        return await NotificacionesCorreo.findOneAndUpdate({}, { $set: datos }, { new: true, upsert: true, runValidators: true }).lean();
    }
};

module.exports = mongoRepository;
