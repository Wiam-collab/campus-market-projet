const express = require('express');
const router = express.Router();
const db = require('../config/db');
const cloudinary = require('../config/cloudinary');
const { verifyToken, isAdmin } = require('../middleware/auth');

router.use(verifyToken, isAdmin);

// STATISTIQUES
router.get('/stats', async (req, res) => {
  try {
    const [[stats]] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM users) AS users,
        (SELECT COUNT(*) FROM users WHERE status = 'bloque') AS blocked_users,
        (SELECT COUNT(*) FROM products) AS products,
        (SELECT COUNT(*) FROM products WHERE status = 'disponible') AS products_available,
        (SELECT COUNT(*) FROM products WHERE status = 'vendu') AS products_sold,
        (SELECT COUNT(*) FROM orders) AS orders,
        (SELECT COUNT(*) FROM orders WHERE status = 'en_attente') AS orders_pending,
        (SELECT COUNT(*) FROM reports WHERE status = 'en_attente') AS reports_pending,
        (SELECT COALESCE(SUM(p.price), 0) FROM orders o JOIN products p ON o.product_id = p.id WHERE o.status = 'terminee') AS sales_volume
    `);
    res.json(stats);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors du chargement des statistiques." });
  }
});

// SIGNALEMENTS
router.get('/reports', async (req, res) => {
  try {
    const [reports] = await db.query(`
      SELECT r.id, r.reason, r.status, r.created_at, r.product_id,
             p.title AS product_title, p.image_url AS product_image, p.price AS product_price,
             rep.name AS reporter_name,
             s.id AS seller_id, s.name AS seller_name
      FROM reports r
      JOIN products p ON r.product_id = p.id
      JOIN users rep ON r.reporter_id = rep.id
      JOIN users s ON p.seller_id = s.id
      ORDER BY (r.status = 'en_attente') DESC, r.created_at DESC
    `);
    res.json(reports);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la récupération des signalements." });
  }
});

router.put('/reports/:id', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['en_attente', 'traite', 'rejete'].includes(status)) {
      return res.status(400).json({ message: "Statut invalide." });
    }
    await db.query('UPDATE reports SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: "Signalement mis à jour." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la mise à jour." });
  }
});

// UTILISATEURS (avec photo de profil)
router.get('/users', async (req, res) => {
  try {
    const [users] = await db.query(`
      SELECT u.id, u.name, u.email, u.campus, u.role, u.status, u.avatar_url, u.created_at,
        (SELECT COUNT(*) FROM products WHERE seller_id = u.id) AS products_count,
        (SELECT COUNT(*) FROM reports r JOIN products p ON r.product_id = p.id WHERE p.seller_id = u.id) AS reports_count
      FROM users u
      ORDER BY u.created_at DESC
    `);
    res.json(users);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la récupération des utilisateurs." });
  }
});

router.put('/users/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['actif', 'bloque'].includes(status)) {
      return res.status(400).json({ message: "Statut invalide." });
    }

    const [rows] = await db.query('SELECT id, role FROM users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: "Utilisateur introuvable." });
    if (rows[0].role === 'admin') return res.status(400).json({ message: "Un administrateur ne peut pas être bloqué." });
    if (rows[0].id === req.user.id) return res.status(400).json({ message: "Vous ne pouvez pas vous bloquer vous-même." });

    await db.query('UPDATE users SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: status === 'bloque' ? "Utilisateur bloqué." : "Utilisateur débloqué." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la mise à jour." });
  }
});

// ANNONCES
router.get('/products', async (req, res) => {
  try {
    const [products] = await db.query(`
      SELECT p.id, p.title, p.price, p.category, p.campus, p.status, p.image_url, p.created_at,
             u.id AS seller_id, u.name AS seller_name
      FROM products p
      JOIN users u ON p.seller_id = u.id
      ORDER BY p.created_at DESC
    `);
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la récupération des annonces." });
  }
});

router.put('/products/:id/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!['disponible', 'reserve', 'vendu'].includes(status)) {
      return res.status(400).json({ message: "Statut invalide." });
    }
    await db.query('UPDATE products SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: "Statut de l'annonce mis à jour." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la mise à jour." });
  }
});

router.delete('/products/:id', async (req, res) => {
  try {
    const [imgs] = await db.query('SELECT public_id FROM product_images WHERE product_id = ?', [req.params.id]);
    const [result] = await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Annonce introuvable." });
    }

    await Promise.all(
      imgs.map(i => i.public_id).filter(Boolean).map(id => cloudinary.uploader.destroy(id).catch(() => null))
    );

    res.json({ message: "Annonce supprimée." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la suppression." });
  }
});

// COMMANDES
router.get('/orders', async (req, res) => {
  try {
    const [orders] = await db.query(`
      SELECT o.id, o.status, o.created_at,
             p.title, p.price,
             b.name AS buyer_name, s.name AS seller_name
      FROM orders o
      JOIN products p ON o.product_id = p.id
      JOIN users b ON o.buyer_id = b.id
      JOIN users s ON o.seller_id = s.id
      ORDER BY o.created_at DESC
    `);
    res.json(orders);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la récupération des commandes." });
  }
});

module.exports = router;