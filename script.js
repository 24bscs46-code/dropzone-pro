
const dropZone       = document.getElementById('dropZone');
const fileInput      = document.getElementById('fileInput');
const browseBtn      = document.getElementById('browseBtn');
const errorMsg       = document.getElementById('errorMsg');
const errorText      = document.getElementById('errorText');
const progressList   = document.getElementById('progressList');
const previewArea    = document.getElementById('previewArea');
const previewGrid    = document.getElementById('previewGrid');
const gallerySection = document.getElementById('gallerySection');
const galleryGrid    = document.getElementById('galleryGrid');
const clearBtn       = document.getElementById('clearBtn');

// Crop Modal
const cropModal    = document.getElementById('cropModal');
const modalClose   = document.getElementById('modalClose');
const cropCanvas   = document.getElementById('cropCanvas');
const cropSelector = document.getElementById('cropSelector');
const resizeWidth  = document.getElementById('resizeWidth');
const resizeHeight = document.getElementById('resizeHeight');
const aspectLock   = document.getElementById('aspectLock');
const resetCropBtn = document.getElementById('resetCropBtn');
const applyCropBtn = document.getElementById('applyCropBtn');


const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/gif'];
const ALLOWED_EXTS  = ['jpg', 'jpeg', 'png', 'gif'];


let currentCropImage = null;   
let cropImg          = null;   
let isCropping       = false;
let cropStart        = {};
let cropRect         = {};
let isDragging       = false;
let isResizing       = false;
let originalAspect   = 1;

dropZone.addEventListener('dragover', (e) => {
  e.preventDefault();
  dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
  dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
  e.preventDefault();
  dropZone.classList.remove('drag-over');
  handleFiles(e.dataTransfer.files);
});

browseBtn.addEventListener('click', (e) => { e.stopPropagation(); fileInput.click(); });
dropZone.addEventListener('click', () => fileInput.click());

fileInput.addEventListener('change', () => {
  handleFiles(fileInput.files);
  fileInput.value = '';
});


function handleFiles(fileList) {
  const files = Array.from(fileList);
  if (!files.length) return;

  let hasError = false;

  files.forEach((file) => {
    if (!isValidFile(file)) {
      hasError = true;
      return;
    }
    processSingleFile(file);
  });

  if (hasError) {
    showError('Some files were skipped — only JPG, PNG, GIF allowed.');
  }
}

function processSingleFile(file) {
  // Create progress item
  const progressId = 'prog-' + Date.now() + Math.random();
  const progItem = createProgressItem(progressId, file.name);
  progressList.appendChild(progItem);

  // Simulate upload
  simulateUpload(progressId, () => {
    // Remove progress item
    const el = document.getElementById(progressId);
    if (el) el.remove();

    // Read file
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataURL = e.target.result;

      // Show preview
      previewArea.style.display = 'block';
      addPreviewCard(dataURL, file);

      // Save to localStorage
      saveToLocalStorage(dataURL, file.name, file.size, file.type);
      loadGallery();
    };
    reader.readAsDataURL(file);
  });
}

// ============================================================
//  CREATE PROGRESS ITEM
// ============================================================
function createProgressItem(id, filename) {
  const div = document.createElement('div');
  div.className = 'progress-item';
  div.id = id;
  div.innerHTML = `
    <div class="progress-header">
      <span class="progress-filename">${filename}</span>
      <span class="progress-pct" id="${id}-pct">0%</span>
    </div>
    <div class="progress-track">
      <div class="progress-fill" id="${id}-fill"></div>
    </div>
    <p class="progress-status" id="${id}-status">Uploading...</p>
  `;
  return div;
}

// ============================================================
//  ADD PREVIEW CARD (with Download + Crop buttons)
// ============================================================
function addPreviewCard(dataURL, file) {
  const card = document.createElement('div');
  card.className = 'preview-card';

  const ext = file.type.split('/')[1].toUpperCase();

  card.innerHTML = `
    <img src="${dataURL}" alt="${file.name}" />
    <div class="preview-card-info">
      <div class="preview-card-name">${file.name}</div>
      <div class="preview-card-meta">${formatSize(file.size)} · ${ext}</div>
      <div class="preview-badge">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        Uploaded
      </div>
      <div class="preview-card-actions">
        <button class="btn-download" data-url="${dataURL}" data-name="${file.name}">⬇ Download</button>
        <button class="btn-crop" data-url="${dataURL}" data-name="${file.name}">✂ Crop</button>
      </div>
    </div>
  `;

  // Download button
  card.querySelector('.btn-download').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    downloadImage(btn.dataset.url, btn.dataset.name);
  });

  // Crop button
  card.querySelector('.btn-crop').addEventListener('click', (e) => {
    const btn = e.currentTarget;
    openCropModal(btn.dataset.url, btn.dataset.name);
  });

  previewGrid.appendChild(card);
}

