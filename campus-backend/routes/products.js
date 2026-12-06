const express = require('express');
const router = express.Router();
const db = require('../config/db');
const cloudinary = require('../config/cloudinary');
const multer = require('multer');

const MAX_PHOTOS = 5;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Seules les images sont acceptées.'));
  }
});

const uploadToCloudinary = (buffer) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'campus-market',
        transformation: [{ width: 1600, height: 1600, crop: 'limit' }, { quality: 'auto' }]
      },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });
};

const destroyFromCloudinary = async (publicIds) => {
  const ids = publicIds.filter(Boolean);
  await Promise.all(ids.map(id => cloudinary.uploader.destroy(id).catch(() => null)));
};

const syncCover = async (productId) => {
  const [rows] = await db.query(
    'SELECT image_url FROM product_images WHERE product_id = ? ORDER BY position ASC LIMIT 1',
    [productId]
  );
  await db.query('UPDATE products SET image_url = ? WHERE id = ?', [rows[0] ? rows[0].image_url : null, productId]);
};

// ==========================================
// CRÉER UNE ANNONCE (1 à 5 photos obligatoires)
// ==========================================
router.post('/', upload.array('images', MAX_PHOTOS), async (req, res) => {
  try {
    const { title, description, price, category, condition, campus, seller_id } = req.body;
    const files = req.files || [];

    if (files.length === 0) {
      return res.status(400).json({ message: "Ajoutez au moins une photo." });
    }

    const uploaded = await Promise.all(files.map(f => uploadToCloudinary(f.buffer)));

    const [result] = await db.query(
      'INSERT INTO products (title, description, price, category, `condition`, campus, seller_id, image_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [title, description, price, category, condition, campus, seller_id, uploaded[0].secure_url]
    );

    for (let i = 0; i < uploaded.length; i++) {
      await db.query(
        'INSERT INTO product_images (product_id, image_url, public_id, position) VALUES (?, ?, ?, ?)',
        [result.insertId, uploaded[i].secure_url, uploaded[i].public_id, i]
      );
    }

    res.status(201).json({ message: "Annonce publiée avec succès !", productId: result.insertId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message || "Erreur lors de la publication." });
  }
});

// ==========================================
// TOUTES LES ANNONCES DISPONIBLES (avec la photo du vendeur)
// ==========================================
router.get('/', async (req, res) => {
  try {
    const [products] = await db.query(`
      SELECT p.*, u.name AS seller_name, u.avatar_url AS seller_avatar
      FROM products p
      JOIN users u ON p.seller_id = u.id
      WHERE p.status = 'disponible'
      ORDER BY p.created_at DESC
    `);
    res.json(products);
  } catch (error) {
    console.error(error);
    // TEMPORAIRE : affiche l'erreur réelle pour le diagnostic
    res.status(500).json({
      message: "Erreur lors de la récupération.",
      code: error.code,
      detail: error.sqlMessage || error.message
    });
  }
});

// ==========================================
// PROFIL PUBLIC D'UN VENDEUR + ses annonces disponibles
// (jamais d'e-mail ni de mot de passe)
// ==========================================
router.get('/seller/:id', async (req, res) => {
  try {
    const [users] = await db.query(
      'SELECT id, name, campus, avatar_url, created_at FROM users WHERE id = ? AND status <> ?',
      [req.params.id, 'bloque']
    );
    if (users.length === 0) {
      return res.status(404).json({ message: "Vendeur introuvable." });
    }

    const [products] = await db.query(
      `SELECT p.*, u.name AS seller_name, u.avatar_url AS seller_avatar
       FROM products p
       JOIN users u ON p.seller_id = u.id
       WHERE p.seller_id = ? AND p.status = 'disponible'
       ORDER BY p.created_at DESC`,
      [req.params.id]
    );

    const [[sold]] = await db.query(
      "SELECT COUNT(*) AS total FROM orders WHERE seller_id = ? AND status = 'terminee'",
      [req.params.id]
    );

    res.json({ seller: users[0], products, sales_count: sold.total });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la récupération du vendeur." });
  }
});

// ==========================================
// ANNONCES D'UN VENDEUR (espace privé)
// ==========================================
router.get('/user/:id', async (req, res) => {
  try {
    const [products] = await db.query(
      'SELECT * FROM products WHERE seller_id = ? ORDER BY created_at DESC',
      [req.params.id]
    );
    res.json(products);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la récupération de vos annonces." });
  }
});

