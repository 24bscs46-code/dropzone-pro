// ============================================================
//  DropZone PRO — Node.js Backend (server.js)
//
//  Features:
//  - Image upload to server (saves in /uploads folder)
//  - Get all uploaded images
//  - Delete image by name
//
//  Install karne ke liye:
//    npm install express multer cors
//
//  Chalane ke liye:
//    node server.js
//
//  Server chalega: http://localhost:3000
// ============================================================

const express = require('express');
const multer  = require('multer');
const cors    = require('cors');
const path    = require('path');
const fs      = require('fs');

const app  = express();
const PORT = 3000;

// ===== MIDDLEWARE =====
app.use(cors());             // Frontend se request allow karo
app.use(express.json());     // JSON body parse karo
app.use('/uploads', express.static('uploads')); // uploads folder public karo

// ===== UPLOADS FOLDER BANANA =====
// Agar uploads folder nahi hai to apne aap bana dega
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir);
  console.log('✅ uploads/ folder create ho gaya');
}

// ===== MULTER CONFIG (File Storage) =====
// Multer = Node.js mein file upload handle karne ka package
const storage = multer.diskStorage({

  // Kahan save karna hai
  destination: (req, file, cb) => {
    cb(null, 'uploads/');
  },

  // File ka naam kya rakho
  filename: (req, file, cb) => {
    // Example: 1716800000000-myphoto.jpg
    const uniqueName = Date.now() + '-' + file.originalname;
    cb(null, uniqueName);
  }
});

// Sirf images allow karo
const fileFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'image/gif'];
  if (allowed.includes(file.mimetype)) {
    cb(null, true);  // allow karo
  } else {
    cb(new Error('Sirf JPG, PNG, GIF allowed hain!'), false); // reject karo
  }
};

// Max size 5MB
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }
});

// ============================================================
//  ROUTES (APIs)
// ============================================================

// ----- 1. IMAGE UPLOAD (POST /upload) -----
// Frontend se file aayegi, server pe save hogi
app.post('/upload', upload.array('images', 10), (req, res) => {
  // upload.array('images', 10) = max 10 images ek saath
  
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'Koi file nahi mili!' });
  }

  // Uploaded files ki info bhejna
  const uploadedFiles = req.files.map((file) => ({
    originalName: file.originalname,
    savedName:    file.filename,
    size:         file.size,
    url:          `http://localhost:${PORT}/uploads/${file.filename}`
  }));

  console.log(`✅ ${req.files.length} file(s) upload ho gayi`);

  res.json({
    success: true,
    message: `${req.files.length} image(s) upload ho gayi!`,
    files:   uploadedFiles
  });
});

// ----- 2. SARI IMAGES DEKHO (GET /images) -----
app.get('/images', (req, res) => {
  fs.readdir(uploadsDir, (err, files) => {
    if (err) {
      return res.status(500).json({ error: 'Folder read nahi hua' });
    }

    // Sirf image files filter karo
    const imageFiles = files.filter((f) =>
      /\.(jpg|jpeg|png|gif)$/i.test(f)
    );

    const imageList = imageFiles.map((filename) => ({
      name: filename,
      url:  `http://localhost:${PORT}/uploads/${filename}`
    }));

    res.json({ success: true, images: imageList });
  });
});

// ----- 3. IMAGE DELETE KARO (DELETE /images/:filename) -----
app.delete('/images/:filename', (req, res) => {
  const filename = req.params.filename;
  const filepath = path.join(uploadsDir, filename);

  // Security: sirf uploads folder mein file dhundo
  if (!filepath.startsWith(uploadsDir)) {
    return res.status(400).json({ error: 'Invalid filename' });
  }

  fs.unlink(filepath, (err) => {
    if (err) {
      return res.status(404).json({ error: 'File nahi mili' });
    }
    console.log(`🗑 Deleted: ${filename}`);
    res.json({ success: true, message: `${filename} delete ho gaya` });
  });
});

// ----- 4. ERROR HANDLER -----
app.use((err, req, res, next) => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: 'File 5MB se badi hai!' });
  }
  res.status(400).json({ error: err.message || 'Kuch galat hua' });
});

// ===== SERVER START =====
app.listen(PORT, () => {
  console.log(`\n🚀 Server chal raha hai: http://localhost:${PORT}`);
  console.log(`📁 Images yahan save hongi: ${uploadsDir}`);
  console.log(`\nAPIs ready hain:`);
  console.log(`  POST   http://localhost:${PORT}/upload       → Image upload`);
  console.log(`  GET    http://localhost:${PORT}/images       → Sari images dekho`);
  console.log(`  DELETE http://localhost:${PORT}/images/:name → Image delete karo`);
});
