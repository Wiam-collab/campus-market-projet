const express = require('express');
const cors = require('cors');
require('dotenv').config();
const db = require('./config/db');
const avatarRoutes = require('./routes/avatar');   // avec les autres require


// Import des routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const favoriteRoutes = require('./routes/favorites');
const reportRoutes = require('./routes/reports');
const adminRoutes = require('./routes/admin');
const userRoutes = require('./routes/users');
const messageRoutes = require('./routes/messages'); // <-- Import Messages

const app = express();

app.use(cors());
app.use(express.json());
app.use('/api/avatar', avatarRoutes);
    
// Branchement des routes
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/users', userRoutes);
app.use('/api/messages', messageRoutes); // <-- Route Messages

// Route de test
app.get('/api/test', (req, res) => {
  res.json({ message: "Le serveur backend Campus Market fonctionne ! 🚀" });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Serveur démarré sur le port ${PORT}`);
});