// ==========================================
// MODIFIER LES PHOTOS D'UNE ANNONCE
// ==========================================
router.put('/:id/images', upload.array('images', MAX_PHOTOS), async (req, res) => {
  try {
    const productId = req.params.id;
    const removeIds = JSON.parse(req.body.remove || '[]').map(Number);
    const orderIds = JSON.parse(req.body.order || '[]').map(Number);
    const files = req.files || [];

    const [existing] = await db.query(
      'SELECT id, image_url, public_id FROM product_images WHERE product_id = ?',
      [productId]
    );

    const toRemove = existing.filter(i => removeIds.includes(i.id));
    let remaining = existing.filter(i => !removeIds.includes(i.id));

    remaining.sort((a, b) => {
      const ia = orderIds.indexOf(a.id);
      const ib = orderIds.indexOf(b.id);
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    });

    const total = remaining.length + files.length;
    if (total > MAX_PHOTOS) {
      return res.status(400).json({ message: `${MAX_PHOTOS} photos maximum par annonce.` });
    }
    if (total === 0) {
      return res.status(400).json({ message: "Une annonce doit garder au moins une photo." });
    }

    if (toRemove.length > 0) {
      await db.query('DELETE FROM product_images WHERE id IN (?)', [toRemove.map(i => i.id)]);
      await destroyFromCloudinary(toRemove.map(i => i.public_id));
    }

    for (let i = 0; i < remaining.length; i++) {
      await db.query('UPDATE product_images SET position = ? WHERE id = ?', [i, remaining[i].id]);
    }

    if (files.length > 0) {
      const uploaded = await Promise.all(files.map(f => uploadToCloudinary(f.buffer)));
      for (let i = 0; i < uploaded.length; i++) {
        await db.query(
          'INSERT INTO product_images (product_id, image_url, public_id, position) VALUES (?, ?, ?, ?)',
          [productId, uploaded[i].secure_url, uploaded[i].public_id, remaining.length + i]
        );
      }
    }

    await syncCover(productId);
    res.json({ message: "Photos mises à jour." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message || "Erreur lors de la mise à jour des photos." });
  }
});

// ==========================================
// MODIFIER LES INFOS D'UNE ANNONCE
// ==========================================
router.put('/:id', async (req, res) => {
  try {
    const { title, description, price, category, condition, campus } = req.body;
    await db.query(
      'UPDATE products SET title = ?, description = ?, price = ?, category = ?, `condition` = ?, campus = ? WHERE id = ?',
      [title, description, price, category, condition, campus, req.params.id]
    );
    res.json({ message: "Annonce modifiée avec succès." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la modification." });
  }
});

// ==========================================
// UN SEUL PRODUIT + IMAGES + PHOTO DU VENDEUR
// ==========================================
router.get('/:id', async (req, res) => {
  try {
    const [product] = await db.query(`
      SELECT p.*, u.name AS seller_name, u.campus AS seller_campus, u.avatar_url AS seller_avatar
      FROM products p
      JOIN users u ON p.seller_id = u.id
      WHERE p.id = ?
    `, [req.params.id]);

    if (product.length === 0) {
      return res.status(404).json({ message: "Annonce introuvable." });
    }

    let [imgs] = await db.query(
      'SELECT id, image_url FROM product_images WHERE product_id = ? ORDER BY position ASC',
      [req.params.id]
    );

    if (imgs.length === 0 && product[0].image_url) {
      await db.query(
        'INSERT INTO product_images (product_id, image_url, position) VALUES (?, ?, 0)',
        [req.params.id, product[0].image_url]
      );
      [imgs] = await db.query(
        'SELECT id, image_url FROM product_images WHERE product_id = ? ORDER BY position ASC',
        [req.params.id]
      );
    }

    res.json({
      ...product[0],
      images: imgs.map(i => i.image_url),
      images_detail: imgs.map(i => ({ id: i.id, url: i.image_url }))
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la récupération." });
  }
});

// ==========================================
// SUPPRIMER UNE ANNONCE (et ses photos sur Cloudinary)
// ==========================================
router.delete('/:id', async (req, res) => {
  try {
    const [imgs] = await db.query('SELECT public_id FROM product_images WHERE product_id = ?', [req.params.id]);
    const [result] = await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ message: "Annonce introuvable." });
    }

    await destroyFromCloudinary(imgs.map(i => i.public_id));
    res.json({ message: "Annonce supprimée avec succès." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la suppression." });
  }
});

router.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: "Chaque photo doit faire 5 Mo maximum." });
  }
  if (err.code === 'LIMIT_UNEXPECTED_FILE') {
    return res.status(400).json({ message: `${MAX_PHOTOS} photos maximum par annonce.` });
  }
  res.status(400).json({ message: err.message || "Erreur lors de l'envoi des photos." });
});

module.exports = router;