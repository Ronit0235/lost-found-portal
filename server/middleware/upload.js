const multer  = require('multer');
const path    = require('path');
const fs      = require('fs');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// Use memory storage so sharp can compress before saving
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp/;
  const extOk   = allowed.test(path.extname(file.originalname).toLowerCase());
  const mimeOk  = allowed.test(file.mimetype);
  if (extOk && mimeOk) cb(null, true);
  else cb(new Error('Only image files allowed (jpeg, jpg, png, gif, webp)'));
};

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB in — sharp compresses down
  fileFilter,
});

// ── Sharp compression middleware ──────────────────────────
const compressImage = async (req, res, next) => {
  if (!req.file) return next();

  let sharp;
  try {
    sharp = require('sharp');
  } catch {
    // sharp not installed — skip compression, save raw file
    const filename = `item-${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(req.file.originalname) || '.jpg'}`;
    const filepath  = path.join(uploadDir, filename);
    fs.writeFileSync(filepath, req.file.buffer);
    req.file.filename = filename;
    return next();
  }

  try {
    const filename = `item-${Date.now()}-${Math.round(Math.random() * 1e9)}.webp`;
    const filepath  = path.join(uploadDir, filename);

    await sharp(req.file.buffer)
      .resize(900, 900, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(filepath);

    req.file.filename = filename;
    next();
  } catch (err) {
    console.error('Image compression failed:', err.message);
    // Fallback: save original
    const filename = `item-${Date.now()}.jpg`;
    fs.writeFileSync(path.join(uploadDir, filename), req.file.buffer);
    req.file.filename = filename;
    next();
  }
};

module.exports = { upload, compressImage };
