const express = require('express');
const router = express.Router();
const db = require('../config/db');

// Ids des produits favoris d'un utilisateur (pour colorer les cœurs)
router.get('/ids/:userId', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT product_id FROM favorites WHERE user_id = ?', [req.params.userId]);
    res.json(rows.map(r => r.product_id));
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur" });
  }
});

// Ajouter aux favoris
router.post('/', async (req, res) => {
  try {
    const { user_id, product_id } = req.body;
    await db.query('INSERT IGNORE INTO favorites (user_id, product_id) VALUES (?, ?)', [user_id, product_id]);
    res.status(201).json({ message: "Ajouté aux favoris !" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur" });
  }
});

// Retirer des favoris
router.delete('/:userId/:productId', async (req, res) => {
  try {
    await db.query('DELETE FROM favorites WHERE user_id = ? AND product_id = ?', [req.params.userId, req.params.productId]);
    res.json({ message: "Retiré des favoris." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur" });
  }
});

// Liste complète des favoris d'un utilisateur
router.get('/:userId', async (req, res) => {
  try {
    const [favorites] = await db.query(`
      SELECT p.*, u.name as seller_name
      FROM favorites f
      JOIN products p ON f.product_id = p.id
      JOIN users u ON p.seller_id = u.id
      WHERE f.user_id = ?
      ORDER BY f.created_at DESC
    `, [req.params.userId]);
    res.json(favorites);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur" });
  }
});

module.exports = router;