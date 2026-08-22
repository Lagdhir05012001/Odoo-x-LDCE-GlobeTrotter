const express = require('express');
const multer = require('multer');
const path = require('path');
const { protect } = require('../middleware/authMiddleware');
const { getProfile, updateProfile, deleteAccount, removeSavedDestination, saveDestination } = require('../controllers/profileController');

const upload = multer({
  storage: multer.diskStorage({ destination: path.join(__dirname, '../uploads'), filename: (req, file, cb) => cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(file.originalname).toLowerCase()}`) }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, /^image\/(jpeg|png|webp)$/.test(file.mimetype))
});

const router = express.Router();
router.get('/', protect, getProfile);
router.put('/', protect, upload.single('profile_photo'), updateProfile);
router.delete('/', protect, deleteAccount);
router.post('/saved', protect, saveDestination);
router.delete('/saved/:cityId', protect, removeSavedDestination);
module.exports = router;
