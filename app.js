// TokiBox! — Interactive Y2K Photobooth Engine (Mobile & Desktop)
(() => {
  'use strict';

  // DOM Elements
  const videoEl = document.getElementById('videoEl');
  const liveCanvas = document.getElementById('liveCanvas');
  const ctx = liveCanvas.getContext('2d');
  const stripCanvas = document.getElementById('stripCanvas');
  const stripCtx = stripCanvas.getContext('2d');

  const cameraStartOverlay = document.getElementById('cameraStartOverlay');
  const btnStartCamera = document.getElementById('btnStartCamera');
  const cameraErrorMsg = document.getElementById('cameraErrorMsg');

  const btnFlipCam = document.getElementById('btnFlipCam');
  const btnMirror = document.getElementById('btnMirror');
  const btnSound = document.getElementById('btnSound');

  const btnCapture = document.getElementById('btnCapture');
  const btnResetSession = document.getElementById('btnResetSession');
  const timerSelect = document.getElementById('timerSelect');
  const btnActionToggle = document.getElementById('btnActionToggle');
  const btnNewAction = document.getElementById('btnNewAction');
  const liveActionBanner = document.getElementById('liveActionBanner');
  const liveActionText = document.getElementById('liveActionText');

  const countdownOverlay = document.getElementById('countdownOverlay');
  const countdownNumber = document.getElementById('countdownNumber');
  const actionPromptBadge = document.getElementById('actionPromptBadge');
  const flashOverlay = document.getElementById('flashOverlay');
  const shotProgressPill = document.getElementById('shotProgressPill');
  const shotProgressText = document.getElementById('shotProgressText');

  const toggleFloatingWindows = document.getElementById('toggleFloatingWindows');
  const togglePets = document.getElementById('togglePets');
  const customCaptionInput = document.getElementById('customCaptionInput');
  const sessionGallery = document.getElementById('sessionGallery');

  const resultModal = document.getElementById('resultModal');
  const resultPreviewImg = document.getElementById('resultPreviewImg');
  const btnCloseResult = document.getElementById('btnCloseResult');
  const btnDownloadResult = document.getElementById('btnDownloadResult');
  const btnShareResult = document.getElementById('btnShareResult');
  const btnRetakeAll = document.getElementById('btnRetakeAll');

  // State
  const state = {
    stream: null,
    facingMode: 'user',
    mirrored: true,
    soundOn: true,
    cameraReady: false,

    layout: 'strip3', // strip3, grid4, strip4, single
    theme: 'tokicam-blue',
    filter: 'none',
    caption: 'TokiBox! Bestie Moment',

    floatingWindowsOn: true,
    windowMode: 'mixed', // mixed, live, memory
    windowCount: 2,
    windowMotion: 'float-spin', // float-spin, spin-fast, gentle

    petsOn: true,
    selectedPets: new Set(['cat', 'dog', 'bunny']),
    petMotion: 'orbit-bounce', // orbit-bounce, spin360, top-parade

    actionsOn: true,
    currentActionIndex: 0,

    isCapturing: false,
    capturedShots: [], // Array of HTMLCanvasElement / ImageBitmap
    sessionResults: [], // Array of dataURLs
    lastResultDataUrl: null,
  };

  const FUNNY_ACTIONS = [
    '🫶 Buat bentuk hati bareng di dalam kotak melayang!',
    '✌️ Pose Peace Sign + kedip sebelah mata!',
    '😱 Ekspresi kaget seolah lihat diskon 99%!',
    '😜 Melet / Duck Face paling imut atau gokil!',
    '🖼️ Pegang pinggiran kotak melayang pakai dua tangan!',
    '🫂 Rangkul / peluk teman di sebelahmu!',
    '😎 Pose cool ala model majalah Y2K!',
    '🤪 Gaya bebas paling absurd selama 3 detik!',
    '👉👈 Tunjuk-tunjukan sama teman sambil senyum!',
    '🐾 Tirukan ekspresi pet lucu yang lagi berputar!'
  ];

  const WINDOW_TITLES = [
    'favourite_person.jpg',
    'my_favourite_memory.jpg',
    'coolest_moment.jpg',
    'tokimart_special.png'
  ];

  const PRICE_TAGS = ['¥267', '¥426', '¥189', '¥792', '¥480', '¥264'];

  // Dynamic Floating Windows & Pets Entities
  let floatingWindows = [];
  let petEntities = [];
  let dragTarget = null;
  let dragOffset = { x: 0, y: 0 };
  let animTime = 0;
  let lastFrameTime = performance.now();

  // Audio Context for retro beeps & shutter
  let audioCtx = null;
  function playTone(freq, duration, type = 'sine', gainVal = 0.12) {
    if (!state.soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
      gain.gain.setValueAtTime(gainVal, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (_) {
      // Ignore audio errors on restricted devices
    }
  }

  function playShutterSound() {
    if (!state.soundOn) return;
    playTone(920, 0.05, 'triangle', 0.16);
    setTimeout(() => playTone(540, 0.08, 'square', 0.1), 45);
  }

  function playFinishChime() {
    if (!state.soundOn) return;
    playTone(523.25, 0.12, 'triangle', 0.12);
    setTimeout(() => playTone(659.25, 0.12, 'triangle', 0.12), 110);
    setTimeout(() => playTone(783.99, 0.22, 'triangle', 0.14), 220);
  }

  // Initialize Floating Windows
  function initFloatingWindows() {
    floatingWindows = [];
    for (let i = 0; i < state.windowCount; i++) {
      floatingWindows.push({
        id: i,
        nx: 0.25 + (i * 0.28) % 0.55,
        ny: 0.28 + (i % 2) * 0.28,
        vx: (i % 2 === 0 ? 1 : -1) * (0.08 + i * 0.03),
        vy: (i % 2 === 0 ? -1 : 1) * (0.06 + i * 0.025),
        nw: 0.34,
        nh: 0.30,
        angle: (i % 2 === 0 ? -0.12 : 0.14),
        phase: i * 2.1,
        title: WINDOW_TITLES[i % WINDOW_TITLES.length],
        cropOffsetX: (i * 0.15) - 0.1,
        cropOffsetY: (i % 2 === 0 ? -0.05 : 0.05)
      });
    }
  }

  // Initialize Pet Entities
  function initPetEntities() {
    const list = Array.from(state.selectedPets);
    petEntities = list.map((type, idx) => ({
      type,
      nx: 0.18 + ((idx * 0.24) % 0.72),
      ny: 0.16 + ((idx % 2) * 0.12),
      vx: (idx % 2 === 0 ? 1 : -1) * (0.11 + (idx % 3) * 0.03),
      vy: (idx % 2 === 0 ? 1 : -1) * (0.08 + (idx % 2) * 0.04),
      angle: 0,
      phase: idx * 1.7,
      scale: 1
    }));
  }

  // Camera Setup
  async function startCamera() {
    cameraErrorMsg.classList.add('hidden');
    try {
      if (state.stream) {
        state.stream.getTracks().forEach(t => t.stop());
      }
      const constraints = {
        audio: false,
        video: {
          facingMode: state.facingMode,
          width: { ideal: 1280 },
          height: { ideal: 960 }
        }
      };
      state.stream = await navigator.mediaDevices.getUserMedia(constraints);
      videoEl.srcObject = state.stream;
      await videoEl.play();

      state.cameraReady = true;
      cameraStartOverlay.classList.add('hidden');
      btnCapture.disabled = false;
      resizeLiveCanvas();
    } catch (err) {
      cameraErrorMsg.textContent = 'Tidak bisa mengakses kamera. Pastikan izin kamera aktif & gunakan HTTPS (atau localhost).';
      cameraErrorMsg.classList.remove('hidden');
      console.error('Camera error:', err);
    }
  }

  function resizeLiveCanvas() {
    const rect = liveCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    liveCanvas.width = Math.max(480, Math.round(rect.width * dpr));
    liveCanvas.height = Math.max(360, Math.round(rect.height * dpr));
  }

  window.addEventListener('resize', () => {
    if (state.cameraReady) resizeLiveCanvas();
  });

  // Filter CSS String
  function getCanvasFilterString(filterName) {
    switch (filterName) {
      case 'y2k-ccd':
        return 'contrast(1.16) saturate(1.28) sepia(0.14) brightness(1.04)';
      case 'kawaii':
        return 'brightness(1.08) contrast(0.95) saturate(1.22) hue-rotate(-6deg)';
      case 'cyber':
        return 'contrast(1.2) saturate(1.35) hue-rotate(12deg) brightness(1.02)';
      case 'bw':
        return 'grayscale(1) contrast(1.22) brightness(1.04)';
      case 'warm':
        return 'sepia(0.26) saturate(1.3) brightness(1.05)';
      default:
        return 'none';
    }
  }

  // Draw Video Cover-Fit onto any Canvas Context
  function drawVideoCover(targetCtx, w, h, zoom = 1, offsetX = 0, offsetY = 0) {
    if (!videoEl.videoWidth || !videoEl.videoHeight) return;
    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    const targetRatio = w / h;
    const videoRatio = vw / vh;

    let sx, sy, sw, sh;
    if (videoRatio > targetRatio) {
      sh = vh / zoom;
      sw = sh * targetRatio;
    } else {
      sw = vw / zoom;
      sh = sw / targetRatio;
    }
    sx = (vw - sw) / 2 + offsetX * vw * 0.25;
    sy = (vh - sh) / 2 + offsetY * vh * 0.25;
    sx = Math.max(0, Math.min(vw - sw, sx));
    sy = Math.max(0, Math.min(vh - sh, sy));

    targetCtx.save();
    targetCtx.filter = getCanvasFilterString(state.filter);
    if (state.mirrored) {
      targetCtx.translate(w, 0);
      targetCtx.scale(-1, 1);
    }
    targetCtx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, w, h);
    targetCtx.restore();
  }

  // Draw Retro Floating Window
  function drawFloatingWindow(targetCtx, win, canvasW, canvasH) {
    const ww = win.nw * canvasW;
    const wh = win.nh * canvasH;
    const cx = win.nx * canvasW;
    const cy = win.ny * canvasH;
    const barH = Math.max(18, Math.round(wh * 0.16));

    targetCtx.save();
    targetCtx.translate(cx, cy);
    targetCtx.rotate(win.angle);

    // Outer drop shadow
    targetCtx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    targetCtx.fillRect(-ww / 2 + 5, -wh / 2 + 5, ww, wh);

    // Retro OS window frame
    targetCtx.fillStyle = '#e2e8f0';
    targetCtx.fillRect(-ww / 2, -wh / 2, ww, wh);
    targetCtx.lineWidth = Math.max(2, canvasW * 0.004);
    targetCtx.strokeStyle = '#0f172a';
    targetCtx.strokeRect(-ww / 2, -wh / 2, ww, wh);

    // Title bar gradient
    const grad = targetCtx.createLinearGradient(-ww / 2, 0, ww / 2, 0);
    if (state.theme === 'bestie-pastel') {
      grad.addColorStop(0, '#ff4d8d');
      grad.addColorStop(1, '#a855f7');
    } else if (state.theme === 'tokimart') {
      grad.addColorStop(0, '#dc2626');
      grad.addColorStop(1, '#f97316');
    } else {
      grad.addColorStop(0, '#0a4da2');
      grad.addColorStop(1, '#3b9eff');
    }
    targetCtx.fillStyle = grad;
    targetCtx.fillRect(-ww / 2, -wh / 2, ww, barH);

    // Title text
    targetCtx.fillStyle = '#ffffff';
    targetCtx.font = `bold ${Math.max(10, Math.round(barH * 0.56))}px "JetBrains Mono", monospace`;
    targetCtx.textBaseline = 'middle';
    targetCtx.textAlign = 'left';
    const label = win.title.slice(0, 18);
    targetCtx.fillText(label, -ww / 2 + 6, -wh / 2 + barH / 2);

    // Window buttons _ □ ×
    targetCtx.textAlign = 'right';
    targetCtx.fillText('_ □ ×', ww / 2 - 6, -wh / 2 + barH / 2);

    // Inner content area
    const pad = 4;
    const ix = -ww / 2 + pad;
    const iy = -wh / 2 + barH + pad;
    const iw = ww - pad * 2;
    const ih = wh - barH - pad * 2;

    targetCtx.save();
    targetCtx.beginPath();
    targetCtx.rect(ix, iy, iw, ih);
    targetCtx.clip();

    // Decide content: previous shot memory or live PiP
    const useMemory =
      (state.windowMode === 'memory' && state.capturedShots.length > 0) ||
      (state.windowMode === 'mixed' && state.capturedShots.length > 0 && win.id % 2 === 0);

    if (useMemory) {
      const shotIdx = (state.capturedShots.length - 1 - (win.id % state.capturedShots.length));
      const shotCanvas = state.capturedShots[shotIdx];
      targetCtx.drawImage(shotCanvas, ix, iy, iw, ih);
    } else {
      // Live PiP zoomed view inside the floating window!
      targetCtx.translate(ix, iy);
      drawVideoCover(targetCtx, iw, ih, 1.35, win.cropOffsetX, win.cropOffsetY);
    }

    targetCtx.restore();

    // Inner border
    targetCtx.strokeStyle = '#0f172a';
    targetCtx.lineWidth = 1.5;
    targetCtx.strokeRect(ix, iy, iw, ih);

    targetCtx.restore();
  }

  // Draw Cute Vector Pet on Canvas
  function drawCutePet(targetCtx, pet, canvasW, canvasH) {
    const size = Math.max(42, canvasW * 0.095) * pet.scale;
    const px = pet.nx * canvasW;
    const py = pet.ny * canvasH;

    targetCtx.save();
    targetCtx.translate(px, py);
    targetCtx.rotate(pet.angle);

    // Soft white sticker outline
    targetCtx.shadowColor = 'rgba(15, 23, 42, 0.35)';
    targetCtx.shadowBlur = 6;
    targetCtx.shadowOffsetY = 3;

    const r = size * 0.44;
    targetCtx.lineWidth = 2.5;
    targetCtx.strokeStyle = '#0f172a';

    if (pet.type === 'cat') {
      // Ears
      targetCtx.fillStyle = '#fff7ed';
      targetCtx.beginPath();
      targetCtx.moveTo(-r * 0.85, -r * 0.2);
      targetCtx.lineTo(-r * 0.72, -r * 1.08);
      targetCtx.lineTo(-r * 0.15, -r * 0.7);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.stroke();

      targetCtx.beginPath();
      targetCtx.moveTo(r * 0.85, -r * 0.2);
      targetCtx.lineTo(r * 0.72, -r * 1.08);
      targetCtx.lineTo(r * 0.15, -r * 0.7);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.stroke();

      // Head
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();

      // Blush & eyes
      targetCtx.shadowColor = 'transparent';
      targetCtx.fillStyle = '#fda4af';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.5, r * 0.15, r * 0.16, 0, Math.PI * 2);
      targetCtx.arc(r * 0.5, r * 0.15, r * 0.16, 0, Math.PI * 2);
      targetCtx.fill();

      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.34, -r * 0.1, r * 0.1, 0, Math.PI * 2);
      targetCtx.arc(r * 0.34, -r * 0.1, r * 0.1, 0, Math.PI * 2);
      targetCtx.fill();

      // Cute w mouth
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.12, r * 0.15, r * 0.12, 0, Math.PI);
      targetCtx.arc(r * 0.12, r * 0.15, r * 0.12, 0, Math.PI);
      targetCtx.stroke();
    } else if (pet.type === 'dog') {
      // Shiba ears
      targetCtx.fillStyle = '#f59e0b';
      targetCtx.beginPath();
      targetCtx.moveTo(-r * 0.85, -r * 0.15);
      targetCtx.lineTo(-r * 0.75, -r * 1.05);
      targetCtx.lineTo(-r * 0.18, -r * 0.68);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.stroke();

      targetCtx.beginPath();
      targetCtx.moveTo(r * 0.85, -r * 0.15);
      targetCtx.lineTo(r * 0.75, -r * 1.05);
      targetCtx.lineTo(r * 0.18, -r * 0.68);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.stroke();

      // Head
      targetCtx.fillStyle = '#fbbf24';
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();

      targetCtx.shadowColor = 'transparent';
      // Cream muzzle
      targetCtx.fillStyle = '#fffbeb';
      targetCtx.beginPath();
      targetCtx.ellipse(0, r * 0.25, r * 0.62, r * 0.45, 0, 0, Math.PI * 2);
      targetCtx.fill();

      // Eyes & nose
      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.35, -r * 0.12, r * 0.1, 0, Math.PI * 2);
      targetCtx.arc(r * 0.35, -r * 0.12, r * 0.1, 0, Math.PI * 2);
      targetCtx.arc(0, r * 0.12, r * 0.12, 0, Math.PI * 2);
      targetCtx.fill();
    } else if (pet.type === 'bunny') {
      // Long ears
      targetCtx.fillStyle = '#fce7f3';
      targetCtx.beginPath();
      targetCtx.ellipse(-r * 0.38, -r * 1.08, r * 0.24, r * 0.56, -0.15, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.beginPath();
      targetCtx.ellipse(r * 0.38, -r * 1.08, r * 0.24, r * 0.56, 0.15, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();

      // Head
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();

      targetCtx.shadowColor = 'transparent';
      targetCtx.fillStyle = '#f472b6';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.45, r * 0.18, r * 0.15, 0, Math.PI * 2);
      targetCtx.arc(r * 0.45, r * 0.18, r * 0.15, 0, Math.PI * 2);
      targetCtx.fill();

      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.32, -r * 0.08, r * 0.1, 0, Math.PI * 2);
      targetCtx.arc(r * 0.32, -r * 0.08, r * 0.1, 0, Math.PI * 2);
      targetCtx.fill();
    } else if (pet.type === 'frog') {
      targetCtx.fillStyle = '#4ade80';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.48, -r * 0.72, r * 0.32, 0, Math.PI * 2);
      targetCtx.arc(r * 0.48, -r * 0.72, r * 0.32, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();

      targetCtx.beginPath();
      targetCtx.ellipse(0, 0, r * 1.05, r * 0.85, 0, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();

      targetCtx.shadowColor = 'transparent';
      targetCtx.fillStyle = '#fff';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.48, -r * 0.72, r * 0.18, 0, Math.PI * 2);
      targetCtx.arc(r * 0.48, -r * 0.72, r * 0.18, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.48, -r * 0.72, r * 0.09, 0, Math.PI * 2);
      targetCtx.arc(r * 0.48, -r * 0.72, r * 0.09, 0, Math.PI * 2);
      targetCtx.fill();

      // Big smile
      targetCtx.beginPath();
      targetCtx.arc(0, r * 0.05, r * 0.45, 0.15 * Math.PI, 0.85 * Math.PI);
      targetCtx.stroke();
    } else if (pet.type === 'bear') {
      targetCtx.fillStyle = '#a16207';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.68, -r * 0.68, r * 0.34, 0, Math.PI * 2);
      targetCtx.arc(r * 0.68, -r * 0.68, r * 0.34, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();

      targetCtx.beginPath();
      targetCtx.arc(0, 0, r, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();

      targetCtx.shadowColor = 'transparent';
      targetCtx.fillStyle = '#fde68a';
      targetCtx.beginPath();
      targetCtx.ellipse(0, r * 0.2, r * 0.45, r * 0.35, 0, 0, Math.PI * 2);
      targetCtx.fill();

      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.35, -r * 0.12, r * 0.1, 0, Math.PI * 2);
      targetCtx.arc(r * 0.35, -r * 0.12, r * 0.1, 0, Math.PI * 2);
      targetCtx.arc(0, r * 0.08, r * 0.12, 0, Math.PI * 2);
      targetCtx.fill();
    } else if (pet.type === 'chick') {
      targetCtx.fillStyle = '#fde047';
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();

      targetCtx.shadowColor = 'transparent';
      targetCtx.fillStyle = '#f97316';
      targetCtx.beginPath();
      targetCtx.moveTo(-r * 0.2, r * 0.1);
      targetCtx.lineTo(r * 0.2, r * 0.1);
      targetCtx.lineTo(0, r * 0.35);
      targetCtx.closePath();
      targetCtx.fill();

      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.34, -r * 0.1, r * 0.1, 0, Math.PI * 2);
      targetCtx.arc(r * 0.34, -r * 0.1, r * 0.1, 0, Math.PI * 2);
      targetCtx.fill();
    } else {
      // Alien Y2K
      targetCtx.fillStyle = '#34d399';
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();

      targetCtx.shadowColor = 'transparent';
      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath();
      targetCtx.ellipse(-r * 0.38, -r * 0.05, r * 0.22, r * 0.3, -0.3, 0, Math.PI * 2);
      targetCtx.ellipse(r * 0.38, -r * 0.05, r * 0.22, r * 0.3, 0.3, 0, Math.PI * 2);
      targetCtx.fill();
    }

    targetCtx.restore();
  }

  // Physics Update
  function updatePhysics(dt) {
    animTime += dt;

    // Update floating windows
    for (const win of floatingWindows) {
      if (dragTarget && dragTarget.kind === 'win' && dragTarget.ref === win) continue;
      win.nx += win.vx * dt;
      win.ny += win.vy * dt;

      if (win.nx < 0.2) { win.nx = 0.2; win.vx = Math.abs(win.vx); }
      if (win.nx > 0.8) { win.nx = 0.8; win.vx = -Math.abs(win.vx); }
      if (win.ny < 0.22) { win.ny = 0.22; win.vy = Math.abs(win.vy); }
      if (win.ny > 0.78) { win.ny = 0.78; win.vy = -Math.abs(win.vy); }

      if (state.windowMotion === 'spin-fast') {
        win.angle += dt * 1.6;
      } else if (state.windowMotion === 'float-spin') {
        win.angle = Math.sin(animTime * 1.5 + win.phase) * 0.24;
      } else {
        win.angle = Math.sin(animTime * 0.8 + win.phase) * 0.09;
      }
    }

    // Update pets
    for (const pet of petEntities) {
      if (dragTarget && dragTarget.kind === 'pet' && dragTarget.ref === pet) continue;

      if (state.petMotion === 'top-parade') {
        pet.nx += pet.vx * dt * 1.1;
        if (pet.nx < 0.1) { pet.nx = 0.1; pet.vx = Math.abs(pet.vx); }
        if (pet.nx > 0.9) { pet.nx = 0.9; pet.vx = -Math.abs(pet.vx); }
        pet.ny = 0.14 + Math.sin(animTime * 3.5 + pet.phase) * 0.05;
        pet.angle += dt * 2.4;
      } else if (state.petMotion === 'spin360') {
        pet.nx += pet.vx * dt;
        pet.ny += pet.vy * dt;
        if (pet.nx < 0.1) { pet.nx = 0.1; pet.vx = Math.abs(pet.vx); }
        if (pet.nx > 0.9) { pet.nx = 0.9; pet.vx = -Math.abs(pet.vx); }
        if (pet.ny < 0.12) { pet.ny = 0.12; pet.vy = Math.abs(pet.vy); }
        if (pet.ny > 0.88) { pet.ny = 0.88; pet.vy = -Math.abs(pet.vy); }
        pet.angle += dt * 3.2;
      } else {
        // orbit-bounce
        pet.nx += pet.vx * dt;
        pet.ny += pet.vy * dt;
        if (pet.nx < 0.1) { pet.nx = 0.1; pet.vx = Math.abs(pet.vx); }
        if (pet.nx > 0.9) { pet.nx = 0.9; pet.vx = -Math.abs(pet.vx); }
        if (pet.ny < 0.12) { pet.ny = 0.12; pet.vy = Math.abs(pet.vy); }
        if (pet.ny > 0.88) { pet.ny = 0.88; pet.vy = -Math.abs(pet.vy); }
        pet.angle = Math.sin(animTime * 3 + pet.phase) * 0.35;
      }
      pet.scale = 1 + Math.sin(animTime * 4 + pet.phase) * 0.08;
    }
  }

  // Render Live Frame
  function renderLoop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (state.cameraReady) {
      updatePhysics(dt);
      const w = liveCanvas.width;
      const h = liveCanvas.height;
      ctx.clearRect(0, 0, w, h);

      // 1. Base Camera Video
      drawVideoCover(ctx, w, h);

      // 2. Floating & Rotating Windows
      if (state.floatingWindowsOn) {
        for (const win of floatingWindows) {
          drawFloatingWindow(ctx, win, w, h);
        }
      }

      // 3. Cute Rotating & Moving Pets
      if (state.petsOn) {
        for (const pet of petEntities) {
          drawCutePet(ctx, pet, w, h);
        }
      }
    }
    requestAnimationFrame(renderLoop);
  }

  // Pointer/Touch Dragging on Live Canvas
  function getCanvasNormPos(e) {
    const rect = liveCanvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      nx: (clientX - rect.left) / rect.width,
      ny: (clientY - rect.top) / rect.height
    };
  }

  liveCanvas.addEventListener('pointerdown', (e) => {
    if (!state.cameraReady) return;
    const { nx, ny } = getCanvasNormPos(e);

    // Check pets first
    if (state.petsOn) {
      for (let i = petEntities.length - 1; i >= 0; i--) {
        const p = petEntities[i];
        if (Math.hypot(nx - p.nx, ny - p.ny) < 0.09) {
          dragTarget = { kind: 'pet', ref: p };
          dragOffset = { x: p.nx - nx, y: p.ny - ny };
          return;
        }
      }
    }

    // Check floating windows
    if (state.floatingWindowsOn) {
      for (let i = floatingWindows.length - 1; i >= 0; i--) {
        const w = floatingWindows[i];
        if (Math.abs(nx - w.nx) < w.nw / 2 && Math.abs(ny - w.ny) < w.nh / 2) {
          dragTarget = { kind: 'win', ref: w };
          dragOffset = { x: w.nx - nx, y: w.ny - ny };
          return;
        }
      }
    }
  });

  window.addEventListener('pointermove', (e) => {
    if (!dragTarget) return;
    const { nx, ny } = getCanvasNormPos(e);
    dragTarget.ref.nx = Math.max(0.08, Math.min(0.92, nx + dragOffset.x));
    dragTarget.ref.ny = Math.max(0.08, Math.min(0.92, ny + dragOffset.y));
  });

  window.addEventListener('pointerup', () => {
    dragTarget = null;
  });

  // Shot Count Required by Layout
  function getRequiredShots() {
    switch (state.layout) {
      case 'single': return 1;
      case 'strip3': return 3;
      case 'grid4':
      case 'strip4': return 4;
      default: return 3;
    }
  }

  // Capture Current Composite Frame
  function captureSingleFrame() {
    const shot = document.createElement('canvas');
    shot.width = liveCanvas.width;
    shot.height = liveCanvas.height;
    const sCtx = shot.getContext('2d');
    sCtx.drawImage(liveCanvas, 0, 0);
    return shot;
  }

  function triggerFlash() {
    flashOverlay.classList.add('flash');
    setTimeout(() => flashOverlay.classList.remove('flash'), 120);
  }

  function nextRandomAction() {
    state.currentActionIndex = (state.currentActionIndex + 1 + Math.floor(Math.random() * 3)) % FUNNY_ACTIONS.length;
    liveActionText.textContent = FUNNY_ACTIONS[state.currentActionIndex];
  }

  async function runCountdown(seconds, shotIndex, totalShots) {
    if (seconds <= 0) return;
    countdownOverlay.classList.remove('hidden');
    if (state.actionsOn) {
      actionPromptBadge.textContent = FUNNY_ACTIONS[state.currentActionIndex];
      actionPromptBadge.classList.remove('hidden');
    } else {
      actionPromptBadge.classList.add('hidden');
    }

    for (let s = seconds; s >= 1; s--) {
      countdownNumber.textContent = String(s);
      countdownNumber.style.animation = 'none';
      void countdownNumber.offsetWidth;
      countdownNumber.style.animation = 'popScale 0.45s ease';
      playTone(660, 0.08, 'sine', 0.1);
      await new Promise(r => setTimeout(r, 900));
    }
    countdownOverlay.classList.add('hidden');
  }

  async function startCaptureSession() {
    if (!state.cameraReady || state.isCapturing) return;
    state.isCapturing = true;
    state.capturedShots = [];
    btnCapture.disabled = true;
    btnResetSession.classList.remove('hidden');

    const total = getRequiredShots();
    const delaySec = parseInt(timerSelect.value, 10) || 0;
    shotProgressPill.classList.remove('hidden');

    for (let i = 0; i < total; i++) {
      shotProgressText.textContent = `Foto ${i + 1} / ${total}`;
      if (state.actionsOn && i > 0) {
        nextRandomAction();
      }
      await runCountdown(delaySec, i, total);
      triggerFlash();
      playShutterSound();
      const shotCanvas = captureSingleFrame();
      state.capturedShots.push(shotCanvas);

      if (i < total - 1) {
        await new Promise(r => setTimeout(r, 700));
      }
    }

    shotProgressPill.classList.add('hidden');
    playFinishChime();
    composeFinalResult();
    state.isCapturing = false;
    btnCapture.disabled = false;
  }

  // Theme & Layout Compositor
  function composeFinalResult() {
    const shots = state.capturedShots;
    if (!shots.length) return;

    const sampleW = shots[0].width;
    const sampleH = shots[0].height;
    const photoW = 720;
    const photoH = Math.round(photoW * (sampleH / sampleW));
    const pad = 34;
    const gap = 22;
    const headerH = 88;
    const footerH = 92;

    let totalW, totalH, cols, rows;
    if (state.layout === 'single') {
      cols = 1; rows = 1;
    } else if (state.layout === 'grid4') {
      cols = 2; rows = 2;
    } else if (state.layout === 'strip4') {
      cols = 1; rows = 4;
    } else {
      cols = 1; rows = 3;
    }

    const cellW = cols === 2 ? Math.round(photoW * 0.72) : photoW;
    const cellH = Math.round(cellW * (sampleH / sampleW));

    totalW = pad * 2 + cols * cellW + (cols - 1) * gap;
    totalH = headerH + pad + rows * cellH + (rows - 1) * gap + footerH;

    stripCanvas.width = totalW;
    stripCanvas.height = totalH;

    // 1. Background Theme
    const t = state.theme;
    if (t === 'tokicam-blue') {
      const g = stripCtx.createLinearGradient(0, 0, 0, totalH);
      g.addColorStop(0, '#0a4da2');
      g.addColorStop(1, '#1d82e6');
      stripCtx.fillStyle = g;
      stripCtx.fillRect(0, 0, totalW, totalH);
    } else if (t === 'tokimart') {
      stripCtx.fillStyle = '#f8f7f2';
      stripCtx.fillRect(0, 0, totalW, totalH);
      // Red top/bottom stripe
      stripCtx.fillStyle = '#e11d48';
      stripCtx.fillRect(0, 0, totalW, 14);
      stripCtx.fillRect(0, totalH - 14, totalW, 14);
    } else if (t === 'yellow-pop') {
      stripCtx.fillStyle = '#ffd43b';
      stripCtx.fillRect(0, 0, totalW, totalH);
    } else if (t === 'bestie-pastel') {
      const g = stripCtx.createLinearGradient(0, 0, totalW, totalH);
      g.addColorStop(0, '#fbcfe8');
      g.addColorStop(1, '#ddd6fe');
      stripCtx.fillStyle = g;
      stripCtx.fillRect(0, 0, totalW, totalH);
    } else if (t === 'arcade-neon') {
      stripCtx.fillStyle = '#13092b';
      stripCtx.fillRect(0, 0, totalW, totalH);
    } else {
      stripCtx.fillStyle = '#ffffff';
      stripCtx.fillRect(0, 0, totalW, totalH);
    }

    // 2. Header Branding
    const dateStr = new Date().toLocaleDateString('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });

    stripCtx.textBaseline = 'middle';
    if (t === 'tokicam-blue' || t === 'arcade-neon') {
      stripCtx.fillStyle = '#ffffff';
    } else {
      stripCtx.fillStyle = '#0f172a';
    }

    stripCtx.font = 'bold 34px "Fredoka", sans-serif';
    stripCtx.textAlign = 'left';
    const brandTitle = t === 'tokimart' ? 'TokiMart 🛒' : 'TOKIBOX! トキ';
    stripCtx.fillText(brandTitle, pad, headerH / 2 + 4);

    stripCtx.font = 'bold 18px "JetBrains Mono", monospace';
    stripCtx.textAlign = 'right';
    stripCtx.fillText(dateStr, totalW - pad, headerH / 2 + 4);

    // 3. Draw Each Photo Cell
    shots.forEach((shotCanvas, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = pad + col * (cellW + gap);
      const y = headerH + row * (cellH + gap);

      // Frame border per theme
      if (t === 'tokicam-blue') {
        // Retro OS window around each shot
        stripCtx.fillStyle = '#e2e8f0';
        stripCtx.fillRect(x - 4, y - 22, cellW + 8, cellH + 26);
        stripCtx.fillStyle = '#2563eb';
        stripCtx.fillRect(x - 4, y - 22, cellW + 8, 22);
        stripCtx.fillStyle = '#ffffff';
        stripCtx.font = 'bold 12px "JetBrains Mono", monospace';
        stripCtx.textAlign = 'left';
        stripCtx.fillText(WINDOW_TITLES[idx % WINDOW_TITLES.length], x + 4, y - 11);
      }

      stripCtx.drawImage(shotCanvas, x, y, cellW, cellH);

      stripCtx.lineWidth = 3;
      stripCtx.strokeStyle = t === 'arcade-neon' ? '#00f5d4' : '#0f172a';
      stripCtx.strokeRect(x, y, cellW, cellH);

      // TokiMart Yen Price Tag!
      if (t === 'tokimart') {
        const tagW = 86;
        const tagH = 32;
        const tx = x + cellW - tagW - 10;
        const ty = y + cellH - tagH - 10;
        stripCtx.fillStyle = '#ffffff';
        stripCtx.fillRect(tx, ty, tagW, tagH);
        stripCtx.strokeStyle = '#0f172a';
        stripCtx.lineWidth = 2.5;
        stripCtx.strokeRect(tx, ty, tagW, tagH);
        stripCtx.fillStyle = '#dc2626';
        stripCtx.font = 'bold 20px "JetBrains Mono", monospace';
        stripCtx.textAlign = 'center';
        stripCtx.fillText(PRICE_TAGS[idx % PRICE_TAGS.length], tx + tagW / 2, ty + tagH / 2 + 1);
      }
    });

    // 4. Footer Caption
    const footerY = totalH - footerH / 2;
    stripCtx.textAlign = 'center';
    stripCtx.fillStyle = (t === 'tokicam-blue' || t === 'arcade-neon') ? '#fde047' : '#0f172a';
    stripCtx.font = 'bold 26px "Fredoka", sans-serif';
    stripCtx.fillText(state.caption || 'TokiBox! Bestie Moment', totalW / 2, footerY - 8);

    stripCtx.font = 'bold 14px "JetBrains Mono", monospace';
    stripCtx.fillStyle = (t === 'tokicam-blue' || t === 'arcade-neon') ? '#cbd5e1' : '#475569';
    stripCtx.fillText('MADE WITH TOKIBOX PHOTOBOOTH ✨', totalW / 2, footerY + 20);

    const dataUrl = stripCanvas.toDataURL('image/png');
    state.lastResultDataUrl = dataUrl;
    state.sessionResults.unshift(dataUrl);
    renderSessionGallery();

    resultPreviewImg.src = dataUrl;
    resultModal.classList.remove('hidden');
  }

  function renderSessionGallery() {
    if (!state.sessionResults.length) return;
    sessionGallery.innerHTML = '';
    state.sessionResults.slice(0, 6).forEach((url) => {
      const img = document.createElement('img');
      img.src = url;
      img.className = 'gallery-thumb';
      img.alt = 'Hasil Foto';
      img.addEventListener('click', () => {
        state.lastResultDataUrl = url;
        resultPreviewImg.src = url;
        resultModal.classList.remove('hidden');
      });
      sessionGallery.appendChild(img);
    });
  }

  // Event Listeners
  btnStartCamera.addEventListener('click', startCamera);

  btnFlipCam.addEventListener('click', () => {
    state.facingMode = state.facingMode === 'user' ? 'environment' : 'user';
    state.mirrored = state.facingMode === 'user';
    btnMirror.classList.toggle('active', state.mirrored);
    if (state.cameraReady) startCamera();
  });

  btnMirror.addEventListener('click', () => {
    state.mirrored = !state.mirrored;
    btnMirror.classList.toggle('active', state.mirrored);
  });

  btnSound.addEventListener('click', () => {
    state.soundOn = !state.soundOn;
    btnSound.classList.toggle('active', state.soundOn);
  });

  btnActionToggle.addEventListener('click', () => {
    state.actionsOn = !state.actionsOn;
    btnActionToggle.classList.toggle('active', state.actionsOn);
    btnActionToggle.textContent = state.actionsOn ? '😜 Aksi Lucu: ON' : '😜 Aksi Lucu: OFF';
    liveActionBanner.classList.toggle('hidden', !state.actionsOn);
  });

  btnNewAction.addEventListener('click', nextRandomAction);
  btnCapture.addEventListener('click', startCaptureSession);

  btnResetSession.addEventListener('click', () => {
    state.capturedShots = [];
    shotProgressPill.classList.add('hidden');
  });

  // Tabs
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  // Layout options
  document.querySelectorAll('#layoutOptions .choice-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#layoutOptions .choice-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.layout = btn.dataset.layout;
    });
  });

  // Theme options
  document.querySelectorAll('#themeOptions .theme-card').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#themeOptions .theme-card').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.theme = btn.dataset.theme;
    });
  });

  // Floating Windows Controls
  toggleFloatingWindows.addEventListener('change', (e) => {
    state.floatingWindowsOn = e.target.checked;
  });

  document.querySelectorAll('#windowContentOptions .choice-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#windowContentOptions .choice-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.windowMode = btn.dataset.wmode;
    });
  });

  document.querySelectorAll('#windowCountOptions .choice-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#windowCountOptions .choice-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.windowCount = parseInt(btn.dataset.wcount, 10);
      initFloatingWindows();
    });
  });

  document.querySelectorAll('#windowMotionOptions .choice-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#windowMotionOptions .choice-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.windowMotion = btn.dataset.wmotion;
    });
  });

  // Pets Controls
  togglePets.addEventListener('change', (e) => {
    state.petsOn = e.target.checked;
  });

  document.querySelectorAll('#petSelectorGrid .pet-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      const pet = btn.dataset.pet;
      if (state.selectedPets.has(pet)) {
        if (state.selectedPets.size > 1) {
          state.selectedPets.delete(pet);
          btn.classList.remove('active');
        }
      } else {
        state.selectedPets.add(pet);
        btn.classList.add('active');
      }
      initPetEntities();
    });
  });

  document.querySelectorAll('#petMotionOptions .choice-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#petMotionOptions .choice-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.petMotion = btn.dataset.pmotion;
    });
  });

  // Filters & Caption
  document.querySelectorAll('#filterOptions .choice-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#filterOptions .choice-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.filter = btn.dataset.filter;
    });
  });

  customCaptionInput.addEventListener('input', (e) => {
    state.caption = e.target.value;
  });

  // Result Modal Actions
  btnCloseResult.addEventListener('click', () => resultModal.classList.add('hidden'));
  btnRetakeAll.addEventListener('click', () => {
    resultModal.classList.add('hidden');
    state.capturedShots = [];
  });

  btnDownloadResult.addEventListener('click', () => {
    if (!state.lastResultDataUrl) return;
    const a = document.createElement('a');
    a.href = state.lastResultDataUrl;
    a.download = `tokibox-${Date.now()}.png`;
    a.click();
  });

  btnShareResult.addEventListener('click', async () => {
    if (!state.lastResultDataUrl) return;
    try {
      const res = await fetch(state.lastResultDataUrl);
      const blob = await res.blob();
      const file = new File([blob], `tokibox-${Date.now()}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Hasil Foto TokiBox!',
          text: 'Lihat hasil fotobox aku di TokiBox! 📸✨',
          files: [file]
        });
      } else {
        btnDownloadResult.click();
      }
    } catch (_) {
      btnDownloadResult.click();
    }
  });

  // Init
  initFloatingWindows();
  initPetEntities();
  requestAnimationFrame(renderLoop);
})();
