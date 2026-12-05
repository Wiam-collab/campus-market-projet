const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Créer un signalement
router.post('/', async (req, res) => {
  try {
    const { product_id, reporter_id, reason } = req.body;
    await db.query('INSERT INTO reports (product_id, reporter_id, reason) VALUES (?, ?, ?)', [product_id, reporter_id, reason]);
    res.status(201).json({ message: "Signalement envoyé." });
  } catch (error) {
    res.status(500).json({ message: "Erreur" });
  }
});

// Récupérer tous les signalements (Admin)
router.get('/', async (req, res) => {
  try {
    const [reports] = await db.query(`
      SELECT r.*, p.title as product_title, u.name as reporter_name 
      FROM reports r
      JOIN products p ON r.product_id = p.id
      JOIN users u ON r.reporter_id = u.id
      ORDER BY r.created_at DESC
    `);
    res.json(reports);
  } catch (error) {
    res.status(500).json({ message: "Erreur" });
  }
});

module.exports = router;