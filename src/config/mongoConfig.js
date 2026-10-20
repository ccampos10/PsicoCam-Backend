const mongoose = require('mongoose');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/psicocam';

const conectarMongoDB = async () => {
    try {
        await mongoose.connect(MONGO_URI);
        console.log('Conexión exitosa a MongoDB');
    } catch (error) {
        console.error('Error al conectar con MongoDB:', error.message);
        throw error;
    }
};

module.exports = {
    mongoose,
    conectarMongoDB,
    MONGO_URI
};