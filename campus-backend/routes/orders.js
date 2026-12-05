const express = require('express');
const router = express.Router();
const db = require('../config/db');

const STATUSES = ['en_attente', 'acceptee', 'livree', 'terminee', 'annulee'];

// Statut de l'annonce selon le statut de la commande
const PRODUCT_STATUS_BY_ORDER = {
  en_attente: 'reserve',
  acceptee: 'reserve',
  livree: 'reserve',
  terminee: 'vendu',
  annulee: 'disponible',
};

// ==========================================
// CRÉER UNE DEMANDE D'ACHAT
// ==========================================
router.post('/', async (req, res) => {
  try {
    const { product_id, buyer_id } = req.body;

    const [products] = await db.query('SELECT id, seller_id, status FROM products WHERE id = ?', [product_id]);
    if (products.length === 0) {
      return res.status(404).json({ message: "Annonce introuvable." });
    }

    const product = products[0];

    if (Number(buyer_id) === Number(product.seller_id)) {
      return res.status(400).json({ message: "Vous ne pouvez pas acheter votre propre article." });
    }
    if (product.status !== 'disponible') {
      return res.status(400).json({ message: "Cet article n'est plus disponible." });
    }

    const [result] = await db.query(
      'INSERT INTO orders (product_id, buyer_id, seller_id) VALUES (?, ?, ?)',
      [product_id, buyer_id, product.seller_id]
    );

    await db.query("UPDATE products SET status = 'reserve' WHERE id = ?", [product_id]);

    res.status(201).json({
      message: "Demande d'achat envoyée au vendeur !",
      orderId: result.insertId,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la demande d'achat." });
  }
});

// ==========================================
// COMMANDES REÇUES PAR UN VENDEUR
// ==========================================
router.get('/seller/:id', async (req, res) => {
  try {
    const [orders] = await db.query(`
      SELECT o.*, p.title, p.price, p.image_url, u.name AS buyer_name
      FROM orders o
      JOIN products p ON o.product_id = p.id
      JOIN users u ON o.buyer_id = u.id
      WHERE o.seller_id = ?
      ORDER BY o.created_at DESC
    `, [req.params.id]);
    res.json(orders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la récupération des commandes." });
  }
});

// ==========================================
// COMMANDES D'UN ACHETEUR
// ==========================================
router.get('/buyer/:id', async (req, res) => {
  try {
    const [orders] = await db.query(`
      SELECT o.*, p.title, p.price, p.image_url, u.name AS seller_name
      FROM orders o
      JOIN products p ON o.product_id = p.id
      JOIN users u ON o.seller_id = u.id
      WHERE o.buyer_id = ?
      ORDER BY o.created_at DESC
    `, [req.params.id]);
    res.json(orders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la récupération de vos commandes." });
  }
});

// ==========================================
// CHANGER LE STATUT D'UNE COMMANDE
// ==========================================
router.put('/:id', async (req, res) => {
  try {
    const { status } = req.body;

    if (!STATUSES.includes(status)) {
      return res.status(400).json({ message: "Statut invalide." });
    }

    const [orders] = await db.query('SELECT id, product_id FROM orders WHERE id = ?', [req.params.id]);
    if (orders.length === 0) {
      return res.status(404).json({ message: "Commande introuvable." });
    }

    await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    await db.query('UPDATE products SET status = ? WHERE id = ?', [
      PRODUCT_STATUS_BY_ORDER[status],
      orders[0].product_id,
    ]);

    res.json({ message: "Statut de la commande mis à jour." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la mise à jour de la commande." });
  }
});

module.exports = router;