// ============================================================
//  DOWNLOAD IMAGE
// ============================================================
function downloadImage(dataURL, filename) {
  const a = document.createElement('a');
  a.href = dataURL;
  a.download = filename || 'image.jpg';
  a.click();
}

// ============================================================
//  SIMULATE UPLOAD PROGRESS
// ============================================================
function simulateUpload(id, onComplete) {
  let pct = 0;
  const fillEl   = document.getElementById(id + '-fill');
  const pctEl    = document.getElementById(id + '-pct');
  const statusEl = document.getElementById(id + '-status');

  const interval = setInterval(() => {
    pct += Math.floor(Math.random() * 14) + 5;
    if (pct >= 100) {
      pct = 100;
      clearInterval(interval);
      if (fillEl)   fillEl.style.width = '100%';
      if (pctEl)    pctEl.textContent = '100%';
      if (statusEl) statusEl.textContent = 'Processing...';
      setTimeout(onComplete, 400);
    } else {
      if (fillEl)   fillEl.style.width = pct + '%';
      if (pctEl)    pctEl.textContent = pct + '%';
    }
  }, 120);
}

// ============================================================
//  CROP MODAL
// ============================================================
function openCropModal(dataURL, name) {
  currentCropImage = { dataURL, name };
  cropModal.style.display = 'flex';
  document.body.style.overflow = 'hidden';

  cropImg = new Image();
  cropImg.onload = () => {
    // Draw image on canvas (fit to max 480px wide)
    const maxW = 480;
    const scale = Math.min(1, maxW / cropImg.naturalWidth);
    cropCanvas.width  = cropImg.naturalWidth  * scale;
    cropCanvas.height = cropImg.naturalHeight * scale;

    const ctx = cropCanvas.getContext('2d');
    ctx.clearRect(0, 0, cropCanvas.width, cropCanvas.height);
    ctx.drawImage(cropImg, 0, 0, cropCanvas.width, cropCanvas.height);

    // Default resize values
    resizeWidth.value  = cropImg.naturalWidth;
    resizeHeight.value = cropImg.naturalHeight;
    originalAspect = cropImg.naturalWidth / cropImg.naturalHeight;

    // Reset crop selector
    cropSelector.style.display = 'none';
    cropRect = {};
  };
  cropImg.src = dataURL;
}

// Close modal
modalClose.addEventListener('click', closeCropModal);
cropModal.addEventListener('click', (e) => {
  if (e.target === cropModal) closeCropModal();
});

function closeCropModal() {
  cropModal.style.display = 'none';
  document.body.style.overflow = '';
  currentCropImage = null;
}

// ===== Crop Mouse Events =====
const cropWrapper = document.querySelector('.crop-wrapper');

cropWrapper.addEventListener('mousedown', (e) => {
  if (e.target === cropSelector) return;
  const rect = cropCanvas.getBoundingClientRect();
  cropStart = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  isCropping = true;
  cropSelector.style.display = 'block';
  cropSelector.style.left   = cropStart.x + 'px';
  cropSelector.style.top    = cropStart.y + 'px';
  cropSelector.style.width  = '0px';
  cropSelector.style.height = '0px';
});

window.addEventListener('mousemove', (e) => {
  if (!isCropping) return;
  const rect = cropCanvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;

  const left   = Math.min(x, cropStart.x);
  const top    = Math.min(y, cropStart.y);
  const width  = Math.abs(x - cropStart.x);
  const height = Math.abs(y - cropStart.y);

  cropSelector.style.left   = left + 'px';
  cropSelector.style.top    = top  + 'px';
  cropSelector.style.width  = width  + 'px';
  cropSelector.style.height = height + 'px';

  cropRect = { left, top, width, height };
});

