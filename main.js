// M0 main — camera spike + basic canvas scene
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function resize() {
  canvas.width = window.innerWidth * devicePixelRatio;
  canvas.height = window.innerHeight * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// Simple scene proof
let t = 0;
function draw() {
  const w = canvas.width / devicePixelRatio;
  const h = canvas.height / devicePixelRatio;

  // Sky
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#87ceeb');
  g.addColorStop(1, '#f4e4c1');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  // Castle silhouette
  ctx.fillStyle = '#c9a66b';
  ctx.beginPath();
  ctx.moveTo(w * 0.5 - 80, h * 0.55);
  ctx.lineTo(w * 0.5 - 40, h * 0.3);
  ctx.lineTo(w * 0.5 - 20, h * 0.4);
  ctx.lineTo(w * 0.5, h * 0.25);
  ctx.lineTo(w * 0.5 + 20, h * 0.4);
  ctx.lineTo(w * 0.5 + 40, h * 0.3);
  ctx.lineTo(w * 0.5 + 80, h * 0.55);
  ctx.closePath();
  ctx.fill();

  // Ground
  ctx.fillStyle = '#a8c686';
  ctx.fillRect(0, h * 0.65, w, h * 0.35);

  // Floating Mickey ears (simple)
  ctx.fillStyle = '#111';
  const mx = w * 0.5 + Math.sin(t * 0.02) * 30;
  const my = h * 0.35 + Math.cos(t * 0.015) * 10;
  ctx.beginPath();
  ctx.arc(mx - 18, my - 12, 14, 0, Math.PI * 2);
  ctx.arc(mx + 18, my - 12, 14, 0, Math.PI * 2);
  ctx.arc(mx, my, 16, 0, Math.PI * 2);
  ctx.fill();

  t++;
  requestAnimationFrame(draw);
}
draw();

// Camera spike — reliable snapshot
document.getElementById('camera').addEventListener('click', () => {
  const snap = document.createElement('canvas');
  snap.width = canvas.width;
  snap.height = canvas.height;
  const sctx = snap.getContext('2d');
  sctx.drawImage(canvas, 0, 0);
  const dataUrl = snap.toDataURL('image/jpeg', 0.85);
  statusEl.textContent = 'Snapshot taken! (saved to memory for now)';
  console.log('Snapshot length:', dataUrl.length);
  // Later: store in IndexedDB scrapbook
});

// Audio unlock + mute stub
let muted = false;
document.getElementById('mute').addEventListener('click', () => {
  muted = !muted;
  document.getElementById('mute').textContent = muted ? 'Unmute' : 'Mute';
});

// Service worker
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').then(reg => {
    statusEl.textContent = 'M0 ready • PWA registered';
    reg.addEventListener('updatefound', () => {
      statusEl.textContent = 'Update available — reload when ready';
    });
  });
}

// Persist storage
if (navigator.storage && navigator.storage.persist) {
  navigator.storage.persist().then(granted => {
    console.log('Persistent storage:', granted);
  });
}

statusEl.textContent = 'M0 • Castle Hub stub running';
