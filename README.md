# DropZone PRO 🚀

## Project Files
```
dropzone-pro/
├── index.html      ← Main page (frontend)
├── style.css       ← Design & styling
├── script.js       ← Frontend logic
├── server.js       ← Node.js backend
├── package.json    ← Node dependencies
└── uploads/        ← (apne aap ban jaayega)
```

---

## Part 1: Frontend Chalana (Sirf HTML/CSS/JS)
Bas `index.html` browser mein open karo — koi installation nahi chahiye.

**Features:**
- Drag & Drop — multiple images ek saath
- Download button — preview image download karo
- Crop & Resize — image ko crop karo, size set karo, download karo
- localStorage — page refresh ke baad bhi images dikhengi

---

## Part 2: Node.js Backend Chalana

### Step 1 — Node.js Install Karo
https://nodejs.org se download karo (LTS version)

### Step 2 — Packages Install Karo
Terminal mein project folder mein jao aur likho:
```bash
npm install
```

### Step 3 — Server Chalao
```bash
node server.js
```

Server chalega: **http://localhost:3000**

---

## APIs (Backend)

| Method | URL | Kaam |
|--------|-----|------|
| POST | /upload | Image upload karo |
| GET | /images | Sari images dekho |
| DELETE | /images/:filename | Image delete karo |

### Upload Example (JavaScript se):
```javascript
const formData = new FormData();
formData.append('images', fileInput.files[0]);

const response = await fetch('http://localhost:3000/upload', {
  method: 'POST',
  body: formData
});

const data = await response.json();
console.log(data.files[0].url); // Image ka URL
```

---

## Technologies Used
- **HTML5** — File API, Drag & Drop API
- **CSS3** — Animations, Grid, Custom Properties
- **JavaScript** — FileReader, Canvas API, localStorage
- **Node.js** — Backend server
- **Express.js** — HTTP routes handle karna
- **Multer** — File upload middleware
- **CORS** — Frontend-Backend connection allow karna