window.addEventListener('mouseup', () => { isCropping = false; });

// ===== Aspect Ratio Lock on Resize Input =====
resizeWidth.addEventListener('input', () => {
  if (aspectLock.checked && resizeWidth.value) {
    resizeHeight.value = Math.round(resizeWidth.value / originalAspect);
  }
});

resizeHeight.addEventListener('input', () => {
  if (aspectLock.checked && resizeHeight.value) {
    resizeWidth.value = Math.round(resizeHeight.value * originalAspect);
  }
});

// ===== Reset Crop =====
resetCropBtn.addEventListener('click', () => {
  cropSelector.style.display = 'none';
  cropRect = {};
  resizeWidth.value  = cropImg ? cropImg.naturalWidth  : '';
  resizeHeight.value = cropImg ? cropImg.naturalHeight : '';
});

// ===== Apply Crop & Download =====
applyCropBtn.addEventListener('click', () => {
  if (!cropImg) return;

  const outCanvas = document.createElement('canvas');
  const ctx = outCanvas.getContext('2d');

  const canvasW = cropCanvas.width;
  const canvasH = cropCanvas.height;
  const scaleX  = cropImg.naturalWidth  / canvasW;
  const scaleY  = cropImg.naturalHeight / canvasH;

  const targetW = parseInt(resizeWidth.value)  || cropImg.naturalWidth;
  const targetH = parseInt(resizeHeight.value) || cropImg.naturalHeight;

  // Has a crop selection?
  if (cropRect.width > 5 && cropRect.height > 5) {
    const sx = cropRect.left   * scaleX;
    const sy = cropRect.top    * scaleY;
    const sw = cropRect.width  * scaleX;
    const sh = cropRect.height * scaleY;

    outCanvas.width  = targetW;
    outCanvas.height = targetH;
    ctx.drawImage(cropImg, sx, sy, sw, sh, 0, 0, targetW, targetH);
  } else {
    // Just resize
    outCanvas.width  = targetW;
    outCanvas.height = targetH;
    ctx.drawImage(cropImg, 0, 0, targetW, targetH);
  }

  const resultDataURL = outCanvas.toDataURL('image/jpeg', 0.92);
  const baseName = (currentCropImage.name || 'image').replace(/\.[^.]+$/, '');
  const outName  = baseName + '_edited.jpg';

  downloadImage(resultDataURL, outName);
  closeCropModal();
});

// ============================================================
//  HELPERS
// ============================================================
function isValidFile(file) {
  const ext = file.name.split('.').pop().toLowerCase();
  return ALLOWED_TYPES.includes(file.type) && ALLOWED_EXTS.includes(ext);
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function showError(message) {
  errorText.textContent = message;
  errorMsg.style.display = 'flex';
  setTimeout(() => { errorMsg.style.display = 'none'; }, 4000);
}

// ============================================================
//  LOCAL STORAGE
// ============================================================
function saveToLocalStorage(dataURL, name, size, type) {
  const saved = getSavedImages();
  saved.unshift({ id: Date.now(), dataURL, name, size, type });
  localStorage.setItem('dropzone_images', JSON.stringify(saved.slice(0, 12)));
}

function getSavedImages() {
  try { return JSON.parse(localStorage.getItem('dropzone_images')) || []; }
  catch { return []; }
}

function loadGallery() {
  const saved = getSavedImages();
  galleryGrid.innerHTML = '';
  if (!saved.length) { gallerySection.style.display = 'none'; return; }

  gallerySection.style.display = 'block';
  saved.forEach((item) => {
    const thumb = document.createElement('div');
    thumb.className = 'gallery-thumb';
    thumb.title = item.name;
    thumb.innerHTML = `<img src="${item.dataURL}" alt="${item.name}" />`;
    thumb.addEventListener('click', () => downloadImage(item.dataURL, item.name));
    galleryGrid.appendChild(thumb);
  });
}

clearBtn.addEventListener('click', () => {
  if (confirm('Clear all saved images?')) {
    localStorage.removeItem('dropzone_images');
    previewGrid.innerHTML = '';
    previewArea.style.display = 'none';
    loadGallery();
  }
});

// ===== INIT =====
loadGallery();
