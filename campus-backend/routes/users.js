const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const multer = require('multer');
const db = require('../config/db');
const cloudinary = require('../config/cloudinary');
const { verifyToken } = require('../middleware/auth');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Seules les images sont acceptées.'));
  }
});

// Toutes ces routes exigent un token valide
router.use(verifyToken);

// Chacun ne peut modifier que son propre compte
const onlyOwner = (req, res, next) => {
  if (Number(req.params.id) !== req.user.id) {
    return res.status(403).json({ message: "Vous ne pouvez modifier que votre propre profil." });
  }
  next();
};

const uploadAvatar = (buffer) => new Promise((resolve, reject) => {
  const stream = cloudinary.uploader.upload_stream(
    {
      folder: 'campus-market/avatars',
      transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }, { quality: 'auto' }]
    },
    (error, result) => (error ? reject(error) : resolve(result))
  );
  stream.end(buffer);
});

// ==========================================
// MODIFIER LE NOM
// ==========================================
router.put('/:id', onlyOwner, async (req, res) => {
  try {
    const name = (req.body.name || '').trim();
    if (name.length < 2) {
      return res.status(400).json({ message: "Le nom doit contenir au moins 2 caractères." });
    }
    await db.query('UPDATE users SET name = ? WHERE id = ?', [name, req.params.id]);
    res.json({ message: "Profil mis à jour avec succès.", name });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la mise à jour du profil." });
  }
});

// ==========================================
// AJOUTER / CHANGER LA PHOTO DE PROFIL
// ==========================================
router.post('/:id/avatar', onlyOwner, upload.single('avatar'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: "Aucune image reçue." });

    const [rows] = await db.query('SELECT avatar_public_id FROM users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: "Utilisateur introuvable." });

    const uploaded = await uploadAvatar(req.file.buffer);

    await db.query(
      'UPDATE users SET avatar_url = ?, avatar_public_id = ? WHERE id = ?',
      [uploaded.secure_url, uploaded.public_id, req.params.id]
    );

    // Supprime l'ancienne photo de Cloudinary
    if (rows[0].avatar_public_id) {
      cloudinary.uploader.destroy(rows[0].avatar_public_id).catch(() => null);
    }

    res.json({ message: "Photo de profil mise à jour.", avatar_url: uploaded.secure_url });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message || "Erreur lors de l'envoi de la photo." });
  }
});

// ==========================================
// SUPPRIMER LA PHOTO DE PROFIL
// ==========================================
router.delete('/:id/avatar', onlyOwner, async (req, res) => {
  try {
    const [rows] = await db.query('SELECT avatar_public_id FROM users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: "Utilisateur introuvable." });

    await db.query('UPDATE users SET avatar_url = NULL, avatar_public_id = NULL WHERE id = ?', [req.params.id]);

    if (rows[0].avatar_public_id) {
      cloudinary.uploader.destroy(rows[0].avatar_public_id).catch(() => null);
    }

    res.json({ message: "Photo de profil supprimée." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de la suppression de la photo." });
  }
});

// ==========================================
// CHANGER LE MOT DE PASSE
// ==========================================
router.put('/:id/password', onlyOwner, async (req, res) => {
  try {
    const { current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return res.status(400).json({ message: "Remplissez tous les champs." });
    }
    if (new_password.length < 6) {
      return res.status(400).json({ message: "Le nouveau mot de passe doit contenir au moins 6 caractères." });
    }

    const [rows] = await db.query('SELECT password FROM users WHERE id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ message: "Utilisateur introuvable." });

    const valid = await bcrypt.compare(current_password, rows[0].password);
    if (!valid) return res.status(400).json({ message: "Le mot de passe actuel est incorrect." });

    const hashed = await bcrypt.hash(new_password, 10);
    await db.query('UPDATE users SET password = ? WHERE id = ?', [hashed, req.params.id]);

    res.json({ message: "Mot de passe modifié avec succès." });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors du changement de mot de passe." });
  }
});

// Messages d'erreur clairs pour l'upload
router.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ message: "La photo doit faire 5 Mo maximum." });
  }
  res.status(400).json({ message: err.message || "Erreur lors de l'envoi de la photo." });
});

module.exports = router;