const express = require('express');
const router = express.Router();
const db = require('../config/db');
const cloudinary = require('../config/cloudinary');
const multer = require('multer');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype.startsWith('image/')),
});

const uploadAvatar = (req, res, next) => {
  upload.single('avatar')(req, res, (err) => {
    if (err) return res.status(400).json({ message: 'Image invalide (5 Mo maximum).' });
    next();
  });
};

const uploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'campus-market/avatars',
        transformation: [{ width: 400, height: 400, crop: 'fill', gravity: 'face' }],
      },
      (error, result) => (error ? reject(error) : resolve(result))
    );
    stream.end(buffer);
  });

// Changer la photo de profil
router.put('/:userId', uploadAvatar, async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'Aucune image reçue.' });
    }
    const result = await uploadToCloudinary(req.file.buffer);
    await db.query('UPDATE users SET avatar_url = ? WHERE id = ?', [result.secure_url, req.params.userId]);
    res.json({ avatar_url: result.secure_url });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Erreur lors de l'envoi de la photo." });
  }
});

// Supprimer la photo de profil
router.delete('/:userId', async (req, res) => {
  try {
    await db.query('UPDATE users SET avatar_url = NULL WHERE id = ?', [req.params.userId]);
    res.json({ avatar_url: null });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Erreur lors de la suppression.' });
  }
});

module.exports = router;