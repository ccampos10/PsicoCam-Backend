const express = require('express');
const alertaRoutes = require('./src/routes/alertaRoutes');
const bitacoraRoutes = require('./src/routes/bitacoraRoutes');
const { conectarMongo } = require('./src/config/mongo');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.get('/', (req, res) => {
    res.send('Servidor Backend Web inicializado');
});

app.use('/api', alertaRoutes);
app.use('/api', bitacoraRoutes);

async function iniciarServidor() {
  await conectarMongo();
  app.listen(PORT, () => {
    console.log(`Servidor ejecutándose en http://localhost:${PORT}`);
  });
}

iniciarServidor();