const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Un contact par id (pour ouvrir un chat vide depuis une annonce)
router.get('/contact/:id', async (req, res) => {
  try {
    const [user] = await db.query('SELECT id, name, campus, avatar_url FROM users WHERE id = ?', [req.params.id]);
    if (user.length === 0) return res.status(404).json({ message: "Utilisateur introuvable" });
    res.json(user[0]);
  } catch (error) {
    res.status(500).json({ message: "Erreur" });
  }
});

// Contacts avec qui on a déjà discuté
router.get('/contacts/:userId', async (req, res) => {
  try {
    const uid = req.params.userId;
    const [contacts] = await db.query(`
      SELECT u.id, u.name, u.campus, u.avatar_url,
        (SELECT content FROM messages
          WHERE (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id)
          ORDER BY created_at DESC LIMIT 1) AS last_message,
        (SELECT created_at FROM messages
          WHERE (sender_id = u.id AND receiver_id = ?) OR (sender_id = ? AND receiver_id = u.id)
          ORDER BY created_at DESC LIMIT 1) AS last_message_time
      FROM users u
      WHERE u.id <> ?
        AND EXISTS (
          SELECT 1 FROM messages m
          WHERE (m.sender_id = u.id AND m.receiver_id = ?) OR (m.sender_id = ? AND m.receiver_id = u.id)
        )
      ORDER BY last_message_time DESC
    `, [uid, uid, uid, uid, uid, uid, uid]);

    res.json(contacts);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la récupération des contacts." });
  }
});

// Conversation entre 2 utilisateurs
router.get('/:userId/:contactId', async (req, res) => {
  try {
    const [messages] = await db.query(`
      SELECT * FROM messages
      WHERE (sender_id = ? AND receiver_id = ?)
         OR (sender_id = ? AND receiver_id = ?)
      ORDER BY created_at ASC
    `, [req.params.userId, req.params.contactId, req.params.contactId, req.params.userId]);

    res.json(messages);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la récupération des messages." });
  }
});

// Envoyer un message
router.post('/', async (req, res) => {
  try {
    const { sender_id, receiver_id, content } = req.body;

    const [result] = await db.query(
      'INSERT INTO messages (sender_id, receiver_id, content) VALUES (?, ?, ?)',
      [sender_id, receiver_id, content]
    );

    const [newMessage] = await db.query('SELECT * FROM messages WHERE id = ?', [result.insertId]);
    res.status(201).json(newMessage[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de l'envoi du message." });
  }
});

module.exports = router;