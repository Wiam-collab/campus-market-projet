const express = require('express');
const cors = require('cors');
require('dotenv').config();
const db = require('./config/db');

const app = express();

app.use(cors({ origin: process.env.FRONTEND_URL || true }));
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/favorites', require('./routes/favorites'));
app.use('/api/reports', require('./routes/reports'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/users', require('./routes/users'));
app.use('/api/messages', require('./routes/messages'));

// Diagnostic : affiche la vraie erreur de base de données
app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    const [tables] = await db.query('SHOW TABLES');
    res.json({ ok: true, tables: tables.map((t) => Object.values(t)[0]) });
  } catch (error) {
    res.status(500).json({ ok: false, code: error.code, message: error.message });
  }
});

app.get('/', (req, res) => res.json({ message: 'API Campus Market en ligne' }));

// Vercel utilise l'export, pas app.listen
if (!process.env.VERCEL) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => console.log(`✅ Serveur démarré sur le port ${PORT}`));
}

module.exports = app;