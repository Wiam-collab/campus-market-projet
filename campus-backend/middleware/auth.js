const jwt = require('jsonwebtoken');
const db = require('../config/db');

// Vérifie que la requête contient un token JWT valide
const verifyToken = (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: "Authentification requise." });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch (error) {
    return res.status(401).json({ message: "Session expirée. Reconnectez-vous." });
  }
};

// Vérifie dans la base que l'utilisateur est bien admin et non bloqué
const isAdmin = async (req, res, next) => {
  try {
    const [rows] = await db.query('SELECT role, status FROM users WHERE id = ?', [req.user.id]);

    if (rows.length === 0 || rows[0].role !== 'admin' || rows[0].status === 'bloque') {
      return res.status(403).json({ message: "Accès réservé aux administrateurs." });
    }
    next();
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur serveur." });
  }
};

module.exports = { verifyToken, isAdmin };