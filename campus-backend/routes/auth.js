const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

// INSCRIPTION
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, campus } = req.body;
    const [existingUser] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (existingUser.length > 0) return res.status(400).json({ message: "Cet email est déjà utilisé." });

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const [result] = await db.query(
      'INSERT INTO users (name, email, password, campus) VALUES (?, ?, ?, ?)',
      [name, email, hashedPassword, campus]
    );

    const token = jwt.sign({ id: result.insertId, role: 'etudiant' }, process.env.JWT_SECRET, { expiresIn: '1d' });

    res.status(201).json({
      message: "Compte créé avec succès !",
      token,
      user: { id: result.insertId, name, email, campus, role: 'etudiant', avatar_url: null }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur serveur lors de l'inscription." });
  }
});

// CONNEXION
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    const [users] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    if (users.length === 0) return res.status(400).json({ message: "Email ou mot de passe incorrect." });

    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ message: "Email ou mot de passe incorrect." });

    if (user.status === 'bloque') {
      return res.status(403).json({ message: "Votre compte a été bloqué. Contactez un administrateur." });
    }

    const token = jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, { expiresIn: '1d' });

    res.json({
      message: "Connexion réussie !",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        campus: user.campus,
        role: user.role,
        avatar_url: user.avatar_url || null
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur serveur lors de la connexion." });
  }
});

module.exports = router;