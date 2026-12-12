// TokiBox! — Interactive Y2K Photobooth with AI Hand Control, 6 Window Styles, 8 Themes & Cute Pets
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

  const btnHandControl = document.getElementById('btnHandControl');
  const resolutionSelect = document.getElementById('resolutionSelect');
  const btnFlipCam = document.getElementById('btnFlipCam');
  const btnMirror = document.getElementById('btnMirror');
  const btnSound = document.getElementById('btnSound');

  const handStatusPill = document.getElementById('handStatusPill');
  const handStatusText = document.getElementById('handStatusText');
  const liveThumbStrip = document.getElementById('liveThumbStrip');

  const btnCapture = document.getElementById('btnCapture');
  const btnClearHandBoxes = document.getElementById('btnClearHandBoxes');
  const btnResetSession = document.getElementById('btnResetSession');
  const activeThemeLabel = document.getElementById('activeThemeLabel');
  const boxControlBar = document.getElementById('boxControlBar');
  const btnCaptureHandBox = document.getElementById('btnCaptureHandBox');
  const savedBoxesList = document.getElementById('savedBoxesList');
  const toggleAutoCaptureBox = document.getElementById('toggleAutoCaptureBox');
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
  const btnDownloadSingles = document.getElementById('btnDownloadSingles');
  const btnShareResult = document.getElementById('btnShareResult');
  const btnRetakeAll = document.getElementById('btnRetakeAll');

  const stageFrame = document.getElementById('stageFrame');
  const beautySmoothRange = document.getElementById('beautySmoothRange');
  const beautyBrightRange = document.getElementById('beautyBrightRange');
  const cameraZoomRange = document.getElementById('cameraZoomRange');
  const smoothValLabel = document.getElementById('smoothValLabel');
  const brightValLabel = document.getElementById('brightValLabel');
  const zoomValLabel = document.getElementById('zoomValLabel');
  const btnRingLight = document.getElementById('btnRingLight');
  const btnRosyGlow = document.getElementById('btnRosyGlow');

  // App State
  const state = {
    stream: null,
    facingMode: 'user',
    mirrored: true,
    soundOn: true,
    handControlOn: true,
    cameraReady: false,

    layout: 'strip3', // strip3, grid4, strip4, hero3, grid6, single
    theme: 'tokicam-blue',
    filter: 'none',
    particle: 'none', // none, sparkles, hearts, sakura, bubbles, confetti
    resolution: 1080, // 720, 1080, 2160
    beautySmooth: 30,
    beautyBright: 10,
    cameraZoom: 1.0,
    ringLight: false,
    rosyGlow: false,
    caption: 'Z-BOX! Bestie Moment',

    floatingWindowsOn: true,
    windowSpawnMode: 'hand-create', // hand-create | always
    autoCaptureBox: false, // Default false so it never shoots an empty box unexpectedly!
    windowStyle: 'win98', // win98, aqua, kawaii, mart, polaroid, cyber
    windowMode: 'glass', // glass, mixed, live, memory
    windowCount: 2,
    windowMotion: 'float-spin', // float-spin, spin-fast, gentle

    petsOn: true,
    selectedPets: new Set(['cat', 'dog', 'bunny']),
    petMotion: 'top-parade', // top-parade, orbit-bounce, spin360

    actionsOn: true,
    currentActionIndex: 0,

    isCapturing: false,
    capturedShots: [],
    sessionResults: [],
    lastResultDataUrl: null,
  };

  const FUNNY_ACTIONS = [
    '🫶 Pegang kotak melayang pakai 2 tangan & buat bentuk hati!',
    '✌️ Pose Peace Sign + kedip sebelah mata!',
    '😱 Ekspresi kaget seolah lihat diskon 99%!',
    '😜 Melet / Duck Face paling imut atau gokil!',
    '🖼️ Tahan kotak di depan wajah temanmu pakai tangan!',
    '🫂 Rangkul / peluk teman di sebelahmu!',
    '😎 Pose cool ala model majalah Y2K!',
    '🤪 Gaya bebas paling absurd selama 3 detik!',
    '👉👈 Tunjuk-tunjukan sama teman sambil senyum!',
    '🐾 Tirukan ekspresi pet lucu yang lagi berputar di atas!'
  ];

  const WINDOW_TITLES = [
    'favourite_person.jpg',
    'my_favourite_memory.jpg',
    'coolest_moment.jpg',
    'tokimart_special.png'
  ];

  const PRICE_TAGS = ['¥267', '¥426', '¥189', '¥792', '¥480', '¥264'];

  let floatingWindows = [];
  let petEntities = [];
  let dragTarget = null;
  let dragOffset = { x: 0, y: 0 };
  let animTime = 0;
  let lastFrameTime = performance.now();

  // Hand Tracking State
  let handsDetector = null;
  let handProcessing = false;
  let lastHandTime = 0;
  let detectedHands = []; // Array of { x, y, pinch, palmX, palmY }

  // Hand-created real-time box state (forming with 2 hands -> parked for 4s head-in -> captured!)
  const handBox = {
    active: false,
    phase: 'idle', // idle | forming | parked
    opacity: 0,
    nx: 0.5,
    ny: 0.5,
    nw: 0.28,
    nh: 0.24,
    scale: 1,
    angle: 0,
    lastSeenTime: 0,
    parkTimer: 0,
    cooldownUntil: 0,
    id: 0,
    title: 'my_favourite_memory.jpg',
    cropOffsetX: 0,
    cropOffsetY: 0,
    handControlled: true
  };

  let savedHandBoxes = []; // Pinned mini-photo boxes captured after 4s hold!
  let particles = Array.from({ length: 18 }, (_, i) => ({
    x: (i * 0.13) % 1,
    y: (i * 0.19) % 1,
    vy: 0.08 + (i % 4) * 0.03,
    vx: ((i % 2 === 0 ? 1 : -1) * 0.03),
    size: 16 + (i % 3) * 6,
    phase: i * 0.8
  }));

  // Web Audio API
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
    } catch (_) {}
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

  // Map normalized videoEl landmark (vx, vy in 0..1) -> normalized liveCanvas (cx, cy in 0..1)
  function mapVideoPointToCanvas(vx, vy) {
    const vw = videoEl.videoWidth || 1280;
    const vh = videoEl.videoHeight || 720;
    const cw = liveCanvas.width || 960;
    const ch = liveCanvas.height || 720;
    const effectiveZoom = state.cameraZoom || 1;
    const targetRatio = cw / ch;
    const videoRatio = vw / vh;

    let sw, sh;
    if (videoRatio > targetRatio) {
      sh = vh / effectiveZoom;
      sw = sh * targetRatio;
    } else {
      sw = vw / effectiveZoom;
      sh = sw / targetRatio;
    }
    const sx = (vw - sw) / 2;
    const sy = (vh - sh) / 2;

    let nx = (vx * vw - sx) / sw;
    const ny = (vy * vh - sy) / sh;
    if (state.mirrored) nx = 1 - nx;
    return { x: nx, y: ny };
  }

  // Unified Tasks-Vision AI (Face + Hands on ONE engine — no WASM conflicts!)
  const VISION_WASM = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm';
  const FACE_MODEL = 'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';
  const HAND_MODEL = 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
  let visionFileset = null;
  let faceLandmarker = null;
  let handLandmarker = null;
  let visionInitStarted = false;
  let visionStatus = 'idle'; // idle | loading | ready | error
  let faceCpuRetried = false;
  let handCpuRetried = false;
  let lastVisionTime = 0;
  let lastVisionTs = 0;
  let visionToggle = false;
  let detectedFaces = [];

  function faceOptions(delegate) {
    return {
      baseOptions: { modelAssetPath: FACE_MODEL, delegate },
      runningMode: 'VIDEO',
      numFaces: 2,
      minFaceDetectionConfidence: 0.4,
      minFacePresenceConfidence: 0.4,
      minTrackingConfidence: 0.4
    };
  }

  function handOptions(delegate) {
    return {
      baseOptions: { modelAssetPath: HAND_MODEL, delegate },
      runningMode: 'VIDEO',
      numHands: 4, // 2 people x 2 hands
      minHandDetectionConfidence: 0.5,
      minHandPresenceConfidence: 0.5,
      minTrackingConfidence: 0.5
    };
  }

  async function createWithFallback(Cls, optsFn) {
    try {
      return await Cls.createFromOptions(visionFileset, optsFn('GPU'));
    } catch (e) {
      console.warn('GPU delegate failed, using CPU:', e);
      return await Cls.createFromOptions(visionFileset, optsFn('CPU'));
    }
  }

  async function initVision() {
    if (visionInitStarted || !window.ZBoxVision) return;
    visionInitStarted = true;
    visionStatus = 'loading';
    try {
      const { FaceLandmarker, HandLandmarker, FilesetResolver } = window.ZBoxVision;
      visionFileset = await FilesetResolver.forVisionTasks(VISION_WASM);
      const [f, h] = await Promise.all([
        createWithFallback(FaceLandmarker, faceOptions).catch((e) => { console.warn('Face AI failed:', e); return null; }),
        createWithFallback(HandLandmarker, handOptions).catch((e) => { console.warn('Hand AI failed:', e); return null; })
      ]);
      faceLandmarker = f;
      handLandmarker = h;
      visionStatus = (f || h) ? 'ready' : 'error';
    } catch (e) {
      console.warn('Vision init failed:', e);
      visionStatus = 'error';
      visionInitStarted = false; // allow retry
    }
  }

  window.addEventListener('zbox-vision-ready', () => {
    if (state.cameraReady) initVision();
  });

  // Recreate a landmarker on CPU if GPU inference throws at runtime
  async function recreateOnCpu(kind) {
    try {
      const { FaceLandmarker, HandLandmarker } = window.ZBoxVision;
      if (kind === 'face') faceLandmarker = await FaceLandmarker.createFromOptions(visionFileset, faceOptions('CPU'));
      else handLandmarker = await HandLandmarker.createFromOptions(visionFileset, handOptions('CPU'));
    } catch (e) {
      console.warn('CPU recreate failed:', e);
    }
  }

  function runVisionDetection(now, needFace, needHands) {
    if (videoEl.readyState < 2 || now - lastVisionTime < 40) return;
    lastVisionTime = now;
    const ts = Math.max(Math.round(now), lastVisionTs + 1);
    lastVisionTs = ts;

    // Alternate face/hand frames when both are needed to keep FPS smooth on HP
    const doFace = needFace && faceLandmarker && (!needHands || !handLandmarker || visionToggle);
    const doHands = !doFace && needHands && handLandmarker;
    visionToggle = !visionToggle;

    if (doFace) {
      try {
        const res = faceLandmarker.detectForVideo(videoEl, ts);
        processFaceLandmarks(res.faceLandmarks);
      } catch (e) {
        if (!faceCpuRetried) {
          faceCpuRetried = true;
          const old = faceLandmarker;
          faceLandmarker = null;
          try { old.close(); } catch (_) {}
          recreateOnCpu('face');
        }
      }
    } else if (doHands) {
      try {
        const res = handLandmarker.detectForVideo(videoEl, ts);
        onHandResults({ multiHandLandmarks: res.landmarks || [] });
      } catch (e) {
        if (!handCpuRetried) {
          handCpuRetried = true;
          const old = handLandmarker;
          handLandmarker = null;
          try { old.close(); } catch (_) {}
          recreateOnCpu('hand');
        }
      }
    }
  }

  function updateFaceStatusPill() {
    handStatusPill.classList.remove('hidden');
    if (visionStatus === 'loading' || (!faceLandmarker && visionStatus !== 'error')) {
      handStatusPill.classList.remove('detected');
      handStatusText.textContent = '⏳ Memuat AI pelacak wajah...';
    } else if (!faceLandmarker) {
      handStatusPill.classList.remove('detected');
      handStatusText.textContent = '⚠️ AI wajah gagal dimuat, cek koneksi internet';
    } else if (detectedFaces.length) {
      handStatusPill.classList.add('detected');
      handStatusText.textContent = `😊 ${detectedFaces.length} wajah terdeteksi! Stiker menempel`;
    } else {
      handStatusPill.classList.remove('detected');
      handStatusText.textContent = '🙂 Arahkan wajah ke kamera ya!';
    }
  }

  function processFaceLandmarks(faces) {
    if (!faces || !faces.length) {
      detectedFaces = [];
      return;
    }
    detectedFaces = faces.map((lm) => {
      const forehead = mapVideoPointToCanvas(lm[10].x, lm[10].y);
      const chin = mapVideoPointToCanvas(lm[152].x, lm[152].y);
      const lEye = mapVideoPointToCanvas(lm[33].x, lm[33].y);
      const rEye = mapVideoPointToCanvas(lm[263].x, lm[263].y);
      const lCheek = mapVideoPointToCanvas(lm[205].x, lm[205].y);
      const rCheek = mapVideoPointToCanvas(lm[425].x, lm[425].y);

      const dx = rEye.x - lEye.x;
      const dy = rEye.y - lEye.y;
      let ang = Math.atan2(dy, dx);
      if (ang > Math.PI / 2) ang -= Math.PI;
      if (ang < -Math.PI / 2) ang += Math.PI;

      const eyeDist = Math.hypot(dx, dy);
      const faceH = Math.hypot(chin.x - forehead.x, chin.y - forehead.y);

      return {
        headX: forehead.x + Math.sin(ang) * faceH * 0.25,
        headY: forehead.y - Math.cos(ang) * faceH * 0.25,
        leftCheekX: lCheek.x,
        leftCheekY: lCheek.y,
        rightCheekX: rCheek.x,
        rightCheekY: rCheek.y,
        angle: ang,
        scale: Math.max(0.65, Math.min(1.6, eyeDist * 5.0))
      };
    }).sort((a, b) => a.headX - b.headX);
  }

  function onHandResults(results) {
    const landmarksList = results.multiHandLandmarks || [];
    detectedHands = landmarksList.map((lm) => {
      // Track all 5 fingertips: Thumb(4), Index(8), Middle(12), Ring(16), Pinky(20) + Palm(9)
      const idx = lm[8];
      const thumb = lm[4];
      const palm = lm[9];
      const pMapped = mapVideoPointToCanvas(palm.x, palm.y);
      const iMapped = mapVideoPointToCanvas(idx.x, idx.y);
      const tips = [4, 8, 12, 16, 20].map((tIdx) => mapVideoPointToCanvas(lm[tIdx].x, lm[tIdx].y));
      const pinchDist = Math.hypot(idx.x - thumb.x, idx.y - thumb.y);
      return {
        x: iMapped.x,
        y: iMapped.y,
        palmX: pMapped.x,
        palmY: pMapped.y,
        tips,
        pinch: pinchDist < 0.075
      };
    });

    const faceModeActive = state.petsOn && (state.petMotion === 'face-head' || state.petMotion === 'face-cheek');
    if (state.handControlOn && state.cameraReady && !faceModeActive) {
      handStatusPill.classList.remove('hidden');
      if (detectedHands.length >= 2) {
        handStatusPill.classList.add('detected');
        handStatusText.textContent = '🙌 2 Tangan terdeteksi! Pegang, miringkan & atur ukuran kotak!';
      } else if (detectedHands.length === 1) {
        handStatusPill.classList.add('detected');
        handStatusText.textContent = detectedHands[0].pinch
          ? '🤏 Jepit terdeteksi! Menggeser kotak...'
          : '🖐️ 1 Tangan terdeteksi! Gerakkan kotak atau angkat 2 tangan!';
      } else {
        handStatusPill.classList.remove('detected');
        handStatusText.textContent = '🖐️ Arahkan 1 atau 2 tangan ke kamera untuk gerakkan kotak!';
      }
    }
  }

  // Initialize Floating Windows
  function initFloatingWindows() {
    floatingWindows = [];
    for (let i = 0; i < state.windowCount; i++) {
      floatingWindows.push({
        id: i,
        nx: 0.28 + (i * 0.25) % 0.52,
        ny: 0.30 + (i % 2) * 0.26,
        vx: (i % 2 === 0 ? 1 : -1) * (0.07 + i * 0.025),
        vy: (i % 2 === 0 ? -1 : 1) * (0.055 + i * 0.02),
        nw: 0.34,
        nh: 0.30,
        scale: 1,
        angle: (i % 2 === 0 ? -0.1 : 0.12),
        phase: i * 2.1,
        title: WINDOW_TITLES[i % WINDOW_TITLES.length],
        cropOffsetX: (i * 0.14) - 0.1,
        cropOffsetY: (i % 2 === 0 ? -0.05 : 0.05),
        handControlled: false
      });
    }
  }

  // Initialize Pet Entities
  function initPetEntities() {
    const list = Array.from(state.selectedPets);
    petEntities = list.map((type, idx) => ({
      type,
      nx: 0.18 + ((idx * 0.24) % 0.72),
      ny: 0.14 + ((idx % 2) * 0.1),
      vx: (idx % 2 === 0 ? 1 : -1) * (0.11 + (idx % 3) * 0.03),
      vy: (idx % 2 === 0 ? 1 : -1) * (0.08 + (idx % 2) * 0.04),
      angle: 0,
      phase: idx * 1.7,
      scale: 1
    }));
  }

  // Camera Setup with selectable HD / FHD / 4K resolution
  async function startCamera() {
    cameraErrorMsg.classList.add('hidden');
    try {
      if (state.stream) {
        state.stream.getTracks().forEach(t => t.stop());
      }
      const resMap = {
        720: { w: 1280, h: 720 },
        1080: { w: 1920, h: 1080 },
        2160: { w: 3840, h: 2160 }
      };
      const chosen = resMap[state.resolution] || resMap[1080];
      const constraints = {
        audio: false,
        video: {
          facingMode: state.facingMode,
          width: { ideal: chosen.w },
          height: { ideal: chosen.h }
        }
      };
      state.stream = await navigator.mediaDevices.getUserMedia(constraints);
      videoEl.srcObject = state.stream;
      await videoEl.play();

      state.cameraReady = true;
      cameraStartOverlay.classList.add('hidden');
      btnCapture.disabled = false;
      if (state.handControlOn) handStatusPill.classList.remove('hidden');
      resizeLiveCanvas();
      initVision();
    } catch (err) {
      cameraErrorMsg.textContent = 'Tidak bisa mengakses kamera. Pastikan izin kamera aktif & gunakan HTTPS (atau localhost).';
      cameraErrorMsg.classList.remove('hidden');
    }
  }

  function resizeLiveCanvas() {
    const rect = liveCanvas.parentElement.getBoundingClientRect();
    const aspect = rect.width / Math.max(1, rect.height);
    // Keep EXACT display aspect so overlays (stickers, face/hand AR) line up perfectly
    const baseRes = state.resolution >= 2160 ? 1440 : state.resolution >= 1080 ? 1080 : 720;
    let cw, ch;
    if (aspect >= 1) {
      ch = baseRes;
      cw = Math.round(baseRes * aspect);
    } else {
      cw = baseRes;
      ch = Math.round(baseRes / aspect);
    }
    if (liveCanvas.width !== cw || liveCanvas.height !== ch) {
      liveCanvas.width = cw;
      liveCanvas.height = ch;
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
  }

  // Photo Ratio (Landscape / Widescreen / Square / Portrait) & Fullscreen
  const stageColumn = document.getElementById('stageColumn');
  const btnFullscreen = document.getElementById('btnFullscreen');
  if (!state.ratio) state.ratio = window.innerWidth <= 860 ? '3:4' : '4:3';

  function syncRatioChips() {
    document.querySelectorAll('#ratioOptions .ratio-chip').forEach((el) => {
      el.classList.toggle('active', el.dataset.ratio === state.ratio);
    });
  }

  function fitStageFrame() {
    const [rw, rh] = String(state.ratio || '4:3').split(':').map(Number);
    if (stageColumn.classList.contains('is-fullscreen')) {
      let used = 0;
      for (const child of stageColumn.children) {
        if (child === stageFrame || child.offsetParent === null) continue;
        used += child.offsetHeight + 10;
      }
      const availW = stageColumn.clientWidth - 24;
      const availH = stageColumn.clientHeight - 24 - used;
      const w = Math.max(160, Math.min(availW, (availH * rw) / rh));
      stageFrame.style.width = `${Math.round(w)}px`;
      stageFrame.style.height = `${Math.round((w * rh) / rw)}px`;
      stageFrame.style.aspectRatio = '';
    } else {
      stageFrame.style.width = '';
      stageFrame.style.height = '';
      stageFrame.style.aspectRatio = `${rw} / ${rh}`;
    }
    if (state.cameraReady) resizeLiveCanvas();
  }

  function setFullscreen(on) {
    stageColumn.classList.toggle('is-fullscreen', on);
    document.body.classList.toggle('no-scroll', on);
    btnFullscreen.innerHTML = on ? '✕ <span class="btn-label">Keluar</span>' : '⛶ <span class="btn-label">Layar Penuh</span>';
    try {
      if (on && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {});
      } else if (!on && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      }
    } catch (_) {}
    requestAnimationFrame(fitStageFrame);
    setTimeout(fitStageFrame, 300);
  }

  btnFullscreen.addEventListener('click', () => {
    setFullscreen(!stageColumn.classList.contains('is-fullscreen'));
  });

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && stageColumn.classList.contains('is-fullscreen')) {
      setFullscreen(false);
    } else {
      setTimeout(fitStageFrame, 150);
    }
  });

  document.querySelectorAll('#ratioOptions .ratio-chip').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.ratio = btn.dataset.ratio;
      syncRatioChips();
      fitStageFrame();
      if (typeof savePrefsToCookie === 'function') setTimeout(savePrefsToCookie, 50);
    });
  });

  window.addEventListener('orientationchange', () => setTimeout(fitStageFrame, 300));

  window.addEventListener('resize', () => {
    fitStageFrame();
  });

  function getCanvasFilterString(filterName) {
    switch (filterName) {
      case 'y2k-ccd': return 'contrast(1.16) saturate(1.28) sepia(0.14) brightness(1.04)';
      case 'kawaii': return 'brightness(1.08) contrast(0.95) saturate(1.24) hue-rotate(-6deg)';
      case 'pastel-dream': return 'brightness(1.12) contrast(0.9) saturate(1.18) sepia(0.08)';
      case 'vhs': return 'contrast(1.22) saturate(1.35) sepia(0.18) hue-rotate(-8deg)';
      case 'rainbow': return 'saturate(1.65) contrast(1.12) brightness(1.06)';
      case 'cyber': return 'contrast(1.2) saturate(1.35) hue-rotate(12deg) brightness(1.02)';
      case 'bw': return 'grayscale(1) contrast(1.22) brightness(1.04)';
      case 'warm': return 'sepia(0.26) saturate(1.3) brightness(1.05)';
      default: return 'none';
    }
  }

  function drawVideoCover(targetCtx, w, h, zoom = 1, offsetX = 0, offsetY = 0) {
    if (!videoEl.videoWidth || !videoEl.videoHeight) return;
    const vw = videoEl.videoWidth;
    const vh = videoEl.videoHeight;
    const effectiveZoom = zoom * (state.cameraZoom || 1);
    const targetRatio = w / h;
    const videoRatio = vw / vh;

    let sx, sy, sw, sh;
    if (videoRatio > targetRatio) {
      sh = vh / effectiveZoom;
      sw = sh * targetRatio;
    } else {
      sw = vw / effectiveZoom;
      sh = sw / targetRatio;
    }
    sx = (vw - sw) / 2 + offsetX * vw * 0.25;
    sy = (vh - sh) / 2 + offsetY * vh * 0.25;
    sx = Math.max(0, Math.min(vw - sw, sx));
    sy = Math.max(0, Math.min(vh - sh, sy));

    const baseFilter = getCanvasFilterString(state.filter);
    const brightVal = 1 + (state.beautyBright || 0) / 100;
    const combinedFilter = baseFilter === 'none'
      ? `brightness(${brightVal.toFixed(2)})`
      : `${baseFilter} brightness(${brightVal.toFixed(2)})`;

    targetCtx.save();
    targetCtx.filter = combinedFilter;
    if (state.mirrored) {
      targetCtx.translate(w, 0);
      targetCtx.scale(-1, 1);
    }
    targetCtx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, w, h);

    // Real-time Skin Smoothing & Soft-Focus Beauty Glow!
    if (state.beautySmooth > 0) {
      targetCtx.globalCompositeOperation = 'screen';
      targetCtx.globalAlpha = (state.beautySmooth / 100) * 0.34;
      targetCtx.filter = `${combinedFilter} blur(5px)`;
      targetCtx.drawImage(videoEl, sx, sy, sw, sh, 0, 0, w, h);
    }
    targetCtx.restore();

    // Optional Rosy Cheek / Warm Beauty Glow (wide duo-friendly coverage for 2 people!)
    if (state.rosyGlow) {
      targetCtx.save();
      const rg = targetCtx.createRadialGradient(w * 0.5, h * 0.5, w * 0.1, w * 0.5, h * 0.5, w * 0.85);
      rg.addColorStop(0, 'rgba(255, 165, 190, 0.16)');
      rg.addColorStop(1, 'rgba(255, 165, 190, 0.04)');
      targetCtx.fillStyle = rg;
      targetCtx.fillRect(0, 0, w, h);
      targetCtx.restore();
    }
  }

  // Draw Floating Window in 6 Distinct Styles!
  function drawFloatingWindow(targetCtx, win, canvasW, canvasH) {
    const ww = win.nw * canvasW * (win.scale || 1);
    const wh = win.nh * canvasH * (win.scale || 1);
    const cx = win.nx * canvasW;
    const cy = win.ny * canvasH;
    const style = state.windowStyle;

    targetCtx.save();
    targetCtx.translate(cx, cy);
    targetCtx.rotate(win.angle);

    // Subtle glow if hand controlled
    if (win.handControlled) {
      targetCtx.shadowColor = 'rgba(250, 204, 21, 0.75)';
      targetCtx.shadowBlur = 18;
    } else {
      targetCtx.shadowColor = 'rgba(15, 23, 42, 0.35)';
      targetCtx.shadowBlur = 8;
      targetCtx.shadowOffsetX = 4;
      targetCtx.shadowOffsetY = 4;
    }

    let ix, iy, iw, ih;

    const barH = Math.max(15, Math.round(wh * 0.12));
    const isGlassMode =
      state.windowMode === 'glass' ||
      (state.windowMode === 'mixed' && state.capturedShots.length === 0);

    // Outer frame & titlebar (thin, crisp, translucent-friendly like TokiCam!)
    let borderCol = '#3b82f6';
    let barStart = '#0a4da2';
    let barEnd = '#60a5fa';
    let titleLabel = win.title.slice(0, 17);
    let rightBtns = '_ □ ×';

    if (style === 'kawaii') {
      borderCol = '#f472b6'; barStart = '#ec4899'; barEnd = '#f9a8d4';
      titleLabel = '♡ kawaii_cam.exe'; rightBtns = '♡ ★ ×';
    } else if (style === 'mart') {
      borderCol = '#facc15'; barStart = '#dc2626'; barEnd = '#f97316';
      titleLabel = 'TokiMart'; rightBtns = PRICE_TAGS[win.id % PRICE_TAGS.length];
    } else if (style === 'cyber') {
      borderCol = '#00f5d4'; barStart = '#4c1d95'; barEnd = '#06b6d4';
      titleLabel = 'REC ● CAM_0' + (win.id + 1); rightBtns = '◈ ×';
    } else if (style === 'aqua') {
      borderCol = '#38bdf8'; barStart = '#0284c7'; barEnd = '#7dd3fc';
      titleLabel = 'aqua_frame.mov'; rightBtns = '● ● ●';
    } else if (style === 'polaroid') {
      borderCol = '#ffffff'; barStart = '#ffffff'; barEnd = '#f1f5f9';
      titleLabel = '✨ bestie snap'; rightBtns = '♡';
    }

    // Frame outer border (crisp, glossy, aesthetic Y2K glass frame)
    const frameThick = Math.max(4, Math.round(ww * 0.02));
    const rad = style === 'polaroid' ? 2 : 8;
    ix = -ww / 2 + frameThick;
    iy = -wh / 2 + barH;
    iw = ww - frameThick * 2;
    ih = wh - barH - frameThick;

    // Subtle outer glow
    targetCtx.save();
    targetCtx.beginPath();
    targetCtx.roundRect(-ww / 2, -wh / 2, ww, wh, rad);
    targetCtx.strokeStyle = win.phase === 'parked' ? '#fde047' : borderCol;
    targetCtx.lineWidth = frameThick * 1.4;
    targetCtx.stroke();
    targetCtx.restore();

    // Glossy top titlebar
    const grad = targetCtx.createLinearGradient(-ww / 2, -wh / 2, ww / 2, -wh / 2 + barH);
    grad.addColorStop(0, barStart);
    grad.addColorStop(1, barEnd);
    targetCtx.fillStyle = grad;
    targetCtx.beginPath();
    targetCtx.roundRect(-ww / 2, -wh / 2, ww, barH, [rad, rad, 0, 0]);
    targetCtx.fill();

    // Glossy top highlight strip
    targetCtx.fillStyle = 'rgba(255, 255, 255, 0.28)';
    targetCtx.beginPath();
    targetCtx.roundRect(-ww / 2 + 2, -wh / 2 + 1, ww - 4, barH * 0.42, [rad, rad, 0, 0]);
    targetCtx.fill();

    targetCtx.shadowColor = 'transparent';
    targetCtx.lineWidth = 1.5;
    targetCtx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
    targetCtx.beginPath();
    targetCtx.roundRect(-ww / 2, -wh / 2, ww, wh, rad);
    targetCtx.stroke();

    // Titlebar text + mini window buttons
    targetCtx.fillStyle = style === 'polaroid' ? '#0f172a' : '#ffffff';
    targetCtx.font = `bold ${Math.max(9, Math.round(barH * 0.54))}px "JetBrains Mono", monospace`;
    targetCtx.textBaseline = 'middle';
    targetCtx.textAlign = 'left';
    targetCtx.fillText(titleLabel, -ww / 2 + 8, -wh / 2 + barH / 2 + 1);
    targetCtx.textAlign = 'right';
    targetCtx.fillText(rightBtns, ww / 2 - 8, -wh / 2 + barH / 2 + 1);

    // Inner content area
    targetCtx.save();
    targetCtx.beginPath();
    targetCtx.rect(ix, iy, iw, ih);
    targetCtx.clip();

    const useMemory =
      (state.windowMode === 'memory' && state.capturedShots.length > 0) ||
      (state.windowMode === 'mixed' && state.capturedShots.length > 0 && win.id % 2 === 0);

    if (win.frozenCanvas) {
      targetCtx.drawImage(win.frozenCanvas, ix, iy, iw, ih);
    } else if (useMemory) {
      const shotIdx = state.capturedShots.length - 1 - (win.id % state.capturedShots.length);
      targetCtx.globalAlpha = 0.92;
      targetCtx.drawImage(state.capturedShots[shotIdx], ix, iy, iw, ih);
    } else if (isGlassMode) {
      // Translucent glass pane — see your face & hands right through it like in the video!
      targetCtx.fillStyle = style === 'kawaii'
        ? 'rgba(244, 114, 182, 0.12)'
        : style === 'mart'
          ? 'rgba(251, 146, 60, 0.14)'
          : 'rgba(186, 230, 253, 0.14)';
      targetCtx.fillRect(ix, iy, iw, ih);

      // Glossy diagonal glass reflection
      const sheen = targetCtx.createLinearGradient(ix, iy, ix + iw, iy + ih);
      sheen.addColorStop(0, 'rgba(255, 255, 255, 0.28)');
      sheen.addColorStop(0.45, 'rgba(255, 255, 255, 0.04)');
      sheen.addColorStop(1, 'rgba(255, 255, 255, 0.18)');
      targetCtx.fillStyle = sheen;
      targetCtx.fillRect(ix, iy, iw, ih);
    } else {
      targetCtx.translate(ix, iy);
      drawVideoCover(targetCtx, iw, ih, 1.32, win.cropOffsetX, win.cropOffsetY);
    }
    targetCtx.restore();

    targetCtx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    targetCtx.lineWidth = 1.2;
    targetCtx.strokeRect(ix, iy, iw, ih);
    targetCtx.restore();
  }

  // Draw Cute Pet with sparkles
  function drawCutePet(targetCtx, pet, canvasW, canvasH) {
    const size = Math.max(46, canvasW * 0.102) * (pet.scale || 1);
    const px = pet.nx * canvasW;
    const py = pet.ny * canvasH;

    targetCtx.save();
    targetCtx.translate(px, py);
    targetCtx.rotate(pet.angle);
    targetCtx.scale(pet.scaleX || 1, pet.scaleY || 1);

    // Glossy white vinyl sticker shadow
    targetCtx.shadowColor = 'rgba(15, 23, 42, 0.38)';
    targetCtx.shadowBlur = 8;
    targetCtx.shadowOffsetY = 4;

    const r = size * 0.44;
    targetCtx.lineWidth = 2.5;
    targetCtx.strokeStyle = '#0f172a';

    if (pet.type === 'cat') {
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
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();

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
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.12, r * 0.15, r * 0.12, 0, Math.PI);
      targetCtx.arc(r * 0.12, r * 0.15, r * 0.12, 0, Math.PI);
      targetCtx.stroke();
    } else if (pet.type === 'dog') {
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
      targetCtx.fillStyle = '#fbbf24';
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.shadowColor = 'transparent';
      targetCtx.fillStyle = '#fffbeb';
      targetCtx.beginPath();
      targetCtx.ellipse(0, r * 0.25, r * 0.62, r * 0.45, 0, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.fillStyle = '#0f172a';
      targetCtx.beginPath();
      targetCtx.arc(-r * 0.35, -r * 0.12, r * 0.1, 0, Math.PI * 2);
      targetCtx.arc(r * 0.35, -r * 0.12, r * 0.1, 0, Math.PI * 2);
      targetCtx.arc(0, r * 0.12, r * 0.12, 0, Math.PI * 2);
      targetCtx.fill();
    } else if (pet.type === 'bunny') {
      targetCtx.fillStyle = '#fce7f3';
      targetCtx.beginPath();
      targetCtx.ellipse(-r * 0.38, -r * 1.08, r * 0.24, r * 0.56, -0.15, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.beginPath();
      targetCtx.ellipse(r * 0.38, -r * 1.08, r * 0.24, r * 0.56, 0.15, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();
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
    } else if (pet.type === 'alien') {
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
    } else if (pet.type === 'bow') {
      targetCtx.fillStyle = '#f472b6';
      targetCtx.beginPath();
      targetCtx.ellipse(-r * 0.65, 0, r * 0.62, r * 0.44, -0.2, 0, Math.PI * 2);
      targetCtx.ellipse(r * 0.65, 0, r * 0.62, r * 0.44, 0.2, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.fillStyle = '#fbcfe8';
      targetCtx.beginPath();
      targetCtx.arc(0, 0, r * 0.3, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.restore();
      return;
    } else if (pet.type === 'crown') {
      targetCtx.fillStyle = '#facc15';
      targetCtx.beginPath();
      targetCtx.moveTo(-r * 0.9, r * 0.55);
      targetCtx.lineTo(-r * 1.0, -r * 0.45);
      targetCtx.lineTo(-r * 0.4, r * 0.05);
      targetCtx.lineTo(0, -r * 0.72);
      targetCtx.lineTo(r * 0.4, r * 0.05);
      targetCtx.lineTo(r * 1.0, -r * 0.45);
      targetCtx.lineTo(r * 0.9, r * 0.55);
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.fillStyle = '#f43f5e';
      targetCtx.beginPath();
      targetCtx.arc(0, r * 0.2, r * 0.14, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.restore();
      return;
    } else if (pet.type === 'glasses') {
      targetCtx.fillStyle = '#18181b';
      targetCtx.beginPath();
      targetCtx.roundRect(-r * 1.25, -r * 0.35, r * 1.08, r * 0.7, 6);
      targetCtx.roundRect(r * 0.17, -r * 0.35, r * 1.08, r * 0.7, 6);
      targetCtx.fill();
      targetCtx.strokeStyle = '#ffffff';
      targetCtx.lineWidth = 2;
      targetCtx.stroke();
      targetCtx.fillStyle = '#ffffff';
      targetCtx.fillRect(-r * 0.2, -r * 0.12, r * 0.4, r * 0.12);
      targetCtx.restore();
      return;
    } else if (pet.type === 'wingheart') {
      targetCtx.fillStyle = '#ffffff';
      targetCtx.beginPath();
      targetCtx.ellipse(-r * 0.85, -r * 0.1, r * 0.52, r * 0.3, -0.35, 0, Math.PI * 2);
      targetCtx.ellipse(r * 0.85, -r * 0.1, r * 0.52, r * 0.3, 0.35, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.fillStyle = '#f43f5e';
      targetCtx.beginPath();
      targetCtx.moveTo(0, r * 0.48);
      targetCtx.bezierCurveTo(-r * 0.9, -r * 0.25, -r * 0.5, -r * 0.85, 0, -r * 0.28);
      targetCtx.bezierCurveTo(r * 0.5, -r * 0.85, r * 0.9, -r * 0.25, 0, r * 0.48);
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.restore();
      return;
    } else if (pet.type === 'rainbow') {
      const cols = ['#f43f5e', '#fb923c', '#facc15', '#4ade80', '#38bdf8'];
      targetCtx.shadowColor = 'transparent';
      cols.forEach((c, i) => {
        targetCtx.strokeStyle = c;
        targetCtx.lineWidth = Math.max(3, r * 0.15);
        targetCtx.beginPath();
        targetCtx.arc(0, r * 0.35, r * (1.05 - i * 0.14), Math.PI, 0);
        targetCtx.stroke();
      });
      targetCtx.restore();
      return;
    } else if (pet.type === 'chromestar') {
      targetCtx.fillStyle = '#e0f2fe';
      targetCtx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        targetCtx.lineTo(Math.cos(a) * r * 1.1, Math.sin(a) * r * 1.1);
        targetCtx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.32, Math.sin(a + Math.PI / 4) * r * 0.32);
      }
      targetCtx.closePath();
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.restore();
      return;
    } else if (pet.type.startsWith('word-')) {
      const wordMap = {
        'word-bestie': { txt: 'BESTIE!', bg: '#fde047', fg: '#18181b' },
        'word-cute': { txt: 'CUTE ♡', bg: '#fbcfe8', fg: '#be185d' },
        'word-slay': { txt: 'SLAY ★', bg: '#a5f3fc', fg: '#0e7490' },
        'word-omg': { txt: 'OMG!!', bg: '#fda4af', fg: '#881337' },
        'word-love': { txt: 'LOVE U', bg: '#ddd6fe', fg: '#5b21b6' }
      };
      const cfg = wordMap[pet.type] || wordMap['word-bestie'];
      const bw = r * 2.7;
      const bh = r * 1.18;
      targetCtx.fillStyle = cfg.bg;
      targetCtx.beginPath();
      targetCtx.roundRect(-bw / 2, -bh / 2, bw, bh, 12);
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.shadowColor = 'transparent';
      targetCtx.fillStyle = cfg.fg;
      targetCtx.font = `bold ${Math.max(12, Math.round(r * 0.56))}px "Fredoka", sans-serif`;
      targetCtx.textAlign = 'center';
      targetCtx.textBaseline = 'middle';
      targetCtx.fillText(cfg.txt, 0, 1);
      targetCtx.restore();
      return;
    }

    // Sparkling anime eye catchlights + cute mini crown/bow accent
    targetCtx.shadowColor = 'transparent';
    targetCtx.fillStyle = '#ffffff';
    targetCtx.beginPath();
    targetCtx.arc(-r * 0.37, -r * 0.14, r * 0.045, 0, Math.PI * 2);
    targetCtx.arc(r * 0.31, -r * 0.14, r * 0.045, 0, Math.PI * 2);
    targetCtx.fill();

    // Cute mini floating pink heart/bow next to ear
    targetCtx.fillStyle = '#f43f5e';
    targetCtx.beginPath();
    targetCtx.arc(r * 0.72, -r * 0.82, r * 0.14, 0, Math.PI * 2);
    targetCtx.arc(r * 0.92, -r * 0.82, r * 0.14, 0, Math.PI * 2);
    targetCtx.fill();
    targetCtx.fillStyle = '#fde047';
    targetCtx.beginPath();
    targetCtx.arc(r * 0.82, -r * 0.82, r * 0.08, 0, Math.PI * 2);
    targetCtx.fill();

    targetCtx.restore();
  }

  // Physics + Hand Gesture Control
  function updatePhysics(dt) {
    animTime += dt;

    // Reset handControlled flags
    floatingWindows.forEach(w => (w.handControlled = false));

    // Real-time Two-Hand Box Creation Flow:
    // 1) 2 hands present -> 'forming' (follows hands, scales & tilts)
    // 2) Hands lowered   -> 'parked' (STAYS STILL in place for 4s so you can move your head inside & capture!)
    if (state.floatingWindowsOn && state.windowSpawnMode === 'hand-create') {
      if (state.handControlOn && detectedHands.length >= 2 && animTime > handBox.cooldownUntil && handBox.phase !== 'parked') {
        const h1 = detectedHands[0];
        const h2 = detectedHands[1];
        const midX = (h1.palmX + h2.palmX) / 2;
        const midY = (h1.palmY + h2.palmY) / 2;
        const dx = h2.palmX - h1.palmX;
        const dy = h2.palmY - h1.palmY;
        let ang = Math.atan2(dy, dx);
        if (ang > Math.PI / 2) ang -= Math.PI;
        if (ang < -Math.PI / 2) ang += Math.PI;

        const targetW = Math.max(0.18, Math.min(0.80, Math.abs(dx) * 1.18));
        const targetH = Math.max(0.16, Math.min(0.68, Math.max(Math.abs(dy) * 1.15, targetW * 0.78)));

        if (!handBox.active) {
          handBox.nx = midX;
          handBox.ny = midY;
          handBox.nw = targetW * 0.6;
          handBox.nh = targetH * 0.6;
          handBox.angle = ang;
          handBox.active = true;
        } else {
          handBox.nx += (midX - handBox.nx) * 0.42;
          handBox.ny += (midY - handBox.ny) * 0.42;
          handBox.nw += (targetW - handBox.nw) * 0.35;
          handBox.nh += (targetH - handBox.nh) * 0.35;
          handBox.angle += (ang - handBox.angle) * 0.35;
        }
        handBox.phase = 'forming';
        handBox.parkTimer = 0;
        handBox.opacity = Math.min(1, handBox.opacity + dt * 6);
        handBox.lastSeenTime = animTime;
      } else if (handBox.active) {
        // Hands removed -> PARK the box right there!
        if (handBox.phase === 'forming') {
          handBox.phase = 'parked';
          handBox.parkTimer = 0;
          renderBoxControlBar();
        }
        if (handBox.phase === 'parked') {
          handBox.opacity = 1;
          if (state.autoCaptureBox) {
            handBox.parkTimer += dt;
            if (handBox.parkTimer >= 4.0) {
              captureHandBoxMoment();
              handBox.active = false;
              handBox.phase = 'idle';
              handBox.parkTimer = 0;
              handBox.opacity = 0;
              handBox.cooldownUntil = animTime + 1.5;
              renderBoxControlBar();
            }
          }
        }
      }
    }

    // Update live particles
    if (state.particle !== 'none') {
      for (const pt of particles) {
        pt.y += pt.vy * dt;
        pt.x += Math.sin(animTime * 2 + pt.phase) * 0.04 * dt;
        if (pt.y > 1.08) {
          pt.y = -0.06;
          pt.x = Math.random();
        }
      }
    }

    // Apply Hand Tracking Control to Always-Floating Windows (Supports 2 People / up to 4 Hands!)
    if (state.handControlOn && state.floatingWindowsOn && state.windowSpawnMode === 'always' && floatingWindows.length > 0 && detectedHands.length > 0) {
      const sortedHands = [...detectedHands].sort((a, b) => a.palmX - b.palmX);
      if (sortedHands.length >= 4 && floatingWindows.length >= 2) {
        // Two people each holding a floating window with 2 hands!
        [[0, 1, 0], [2, 3, 1]].forEach(([i1, i2, wIdx]) => {
          const h1 = sortedHands[i1], h2 = sortedHands[i2], win = floatingWindows[wIdx];
          const midX = (h1.palmX + h2.palmX) / 2, midY = (h1.palmY + h2.palmY) / 2;
          const dx = h2.palmX - h1.palmX, dy = h2.palmY - h1.palmY;
          let ang = Math.atan2(dy, dx);
          if (ang > Math.PI / 2) ang -= Math.PI;
          if (ang < -Math.PI / 2) ang += Math.PI;
          win.nx += (midX - win.nx) * 0.35;
          win.ny += (midY - win.ny) * 0.35;
          win.angle += (ang - win.angle) * 0.3;
          win.scale += (Math.max(0.7, Math.min(1.65, Math.hypot(dx, dy) * 2.3)) - (win.scale || 1)) * 0.25;
          win.handControlled = true;
        });
      } else if (sortedHands.length >= 2) {
        const h1 = sortedHands[0], h2 = sortedHands[1], win = floatingWindows[0];
        const midX = (h1.palmX + h2.palmX) / 2, midY = (h1.palmY + h2.palmY) / 2;
        const dx = h2.palmX - h1.palmX, dy = h2.palmY - h1.palmY;
        let ang = Math.atan2(dy, dx);
        if (ang > Math.PI / 2) ang -= Math.PI;
        if (ang < -Math.PI / 2) ang += Math.PI;

        win.nx += (midX - win.nx) * 0.35;
        win.ny += (midY - win.ny) * 0.35;
        win.angle += (ang - win.angle) * 0.3;
        const targetScale = Math.max(0.7, Math.min(1.65, Math.hypot(dx, dy) * 2.3));
        win.scale += (targetScale - (win.scale || 1)) * 0.25;
        win.handControlled = true;
      } else {
        const h = sortedHands[0];
        let nearest = floatingWindows[0], bestDist = Infinity;
        for (const w of floatingWindows) {
          const d = Math.hypot(h.x - w.nx, h.y - w.ny);
          if (d < bestDist) { bestDist = d; nearest = w; }
        }
        if (bestDist < 0.38 || h.pinch) {
          nearest.nx += (h.x - nearest.nx) * 0.32;
          nearest.ny += (h.y - nearest.ny) * 0.32;
          nearest.handControlled = true;
        }
      }
    }

    // Autonomous float/spin for windows not currently held by hand or pointer
    for (const win of floatingWindows) {
      if (win.handControlled) continue;
      if (dragTarget && dragTarget.kind === 'win' && dragTarget.ref === win) continue;

      win.scale += (1 - (win.scale || 1)) * 0.08;
      win.nx += win.vx * dt;
      win.ny += win.vy * dt;

      if (win.nx < 0.2) { win.nx = 0.2; win.vx = Math.abs(win.vx); }
      if (win.nx > 0.8) { win.nx = 0.8; win.vx = -Math.abs(win.vx); }
      if (win.ny < 0.22) { win.ny = 0.22; win.vy = Math.abs(win.vy); }
      if (win.ny > 0.78) { win.ny = 0.78; win.vy = -Math.abs(win.vy); }

      if (state.windowMotion === 'spin-fast') {
        win.angle += dt * 1.7;
      } else if (state.windowMotion === 'float-spin') {
        win.angle = Math.sin(animTime * 1.5 + win.phase) * 0.24;
      } else {
        win.angle = Math.sin(animTime * 0.8 + win.phase) * 0.09;
      }
    }

    // Update pets & stickers with 7 dynamic / AR face-tracking modes
    for (let idx = 0; idx < petEntities.length; idx++) {
      const pet = petEntities[idx];
      if (dragTarget && dragTarget.kind === 'pet' && dragTarget.ref === pet) continue;

      pet.scaleX = 1;
      pet.scaleY = 1;

      if (state.petMotion === 'face-head') {
        if (detectedFaces.length > 0) {
          const face = detectedFaces[idx % detectedFaces.length];
          const perFaceIdx = Math.floor(idx / detectedFaces.length);
          const countOnFace = Math.ceil((petEntities.length - (idx % detectedFaces.length)) / detectedFaces.length);
          const spread = (perFaceIdx - (countOnFace - 1) / 2) * 0.08 * face.scale;
          const targetX = face.headX + Math.cos(face.angle) * spread;
          const targetY = face.headY + Math.sin(face.angle) * spread - Math.abs(Math.sin(animTime * 3 + pet.phase)) * 0.015;
          pet.nx += (Math.max(0.06, Math.min(0.94, targetX)) - pet.nx) * 0.35;
          pet.ny += (Math.max(0.06, Math.min(0.94, targetY)) - pet.ny) * 0.35;
          pet.angle += (face.angle - pet.angle) * 0.35;
          pet.scale = face.scale * 0.9;
        } else {
          pet.ny = 0.14 + Math.sin(animTime * 3 + pet.phase) * 0.03;
          pet.angle = Math.sin(animTime * 2 + pet.phase) * 0.15;
        }
      } else if (state.petMotion === 'face-cheek') {
        if (detectedFaces.length > 0) {
          const face = detectedFaces[idx % detectedFaces.length];
          const perFaceIdx = Math.floor(idx / detectedFaces.length);
          const onLeft = perFaceIdx % 2 === 0;
          const baseX = onLeft ? face.leftCheekX : face.rightCheekX;
          const baseY = onLeft ? face.leftCheekY : face.rightCheekY;
          const offset = Math.floor(perFaceIdx / 2) * 0.035;
          pet.nx += (baseX + (onLeft ? -offset : offset) - pet.nx) * 0.45;
          pet.ny += (baseY - pet.ny) * 0.45;
          pet.angle += (face.angle - pet.angle) * 0.35;
          pet.scale = face.scale * 0.66;
        } else {
          pet.nx += (0.5 + Math.cos(animTime + pet.phase) * 0.15 - pet.nx) * 0.08;
          pet.ny += (0.52 + Math.sin(animTime + pet.phase) * 0.08 - pet.ny) * 0.08;
          pet.angle = Math.sin(animTime * 2 + pet.phase) * 0.15;
        }
      } else if (state.petMotion === 'hand-follow') {
        if (detectedHands.length > 0) {
          // Flatten all fingertips across all detected hands (up to 4 hands x 5 fingers = 20 tips!)
          const allTips = [];
          for (const h of detectedHands) {
            if (h.tips && h.tips.length) allTips.push(...h.tips);
            else allTips.push({ x: h.x, y: h.y });
          }
          const tip = allTips[idx % allTips.length];
          const extraRing = Math.floor(idx / allTips.length) * 0.04;
          const targetX = tip.x + Math.cos(animTime * 2 + pet.phase) * extraRing;
          const targetY = tip.y - 0.02 + Math.sin(animTime * 3 + pet.phase) * 0.015;
          pet.nx += (Math.max(0.05, Math.min(0.95, targetX)) - pet.nx) * 0.45;
          pet.ny += (Math.max(0.05, Math.min(0.95, targetY)) - pet.ny) * 0.45;
          pet.angle = Math.sin(animTime * 4 + pet.phase) * 0.25;
          pet.scale = 0.78 + Math.sin(animTime * 5 + pet.phase) * 0.08;
        } else {
          pet.angle = Math.sin(animTime * 2 + pet.phase) * 0.15;
        }
      } else if (state.petMotion === 'top-parade') {
        pet.nx += pet.vx * dt * 1.15;
        if (pet.nx < 0.1) { pet.nx = 0.1; pet.vx = Math.abs(pet.vx); }
        if (pet.nx > 0.9) { pet.nx = 0.9; pet.vx = -Math.abs(pet.vx); }
        pet.ny = 0.13 + Math.sin(animTime * 3.8 + pet.phase) * 0.045;
        pet.angle += dt * 2.8;
        pet.scale = 1 + Math.sin(animTime * 4 + pet.phase) * 0.08;
      } else if (state.petMotion === 'halo-orbit') {
        const theta = animTime * 1.45 + pet.phase;
        pet.nx = 0.5 + Math.cos(theta) * 0.34;
        pet.ny = 0.5 + Math.sin(theta) * 0.30;
        pet.angle = Math.sin(animTime * 4 + pet.phase) * 0.25;
        pet.scale = 1 + Math.sin(animTime * 3 + pet.phase) * 0.1;
      } else if (state.petMotion === 'squash-bounce') {
        pet.nx += pet.vx * dt * 1.1;
        if (pet.nx < 0.1) { pet.nx = 0.1; pet.vx = Math.abs(pet.vx); }
        if (pet.nx > 0.9) { pet.nx = 0.9; pet.vx = -Math.abs(pet.vx); }
        const jump = Math.abs(Math.sin(animTime * 4.2 + pet.phase));
        pet.ny = 0.82 - jump * 0.58;
        const squash = jump < 0.15 ? 1.22 : 0.94;
        pet.scaleX = squash;
        pet.scaleY = 2 - squash;
        pet.angle = Math.sin(animTime * 4.2 + pet.phase) * 0.22;
        pet.scale = 1;
      } else if (state.petMotion === 'zigzag-fly') {
        pet.nx += pet.vx * dt * 1.35;
        if (pet.nx < 0.08) { pet.nx = 0.08; pet.vx = Math.abs(pet.vx); }
        if (pet.nx > 0.92) { pet.nx = 0.92; pet.vx = -Math.abs(pet.vx); }
        pet.ny = 0.5 + Math.sin(animTime * 3.2 + pet.phase) * 0.34;
        pet.angle = Math.cos(animTime * 3.2 + pet.phase) * 0.4;
        pet.scale = 1 + Math.sin(animTime * 5 + pet.phase) * 0.1;
      } else {
        // spin360
        pet.nx += pet.vx * dt;
        pet.ny += pet.vy * dt;
        if (pet.nx < 0.1) { pet.nx = 0.1; pet.vx = Math.abs(pet.vx); }
        if (pet.nx > 0.9) { pet.nx = 0.9; pet.vx = -Math.abs(pet.vx); }
        if (pet.ny < 0.12) { pet.ny = 0.12; pet.vy = Math.abs(pet.vy); }
        if (pet.ny > 0.88) { pet.ny = 0.88; pet.vy = -Math.abs(pet.vy); }
        pet.angle += dt * 3.6;
        pet.scale = 1 + Math.sin(animTime * 4 + pet.phase) * 0.08;
      }
    }
  }

    // Capture helper: freezes the exact region inside handBox into savedHandBoxes!
  function captureHandBoxMoment() {
    if (!state.cameraReady) return;
    const w = liveCanvas.width;
    const h = liveCanvas.height;

    // Render clean base camera frame first
    const base = document.createElement('canvas');
    base.width = w;
    base.height = h;
    const bCtx = base.getContext('2d');
    drawVideoCover(bCtx, w, h);

    // Crop the region inside handBox
    const boxW = Math.max(80, Math.round(handBox.nw * w));
    const boxH = Math.max(60, Math.round(handBox.nh * h));
    const frozen = document.createElement('canvas');
    frozen.width = boxW;
    frozen.height = boxH;
    const fCtx = frozen.getContext('2d');

    fCtx.save();
    fCtx.translate(boxW / 2, boxH / 2);
    fCtx.rotate(-handBox.angle);
    fCtx.drawImage(base, -handBox.nx * w, -handBox.ny * h);
    fCtx.restore();

    playShutterSound();
    triggerFlash();

    savedHandBoxes.push({
      id: savedHandBoxes.length,
      nx: handBox.nx,
      ny: handBox.ny,
      nw: handBox.nw,
      nh: handBox.nh,
      scale: 1,
      angle: handBox.angle,
      title: WINDOW_TITLES[savedHandBoxes.length % WINDOW_TITLES.length],
      frozenCanvas: frozen,
      handControlled: false
    });
    if (savedHandBoxes.length > 4) savedHandBoxes.shift();
    btnClearHandBoxes.classList.remove('hidden');
    renderBoxControlBar();
  }

  function renderBoxControlBar() {
    const hasParked = handBox.active && handBox.phase === 'parked';
    const hasSaved = savedHandBoxes.length > 0;

    if (!hasParked && !hasSaved) {
      boxControlBar.classList.add('hidden');
      btnClearHandBoxes.classList.add('hidden');
      return;
    }

    boxControlBar.classList.remove('hidden');
    btnCaptureHandBox.classList.toggle('hidden', !hasParked);
    btnClearHandBoxes.classList.toggle('hidden', !hasSaved);

    savedBoxesList.innerHTML = '';
    if (hasParked) {
      const chip = document.createElement('span');
      chip.className = 'saved-box-chip';
      chip.style.background = '#fef08a';
      chip.innerHTML = `<span>🎯 Kotak Siap</span>`;
      const del = document.createElement('button');
      del.textContent = '×';
      del.title = 'Hapus kotak aktif ini';
      del.onclick = () => {
        handBox.active = false;
        handBox.phase = 'idle';
        handBox.parkTimer = 0;
        handBox.opacity = 0;
        renderBoxControlBar();
      };
      chip.appendChild(del);
      savedBoxesList.appendChild(chip);
    }

    savedHandBoxes.forEach((b, idx) => {
      const chip = document.createElement('span');
      chip.className = 'saved-box-chip';
      chip.innerHTML = `<span>🖼️ Kotak #${idx + 1}</span>`;
      const del = document.createElement('button');
      del.textContent = '×';
      del.title = `Hapus Kotak #${idx + 1}`;
      del.onclick = () => {
        savedHandBoxes.splice(idx, 1);
        renderBoxControlBar();
      };
      chip.appendChild(del);
      savedBoxesList.appendChild(chip);
    });
  }

  // Custom Vector Particle Renderer (Glowing Y2K Sparkles, Glossy Hearts, Sakura, Bubbles, Confetti)
  function drawVectorParticle(targetCtx, pt, w, h) {
    const px = pt.x * w;
    const py = pt.y * h;
    const s = pt.size * 0.72;
    const rot = animTime * 1.8 + pt.phase;
    const type = state.particle;

    targetCtx.save();
    targetCtx.translate(px, py);
    targetCtx.rotate(rot);

    if (type === 'sparkles') {
      const tw = 0.75 + Math.sin(animTime * 5 + pt.phase) * 0.35;
      targetCtx.scale(tw, tw);
      targetCtx.shadowColor = '#fde047';
      targetCtx.shadowBlur = 12;
      targetCtx.fillStyle = pt.phase % 2 > 1 ? '#fef08a' : '#ffffff';
      targetCtx.beginPath();
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        targetCtx.lineTo(Math.cos(ang) * s, Math.sin(ang) * s);
        targetCtx.lineTo(Math.cos(ang + Math.PI / 4) * s * 0.28, Math.sin(ang + Math.PI / 4) * s * 0.28);
      }
      targetCtx.closePath();
      targetCtx.fill();
    } else if (type === 'hearts') {
      const hs = s * 0.75;
      targetCtx.shadowColor = 'rgba(244, 63, 94, 0.5)';
      targetCtx.shadowBlur = 8;
      const g = targetCtx.createLinearGradient(0, -hs, 0, hs);
      g.addColorStop(0, '#fb7185');
      g.addColorStop(1, '#e11d48');
      targetCtx.fillStyle = g;
      targetCtx.beginPath();
      targetCtx.moveTo(0, hs * 0.35);
      targetCtx.bezierCurveTo(-hs, -hs * 0.35, -hs * 0.55, -hs, 0, -hs * 0.35);
      targetCtx.bezierCurveTo(hs * 0.55, -hs, hs, -hs * 0.35, 0, hs * 0.35);
      targetCtx.fill();
      targetCtx.fillStyle = 'rgba(255,255,255,0.65)';
      targetCtx.beginPath();
      targetCtx.arc(-hs * 0.28, -hs * 0.36, hs * 0.14, 0, Math.PI * 2);
      targetCtx.fill();
    } else if (type === 'sakura') {
      const g = targetCtx.createLinearGradient(-s, -s, s, s);
      g.addColorStop(0, '#fbcfe8');
      g.addColorStop(1, '#f472b6');
      targetCtx.fillStyle = g;
      targetCtx.beginPath();
      targetCtx.moveTo(0, -s * 0.75);
      targetCtx.quadraticCurveTo(s * 0.7, -s * 0.2, 0, s * 0.75);
      targetCtx.quadraticCurveTo(-s * 0.7, -s * 0.2, 0, -s * 0.75);
      targetCtx.fill();
    } else if (type === 'bubbles') {
      targetCtx.strokeStyle = 'rgba(186, 230, 253, 0.9)';
      targetCtx.lineWidth = 2;
      targetCtx.fillStyle = 'rgba(240, 249, 255, 0.18)';
      targetCtx.beginPath();
      targetCtx.arc(0, 0, s * 0.72, 0, Math.PI * 2);
      targetCtx.fill();
      targetCtx.stroke();
      targetCtx.fillStyle = 'rgba(255,255,255,0.85)';
      targetCtx.beginPath();
      targetCtx.arc(-s * 0.26, -s * 0.26, s * 0.16, 0, Math.PI * 2);
      targetCtx.fill();
    } else if (type === 'confetti') {
      const cols = ['#f43f5e', '#fde047', '#38bdf8', '#4ade80', '#c084fc'];
      targetCtx.fillStyle = cols[Math.floor(pt.phase * 3) % cols.length];
      targetCtx.fillRect(-s * 0.55, -s * 0.22, s * 1.1, s * 0.44);
    }

    targetCtx.restore();
  }


  function renderSceneToContext(targetCtx, w, h, showHandCursors) {
    targetCtx.clearRect(0, 0, w, h);
    drawVideoCover(targetCtx, w, h);

    // Subtle filter overlays (VHS scanlines / Kawaii blush)
    if (state.filter === 'vhs') {
      targetCtx.fillStyle = 'rgba(0, 0, 0, 0.14)';
      for (let sy = 0; sy < h; sy += 6) {
        targetCtx.fillRect(0, sy, w, 2);
      }
    } else if (state.filter === 'kawaii') {
      const vg = targetCtx.createRadialGradient(w / 2, h / 2, w * 0.25, w / 2, h / 2, w * 0.72);
      vg.addColorStop(0, 'rgba(255,182,193,0)');
      vg.addColorStop(1, 'rgba(255,105,180,0.22)');
      targetCtx.fillStyle = vg;
      targetCtx.fillRect(0, 0, w, h);
    }

    // 1. Pinned / Saved Hand Boxes (stay until session ends or cleared!)
    if (state.floatingWindowsOn) {
      for (const sbox of savedHandBoxes) {
        drawFloatingWindow(targetCtx, sbox, w, h);
      }

      if (state.windowSpawnMode === 'hand-create') {
        if (handBox.active && handBox.opacity > 0.02) {
          targetCtx.save();
          targetCtx.globalAlpha = handBox.opacity;
          drawFloatingWindow(targetCtx, handBox, w, h);
          targetCtx.restore();

          // Draw status pill when parked so user can move head inside!
          if (showHandCursors && handBox.phase === 'parked') {
            const px = handBox.nx * w;
            const py = Math.max(26, handBox.ny * h - (handBox.nh * h) / 2 - 20);
            targetCtx.save();
            targetCtx.fillStyle = '#0f172a';
            targetCtx.beginPath();
            targetCtx.roundRect(px - 115, py - 15, 230, 30, 15);
            targetCtx.fill();
            targetCtx.strokeStyle = '#fde047';
            targetCtx.lineWidth = 2;
            targetCtx.stroke();
            targetCtx.fillStyle = '#fde047';
            targetCtx.font = 'bold 12px "JetBrains Mono", monospace';
            targetCtx.textAlign = 'center';
            targetCtx.textBaseline = 'middle';
            const label = state.autoCaptureBox
              ? `🎯 Masuk ke kotak! ${Math.max(1, Math.ceil(4.0 - handBox.parkTimer))} dtk`
              : '🎯 Masuk & klik Jepret Isi Kotak!';
            targetCtx.fillText(label, px, py);
            targetCtx.restore();
          }
        }
      } else {
        for (const win of floatingWindows) {
          drawFloatingWindow(targetCtx, win, w, h);
        }
      }
    }

    // 2. Custom Glowing Vector Particles (No basic system emojis!)
    if (state.particle !== 'none') {
      for (const pt of particles) {
        drawVectorParticle(targetCtx, pt, w, h);
      }
    }

    if (state.petsOn) {
      for (const pet of petEntities) {
        drawCutePet(targetCtx, pet, w, h);
      }
    }

    // Draw Live Selected Theme Frame Overlay so user sees which frame they're using!
    drawLiveThemeFrame(targetCtx, w, h);

    // Draw live hand indicator rings & parked box prompt ONLY on live preview
    if (showHandCursors && state.handControlOn && detectedHands.length > 0) {
      for (const hnd of detectedHands) {
        targetCtx.save();
        targetCtx.strokeStyle = hnd.pinch ? '#22c55e' : '#facc15';
        targetCtx.lineWidth = 3;
        targetCtx.beginPath();
        targetCtx.arc(hnd.x * w, hnd.y * h, 14, 0, Math.PI * 2);
        targetCtx.stroke();
        targetCtx.restore();
      }
    }
  }

  // Main Render Loop
  function renderLoop(now) {
    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (state.cameraReady) {
      // Unified AI detection (hands + faces) on one Tasks-Vision engine
      const needHands = state.handControlOn || (state.petsOn && state.petMotion === 'hand-follow');
      const needFace = state.petsOn && (state.petMotion === 'face-head' || state.petMotion === 'face-cheek');
      if ((needHands || needFace) && !visionInitStarted) initVision();
      runVisionDetection(now, needFace, needHands);
      if (needFace) updateFaceStatusPill();

      updatePhysics(dt);
      renderSceneToContext(ctx, liveCanvas.width, liveCanvas.height, true);
    }
    requestAnimationFrame(renderLoop);
  }

  // Pointer/Touch Dragging fallback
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

  window.addEventListener('pointerup', () => { dragTarget = null; });

  function getRequiredShots() {
    switch (state.layout) {
      case 'single': return 1;
      case 'strip3':
      case 'hero3': return 3;
      case 'grid4':
      case 'strip4': return 4;
      case 'grid6': return 6;
      default: return 3;
    }
  }

  function captureSingleFrame() {
    const shot = document.createElement('canvas');
    shot.width = liveCanvas.width;
    shot.height = liveCanvas.height;
    const sCtx = shot.getContext('2d');
    renderSceneToContext(sCtx, shot.width, shot.height, false);
    return shot;
  }

  function renderLiveThumbStrip() {
    if (!state.capturedShots.length) {
      liveThumbStrip.classList.add('hidden');
      liveThumbStrip.innerHTML = '';
      return;
    }
    liveThumbStrip.classList.remove('hidden');
    liveThumbStrip.innerHTML = '';
    state.capturedShots.forEach(c => {
      const img = document.createElement('img');
      img.src = c.toDataURL('image/jpeg', 0.7);
      liveThumbStrip.appendChild(img);
    });
  }

  function triggerFlash() {
    flashOverlay.classList.add('flash');
    setTimeout(() => flashOverlay.classList.remove('flash'), 120);
  }

  function nextRandomAction() {
    state.currentActionIndex = (state.currentActionIndex + 1 + Math.floor(Math.random() * 3)) % FUNNY_ACTIONS.length;
    liveActionText.textContent = FUNNY_ACTIONS[state.currentActionIndex];
  }

  async function runCountdown(seconds) {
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
    renderLiveThumbStrip();
    btnCapture.disabled = true;
    btnResetSession.classList.remove('hidden');

    const total = getRequiredShots();
    const delaySec = parseInt(timerSelect.value, 10) || 0;
    shotProgressPill.classList.remove('hidden');

    for (let i = 0; i < total; i++) {
      shotProgressText.textContent = `Foto ${i + 1} / ${total}`;
      if (state.actionsOn && i > 0) nextRandomAction();
      await runCountdown(delaySec);
      triggerFlash();
      playShutterSound();
      const shotCanvas = captureSingleFrame();
      state.capturedShots.push(shotCanvas);
      renderLiveThumbStrip();

      if (i < total - 1) {
        await new Promise(r => setTimeout(r, 750));
      }
    }

    shotProgressPill.classList.add('hidden');
    playFinishChime();
    composeFinalResult();
    state.isCapturing = false;
    btnCapture.disabled = false;
  }

  // Custom Vector Ornament Library for Photobooth Frames (Zero basic emojis!)
  function drawVectorOrnament(c, kind, x, y, r, col = '#f43f5e') {
    c.save();
    c.translate(x, y);
    if (kind === 'star4') {
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        c.lineTo(Math.cos(a + Math.PI / 4) * r * 0.3, Math.sin(a + Math.PI / 4) * r * 0.3);
      }
      c.closePath();
      c.fill();
    } else if (kind === 'heart') {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(0, r * 0.42);
      c.bezierCurveTo(-r, -r * 0.35, -r * 0.55, -r, 0, -r * 0.35);
      c.bezierCurveTo(r * 0.55, -r, r, -r * 0.35, 0, r * 0.42);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.6)';
      c.beginPath();
      c.arc(-r * 0.3, -r * 0.36, r * 0.14, 0, Math.PI * 2);
      c.fill();
    } else if (kind === 'sakura') {
      for (let i = 0; i < 5; i++) {
        c.save();
        c.rotate((i * Math.PI * 2) / 5);
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(0, -r * 0.52, r * 0.28, r * 0.46, 0, 0, Math.PI * 2);
        c.fill();
        c.restore();
      }
      c.fillStyle = '#fde047';
      c.beginPath();
      c.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      c.fill();
    } else if (kind === 'balloon') {
      c.strokeStyle = '#18181b';
      c.lineWidth = Math.max(1.5, r * 0.08);
      c.beginPath();
      c.moveTo(0, r * 0.8);
      c.quadraticCurveTo(r * 0.2, r * 1.2, -r * 0.1, r * 1.5);
      c.stroke();
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(0, 0, r * 0.68, r * 0.84, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.beginPath();
      c.ellipse(-r * 0.22, -r * 0.3, r * 0.14, r * 0.24, -0.3, 0, Math.PI * 2);
      c.fill();
    } else if (kind === 'cloud') {
      c.fillStyle = '#ffffff';
      c.strokeStyle = '#0284c7';
      c.lineWidth = Math.max(1.5, r * 0.08);
      c.beginPath();
      c.arc(-r * 0.4, 0, r * 0.4, 0, Math.PI * 2);
      c.arc(0, -r * 0.22, r * 0.5, 0, Math.PI * 2);
      c.arc(r * 0.42, 0, r * 0.38, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    } else if (kind === 'paw') {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(0, r * 0.22, r * 0.46, r * 0.36, 0, 0, Math.PI * 2);
      c.fill();
      [[-0.45, -0.25], [-0.15, -0.46], [0.18, -0.46], [0.46, -0.24]].forEach(([dx, dy]) => {
        c.beginPath();
        c.arc(r * dx, r * dy, r * 0.18, 0, Math.PI * 2);
        c.fill();
      });
    } else if (kind === 'bolt') {
      c.fillStyle = col;
      c.strokeStyle = '#18181b';
      c.lineWidth = Math.max(1.5, r * 0.08);
      c.beginPath();
      c.moveTo(r * 0.1, -r);
      c.lineTo(-r * 0.45, r * 0.08);
      c.lineTo(r * 0.05, r * 0.08);
      c.lineTo(-r * 0.15, r);
      c.lineTo(r * 0.48, -r * 0.08);
      c.lineTo(-r * 0.02, -r * 0.08);
      c.closePath();
      c.fill();
      c.stroke();
    } else if (kind === 'barcode') {
      c.fillStyle = '#ffffff';
      c.fillRect(-r, -r * 0.45, r * 2, r * 0.9);
      c.fillStyle = '#18181b';
      for (let bx = -r * 0.85; bx < r * 0.85; bx += r * 0.16) {
        const bw = (Math.abs(Math.sin(bx * 12)) > 0.4 ? 0.09 : 0.04) * r;
        c.fillRect(bx, -r * 0.35, bw, r * 0.7);
      }
    } else if (kind === 'waxseal') {
      c.shadowColor = 'rgba(0,0,0,0.4)';
      c.shadowBlur = r * 0.25;
      c.fillStyle = col;
      c.beginPath();
      for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI * 2) / 14;
        const rr = r * (0.88 + Math.sin(i * 3) * 0.1);
        c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      c.closePath();
      c.fill();
      c.shadowColor = 'transparent';
      c.strokeStyle = 'rgba(255,255,255,0.28)';
      c.lineWidth = Math.max(1.5, r * 0.08);
      c.beginPath();
      c.arc(0, 0, r * 0.62, 0, Math.PI * 2);
      c.stroke();
    } else if (kind === 'binderclip') {
      c.strokeStyle = '#d4d4d8';
      c.lineWidth = Math.max(2, r * 0.1);
      c.beginPath();
      c.arc(0, -r * 0.55, r * 0.35, Math.PI, 0);
      c.stroke();
      c.fillStyle = col;
      c.fillRect(-r * 0.65, -r * 0.25, r * 1.3, r * 0.75);
      c.fillStyle = 'rgba(255,255,255,0.22)';
      c.fillRect(-r * 0.65, -r * 0.25, r * 1.3, r * 0.18);
    } else if (kind === 'butterfly') {
      c.fillStyle = col;
      c.beginPath();
      c.ellipse(-r * 0.35, -r * 0.18, r * 0.46, r * 0.34, -0.4, 0, Math.PI * 2);
      c.ellipse(r * 0.35, -r * 0.18, r * 0.46, r * 0.34, 0.4, 0, Math.PI * 2);
      c.ellipse(-r * 0.28, r * 0.24, r * 0.34, r * 0.24, 0.4, 0, Math.PI * 2);
      c.ellipse(r * 0.28, r * 0.24, r * 0.34, r * 0.24, -0.4, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#d97706';
      c.fillRect(-r * 0.06, -r * 0.35, r * 0.12, r * 0.7);
    } else if (kind === 'washitape') {
      c.fillStyle = col;
      c.globalAlpha = 0.85;
      c.fillRect(-r * 1.1, -r * 0.3, r * 2.2, r * 0.6);
      c.globalAlpha = 1;
    } else if (kind === 'cake') {
      c.strokeStyle = col;
      c.lineWidth = Math.max(1.5, r * 0.09);
      c.strokeRect(-r * 0.6, 0, r * 1.2, r * 0.55);
      c.strokeRect(-r * 0.4, -r * 0.42, r * 0.8, r * 0.42);
      c.beginPath();
      c.moveTo(0, -r * 0.42);
      c.lineTo(0, -r * 0.75);
      c.stroke();
      c.fillStyle = '#fde047';
      c.beginPath();
      c.arc(0, -r * 0.86, r * 0.12, 0, Math.PI * 2);
      c.fill();
    } else if (kind === 'rose') {
      c.strokeStyle = '#3f6212';
      c.lineWidth = Math.max(2, r * 0.1);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, r * 1.1);
      c.stroke();
      c.fillStyle = col;
      c.beginPath();
      c.arc(0, -r * 0.15, r * 0.48, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(0,0,0,0.22)';
      c.beginPath();
      c.arc(r * 0.1, -r * 0.2, r * 0.22, 0, Math.PI * 2);
      c.fill();
    } else if (kind === 'daisy') {
      c.fillStyle = col;
      c.strokeStyle = 'rgba(24,24,27,0.35)';
      c.lineWidth = Math.max(1, r * 0.05);
      for (let i = 0; i < 8; i++) {
        c.save();
        c.rotate((i * Math.PI) / 4);
        c.beginPath();
        c.ellipse(0, -r * 0.56, r * 0.2, r * 0.42, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
        c.restore();
      }
      c.fillStyle = '#fbbf24';
      c.beginPath();
      c.arc(0, 0, r * 0.27, 0, Math.PI * 2);
      c.fill();
    } else if (kind === 'bow') {
      c.fillStyle = col;
      c.strokeStyle = 'rgba(24,24,27,0.4)';
      c.lineWidth = Math.max(1.5, r * 0.07);
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(-r * 0.4, -r * 0.95, -r * 1.15, -r * 0.7, -r * 0.95, 0);
      c.bezierCurveTo(-r * 1.15, r * 0.7, -r * 0.4, r * 0.95, 0, 0);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(r * 0.4, -r * 0.95, r * 1.15, -r * 0.7, r * 0.95, 0);
      c.bezierCurveTo(r * 1.15, r * 0.7, r * 0.4, r * 0.95, 0, 0);
      c.fill();
      c.stroke();
      c.beginPath();
      c.moveTo(-r * 0.1, r * 0.15);
      c.lineTo(-r * 0.45, r * 0.95);
      c.lineTo(-r * 0.02, r * 0.7);
      c.lineTo(r * 0.1, r * 0.95);
      c.lineTo(r * 0.12, r * 0.15);
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.18)';
      c.beginPath();
      c.arc(0, 0, r * 0.22, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.beginPath();
      c.ellipse(-r * 0.6, -r * 0.22, r * 0.16, r * 0.08, -0.4, 0, Math.PI * 2);
      c.fill();
    } else if (kind === 'catface') {
      c.fillStyle = col;
      c.strokeStyle = '#18181b';
      c.lineWidth = Math.max(1.5, r * 0.08);
      c.beginPath();
      c.moveTo(-r * 0.78, -r * 0.1);
      c.lineTo(-r * 0.62, -r * 0.95);
      c.lineTo(-r * 0.12, -r * 0.55);
      c.moveTo(r * 0.78, -r * 0.1);
      c.lineTo(r * 0.62, -r * 0.95);
      c.lineTo(r * 0.12, -r * 0.55);
      c.fill();
      c.stroke();
      c.beginPath();
      c.ellipse(0, 0, r * 0.85, r * 0.72, 0, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#fda4af';
      c.beginPath();
      c.arc(-r * 0.5, r * 0.12, r * 0.14, 0, Math.PI * 2);
      c.arc(r * 0.5, r * 0.12, r * 0.14, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#18181b';
      c.beginPath();
      c.arc(-r * 0.32, -r * 0.08, r * 0.08, 0, Math.PI * 2);
      c.arc(r * 0.32, -r * 0.08, r * 0.08, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#f472b6';
      c.beginPath();
      c.arc(0, r * 0.1, r * 0.07, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#18181b';
      c.lineWidth = Math.max(1, r * 0.045);
      c.beginPath();
      c.moveTo(-r * 0.95, r * 0.02); c.lineTo(-r * 0.55, r * 0.1);
      c.moveTo(-r * 0.95, r * 0.22); c.lineTo(-r * 0.55, r * 0.2);
      c.moveTo(r * 0.95, r * 0.02); c.lineTo(r * 0.55, r * 0.1);
      c.moveTo(r * 0.95, r * 0.22); c.lineTo(r * 0.55, r * 0.2);
      c.stroke();
    } else if (kind === 'smiley') {
      c.fillStyle = col;
      c.strokeStyle = '#18181b';
      c.lineWidth = Math.max(1.5, r * 0.08);
      c.beginPath();
      c.arc(0, 0, r * 0.8, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.fillStyle = '#18181b';
      c.beginPath();
      c.arc(-r * 0.28, -r * 0.18, r * 0.09, 0, Math.PI * 2);
      c.arc(r * 0.28, -r * 0.18, r * 0.09, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.arc(0, r * 0.05, r * 0.4, 0.15 * Math.PI, 0.85 * Math.PI);
      c.stroke();
    } else if (kind === 'star5') {
      c.fillStyle = col;
      c.strokeStyle = '#18181b';
      c.lineWidth = Math.max(1.5, r * 0.08);
      c.lineJoin = 'round';
      c.beginPath();
      for (let i = 0; i < 10; i++) {
        const rad = i % 2 === 0 ? r : r * 0.45;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.beginPath();
      c.arc(-r * 0.18, -r * 0.2, r * 0.1, 0, Math.PI * 2);
      c.fill();
    } else if (kind === 'moon') {
      c.fillStyle = col;
      c.beginPath();
      c.arc(0, 0, r * 0.8, 0.35 * Math.PI, 1.65 * Math.PI);
      c.arc(r * 0.35, -r * 0.05, r * 0.66, 1.5 * Math.PI, 0.5 * Math.PI, true);
      c.closePath();
      c.fill();
    } else if (kind === 'cherry') {
      c.strokeStyle = '#3f6212';
      c.lineWidth = Math.max(1.5, r * 0.09);
      c.beginPath();
      c.moveTo(-r * 0.4, r * 0.35);
      c.quadraticCurveTo(-r * 0.1, -r * 0.6, r * 0.25, -r * 0.85);
      c.moveTo(r * 0.4, r * 0.4);
      c.quadraticCurveTo(r * 0.35, -r * 0.5, r * 0.25, -r * 0.85);
      c.stroke();
      c.fillStyle = col;
      c.strokeStyle = 'rgba(24,24,27,0.4)';
      c.beginPath();
      c.arc(-r * 0.4, r * 0.45, r * 0.38, 0, Math.PI * 2);
      c.arc(r * 0.42, r * 0.5, r * 0.38, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,0.55)';
      c.beginPath();
      c.arc(-r * 0.52, r * 0.33, r * 0.09, 0, Math.PI * 2);
      c.arc(r * 0.3, r * 0.38, r * 0.09, 0, Math.PI * 2);
      c.fill();
    } else if (kind === 'lollipop') {
      c.strokeStyle = '#e5e7eb';
      c.lineWidth = Math.max(2, r * 0.12);
      c.beginPath();
      c.moveTo(0, r * 0.2);
      c.lineTo(0, r * 1.2);
      c.stroke();
      c.fillStyle = col;
      c.strokeStyle = '#18181b';
      c.lineWidth = Math.max(1.5, r * 0.07);
      c.beginPath();
      c.arc(0, -r * 0.2, r * 0.7, 0, Math.PI * 2);
      c.fill();
      c.stroke();
      c.strokeStyle = '#ffffff';
      c.lineWidth = Math.max(1.5, r * 0.1);
      c.beginPath();
      for (let a = 0; a < Math.PI * 5; a += 0.2) {
        const rr = (a / (Math.PI * 5)) * r * 0.55;
        c.lineTo(Math.cos(a) * rr, -r * 0.2 + Math.sin(a) * rr);
      }
      c.stroke();
    }
    c.restore();
  }

  function drawSerratedStampCard(c, x, y, w, h, tooth, fillCol) {
    c.save();
    c.fillStyle = fillCol;
    c.fillRect(x, y, w, h);
    for (let sx = x; sx <= x + w; sx += tooth * 2) {
      c.beginPath();
      c.arc(sx, y, tooth * 0.55, 0, Math.PI * 2);
      c.arc(sx, y + h, tooth * 0.55, 0, Math.PI * 2);
      c.fill();
    }
    for (let sy = y; sy <= y + h; sy += tooth * 2) {
      c.beginPath();
      c.arc(x, sy, tooth * 0.55, 0, Math.PI * 2);
      c.arc(x + w, sy, tooth * 0.55, 0, Math.PI * 2);
      c.fill();
    }
    c.restore();
  }

  // ---- Cute Vector Frame Toolkit (no basic emojis!) ----
  function orn(c, kind, x, y, r, col, rot = 0) {
    c.save();
    c.translate(x, y);
    if (rot) c.rotate(rot);
    drawVectorOrnament(c, kind, 0, 0, r, col);
    c.restore();
  }

  // Live camera frame style per theme
  const LIVE_FRAMES = {
    'tokicam-blue': { c: '#0a4da2', a: '#ffffff', style: 'double', orn: ['star4', 'star5'], oc: ['#93c5fd', '#fde047'] },
    'tokicam-maroon': { c: '#7f1d1d', a: '#fecaca', style: 'stitch', orn: ['star4', 'rose'], oc: ['#fde047', '#dc2626'] },
    'stamp-navy': { c: '#122b52', a: '#f8fafc', style: 'perf', orn: ['star4', 'moon'], oc: ['#fde047', '#fef9c3'] },
    'stamp-burgundy': { c: '#73292d', a: '#e7d8c3', style: 'perf', orn: ['waxseal', 'rose'], oc: ['#991b1b', '#b91c1c'] },
    'stamp-clip': { c: '#6e272b', a: '#fffdf7', style: 'perf', orn: ['binderclip', 'waxseal'], oc: ['#18181b', '#7f1d1d'] },
    'floral-blush': { c: '#f4a9a0', a: '#fffdf7', style: 'scallop', orn: ['daisy', 'butterfly'], oc: ['#fffdf7', '#fecdd3'] },
    'lace-linen': { c: '#6b2a28', a: '#fffdf7', style: 'scallop', orn: ['star4', 'daisy'], oc: ['#fde68a', '#fffdf7'] },
    'scrapbook-tape': { c: '#64171c', a: '#e6c67e', style: 'stitch', orn: ['washitape', 'rose', 'heart', 'binderclip'], oc: ['#e6c67e', '#dc2626', '#fffdf7', '#d4d4d8'] },
    'denim-film': { c: '#4f6d9a', a: '#ebe5d5', style: 'stitch', orn: ['sakura', 'star4'], oc: ['#1d4ed8', '#e0f2fe'] },
    'birthday-wine': { c: '#6b1d24', a: '#f4f1ea', style: 'scallop', orn: ['cake', 'lollipop', 'star5'], oc: ['#ffffff', '#f472b6', '#fde047'] },
    'yellow-pop': { c: '#ffd43b', a: '#0d9488', style: 'stitch', orn: ['smiley', 'bolt'], oc: ['#fde047', '#f43f5e'] },
    'bestie-pastel': { c: '#f9a8d4', a: '#ffffff', style: 'scallop', orn: ['bow', 'heart', 'star4'], oc: ['#ec4899', '#f472b6', '#8b5cf6'] },
    'sakura-dream': { c: '#f9a8d4', a: '#ffffff', style: 'scallop', orn: ['sakura'], oc: ['#f472b6', '#fb7185'] },
    'love-xoxo': { c: '#fb7185', a: '#ffffff', style: 'stitch', orn: ['heart', 'cherry'], oc: ['#e11d48', '#dc2626'] },
    'pet-party': { c: '#86efac', a: '#ffffff', style: 'scallop', orn: ['catface', 'paw'], oc: ['#fff7ed', '#16a34a'] },
    'balloon-party': { c: '#fde047', a: '#f43f5e', style: 'scallop', orn: ['balloon', 'star5', 'lollipop'], oc: ['#f43f5e', '#fde047', '#38bdf8'] },
    'cartoon-sky': { c: '#38bdf8', a: '#ffffff', style: 'scallop', orn: ['cloud', 'star5'], oc: ['#ffffff', '#fde047'] },
    'arcade-neon': { c: '#00f5d4', a: '#f43f5e', style: 'neon', orn: ['heart', 'bolt'], oc: ['#f43f5e', '#fde047'] },
    'anime-manga': { c: '#18181b', a: '#ec4899', style: 'dots', orn: ['star4', 'heart'], oc: ['#ec4899', '#f472b6'] },
    'zine-news': { c: '#18181b', a: '#f3ede2', style: 'double', orn: ['star4'], oc: ['#18181b'] },
    'magazine-cover': { c: '#f43f5e', a: '#18181b', style: 'double', orn: ['star4', 'star5'], oc: ['#fde047', '#ffffff'] }
  };

  function drawBorderStyle(c, w, h, cfg, s) {
    const b = 10 * s;
    const band = (th, col) => {
      c.fillStyle = col;
      c.fillRect(0, 0, w, th);
      c.fillRect(0, h - th, w, th);
      c.fillRect(0, 0, th, h);
      c.fillRect(w - th, 0, th, h);
    };
    c.save();
    if (cfg.style === 'scallop') {
      band(b, cfg.c);
      c.fillStyle = cfg.c;
      const step = 22 * s;
      const rad = 7.5 * s;
      for (let x = step / 2; x < w; x += step) {
        c.beginPath(); c.arc(x, b, rad, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(x, h - b, rad, 0, Math.PI * 2); c.fill();
      }
      for (let y = step / 2; y < h; y += step) {
        c.beginPath(); c.arc(b, y, rad, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(w - b, y, rad, 0, Math.PI * 2); c.fill();
      }
      c.strokeStyle = cfg.a;
      c.lineWidth = 2 * s;
      c.setLineDash([6 * s, 5 * s]);
      c.strokeRect(b / 2, b / 2, w - b, h - b);
    } else if (cfg.style === 'stitch') {
      band(b * 1.1, cfg.c);
      c.strokeStyle = cfg.a;
      c.lineWidth = 2.2 * s;
      c.setLineDash([9 * s, 6 * s]);
      c.strokeRect(b * 1.1 + 6 * s, b * 1.1 + 6 * s, w - (b * 1.1 + 6 * s) * 2, h - (b * 1.1 + 6 * s) * 2);
    } else if (cfg.style === 'perf') {
      band(16 * s, cfg.c);
      c.fillStyle = cfg.a;
      const step = 16 * s;
      for (let x = step / 2; x < w; x += step) {
        c.beginPath(); c.arc(x, 0, 5 * s, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(x, h, 5 * s, 0, Math.PI * 2); c.fill();
      }
      for (let y = step / 2; y < h; y += step) {
        c.beginPath(); c.arc(0, y, 5 * s, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(w, y, 5 * s, 0, Math.PI * 2); c.fill();
      }
    } else if (cfg.style === 'neon') {
      c.shadowColor = cfg.c;
      c.shadowBlur = 14 * s;
      c.strokeStyle = cfg.c;
      c.lineWidth = 5 * s;
      c.strokeRect(7 * s, 7 * s, w - 14 * s, h - 14 * s);
      c.shadowColor = cfg.a;
      c.strokeStyle = cfg.a;
      c.lineWidth = 2 * s;
      c.strokeRect(15 * s, 15 * s, w - 30 * s, h - 30 * s);
    } else if (cfg.style === 'dots') {
      band(8 * s, cfg.c);
      c.fillStyle = cfg.a;
      const step = 20 * s;
      for (let x = step / 2; x < w; x += step) {
        c.beginPath(); c.arc(x, 16 * s, 4 * s, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(x + step / 2, h - 16 * s, 4 * s, 0, Math.PI * 2); c.fill();
      }
      for (let y = step / 2; y < h; y += step) {
        c.beginPath(); c.arc(16 * s, y + step / 2, 4 * s, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.arc(w - 16 * s, y, 4 * s, 0, Math.PI * 2); c.fill();
      }
    } else {
      c.strokeStyle = cfg.c;
      c.lineWidth = 12 * s;
      c.strokeRect(6 * s, 6 * s, w - 12 * s, h - 12 * s);
      c.strokeStyle = cfg.a;
      c.lineWidth = 2 * s;
      c.strokeRect(15 * s, 15 * s, w - 30 * s, h - 30 * s);
    }
    c.restore();
  }

  // Aesthetic Live Theme Frame on camera stage (cute vector corners, zero emojis)
  function drawLiveThemeFrame(c, w, h) {
    const t = state.theme;
    const s = Math.max(0.8, Math.min(w, h) / 560);
    c.save();
    c.lineJoin = 'round';

    if (t === 'tokimart') {
      const sw = 38 * s;
      for (let x = 0, i = 0; x < w; x += sw, i++) {
        c.fillStyle = i % 2 ? '#fffdf7' : '#dc2626';
        c.beginPath();
        c.moveTo(x, 0); c.lineTo(x + sw, 0); c.lineTo(x + sw, 14 * s);
        c.arc(x + sw / 2, 14 * s, sw / 2, 0, Math.PI);
        c.closePath();
        c.fill();
      }
      c.fillStyle = '#dc2626';
      c.fillRect(0, h - 10 * s, w, 10 * s);
      c.fillStyle = '#fde047';
      c.fillRect(0, h - 14 * s, w, 4 * s);
      orn(c, 'barcode', w - 58 * s, h - 34 * s, 30 * s);
      orn(c, 'cherry', 34 * s, h - 40 * s, 22 * s, '#dc2626');
    } else if (t === 'checker-pop') {
      const sq = 16 * s;
      for (let x = 0, i = 0; x < w; x += sq, i++) {
        c.fillStyle = i % 2 === 0 ? '#18181b' : '#ffffff';
        c.fillRect(x, 0, sq, sq * 0.7);
        c.fillRect(x, h - sq * 0.7, sq, sq * 0.7);
      }
      for (let y = 0, i = 0; y < h; y += sq, i++) {
        c.fillStyle = i % 2 === 0 ? '#18181b' : '#ffffff';
        c.fillRect(0, y, sq * 0.7, sq);
        c.fillRect(w - sq * 0.7, y, sq * 0.7, sq);
      }
      orn(c, 'bolt', 34 * s, 38 * s, 20 * s, '#fde047', -0.2);
      orn(c, 'star5', w - 36 * s, h - 38 * s, 20 * s, '#f43f5e', 0.2);
    } else if (t === 'film-35mm') {
      c.fillStyle = '#18181b';
      c.fillRect(0, 0, 24 * s, h);
      c.fillRect(w - 24 * s, 0, 24 * s, h);
      c.fillStyle = '#f4f4f5';
      for (let fy = 12 * s; fy < h - 12 * s; fy += 30 * s) {
        c.beginPath();
        c.roundRect(6 * s, fy, 12 * s, 16 * s, 3 * s);
        c.roundRect(w - 18 * s, fy, 12 * s, 16 * s, 3 * s);
        c.fill();
      }
    } else if (t === 'holo-y2k') {
      const g = c.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#67e8f9');
      g.addColorStop(0.5, '#f0abfc');
      g.addColorStop(1, '#fde047');
      c.strokeStyle = g;
      c.lineWidth = 12 * s;
      c.strokeRect(6 * s, 6 * s, w - 12 * s, h - 12 * s);
      c.strokeStyle = 'rgba(255,255,255,0.85)';
      c.lineWidth = 2 * s;
      c.strokeRect(16 * s, 16 * s, w - 32 * s, h - 32 * s);
      const pts = [[30, 30, 22], [w / s - 30, 30, 16], [30, h / s - 30, 16], [w / s - 30, h / s - 30, 22]];
      pts.forEach(([px, py, rr]) => orn(c, 'star4', px * s, py * s, rr * s, '#ffffff'));
    } else {
      const cfg = LIVE_FRAMES[t] || { c: '#18181b', a: '#ffffff', style: 'double', orn: ['star4'], oc: ['#fde047'] };
      drawBorderStyle(c, w, h, cfg, s);
      const inset = 30 * s;
      const pos = [[inset, inset, -0.25], [w - inset, inset, 0.25], [inset, h - inset, 0.25], [w - inset, h - inset, -0.25]];
      pos.forEach(([px, py, rot], i) => {
        orn(c, cfg.orn[i % cfg.orn.length], px, py, 22 * s, cfg.oc[i % cfg.oc.length], rot);
      });
    }
    c.restore();
  }

  // Photo mat (white rounded frame) + corner stickers for the final strip
  const MAT_THEMES = {
    'bestie-pastel': '#ffffff', 'sakura-dream': '#ffffff', 'love-xoxo': '#fff1f2',
    'floral-blush': '#fffdf7', 'balloon-party': '#ffffff', 'cartoon-sky': '#ffffff',
    'pet-party': '#ffffff', 'holo-y2k': '#ffffff', 'yellow-pop': '#ffffff',
    'anime-manga': '#ffffff', 'birthday-wine': '#ffffff', 'scrapbook-tape': '#fffdf7',
    'checker-pop': '#ffffff', 'denim-film': '#fffdf7', 'arcade-neon': '#1e1b4b'
  };

  function decoratePhoto(c, t, x, y, w, h, idx, s) {
    const flip = idx % 2 === 1;
    const m = 6 * s;
    const TL = [x + m, y + m], TR = [x + w - m, y + m], BL = [x + m, y + h - m], BR = [x + w - m, y + h - m];
    const A = flip ? TR : TL;
    const B = flip ? BL : BR;
    const r = 30 * s;
    const put = (kind, p, col, rot = 0, rr = r) => orn(c, kind, p[0], p[1], rr, col, rot);
    switch (t) {
      case 'bestie-pastel': put('bow', A, '#ec4899', flip ? 0.3 : -0.3); put('heart', B, '#f472b6', 0.2, r * 0.8); break;
      case 'sakura-dream': put('sakura', A, '#f472b6'); put('sakura', B, '#fb7185', 0.5, r * 0.8); break;
      case 'love-xoxo': put('heart', A, '#e11d48', -0.3); put('heart', B, '#fb7185', 0.3, r * 0.8); break;
      case 'floral-blush': put('daisy', A, '#fffdf7'); put('butterfly', B, '#fda4af', 0.4, r * 0.9); break;
      case 'balloon-party': put('balloon', A, idx % 2 ? '#3b82f6' : '#f43f5e'); put('star5', B, '#fde047', 0.2, r * 0.7); break;
      case 'cartoon-sky': put('cloud', A, '#ffffff', 0, r * 1.1); put('star5', B, '#fde047', 0.3, r * 0.7); break;
      case 'pet-party': put('catface', A, '#fff7ed', flip ? 0.2 : -0.2); put('paw', B, '#16a34a', 0.3, r * 0.7); break;
      case 'holo-y2k': put('star4', A, '#ffffff', 0, r * 0.9); put('star4', B, '#fde047', 0.4, r * 0.7); break;
      case 'yellow-pop': put('smiley', A, '#fde047'); put('bolt', B, '#f43f5e', 0.2, r * 0.7); break;
      case 'anime-manga': put('star4', A, '#ec4899', 0, r * 0.95); put('heart', B, '#f472b6', 0.2, r * 0.7); break;
      case 'scrapbook-tape': put('washitape', TL, '#e6c67e', -0.6, r * 0.9); put('washitape', BR, '#e6c67e', -0.6, r * 0.9); break;
      case 'birthday-wine': put('lollipop', A, idx % 2 ? '#f472b6' : '#38bdf8', 0.3, r * 0.8); put('star5', B, '#fde047', 0.2, r * 0.7); break;
      case 'checker-pop': put('bolt', A, '#fde047', -0.2, r * 0.8); put('star5', B, '#f43f5e', 0.3, r * 0.7); break;
      case 'denim-film': put('sakura', A, '#3b82f6'); put('star4', B, '#e0f2fe', 0, r * 0.7); break;
      case 'arcade-neon': put('heart', A, '#f43f5e', 0, r * 0.7); put('bolt', B, '#00f5d4', 0.2, r * 0.7); break;
      case 'tokicam-maroon': put('star4', A, '#fde047', 0, r * 0.6); break;
      case 'tokicam-blue': put('star4', B, '#fde047', 0, r * 0.6); break;
      case 'lace-linen': put('daisy', A, '#fde68a', 0, r * 0.75); break;
      default: break;
    }
  }

  // Rich 17-Theme Strip/Grid Compositor with Proportional Scaling & Vector Ornaments
  function composeFinalResult() {
    const shots = state.capturedShots;
    if (!shots.length) return;

    const sampleW = shots[0].width;
    const sampleH = shots[0].height;
    const photoW = sampleH > sampleW ? 820 : 1080;

    let cols, rows;
    if (state.layout === 'single') { cols = 1; rows = 1; }
    else if (state.layout === 'grid4') { cols = 2; rows = 2; }
    else if (state.layout === 'grid6') { cols = 2; rows = 3; }
    else if (state.layout === 'hero3') { cols = 2; rows = 2; }
    else if (state.layout === 'strip4') { cols = 1; rows = 4; }
    else { cols = 1; rows = 3; }

    const cellW = cols === 2 ? Math.round(photoW * 0.74) : photoW;
    const cellH = Math.round(cellW * (sampleH / sampleW));
    const baseW = cols * cellW + (cols - 1) * 28;
    const s = Math.max(1, baseW / 760);

    const padX = Math.round((state.theme === 'film-35mm' ? 74 : 56) * s);
    const gap = Math.round(24 * s);
    const headerH = Math.round(108 * s);
    const footerH = Math.round(118 * s);

    const totalW = padX * 2 + cols * cellW + (cols - 1) * gap;
    let totalH;
    if (state.layout === 'hero3') {
      const heroW = cols * cellW + gap;
      const heroH = Math.round(heroW * (sampleH / sampleW));
      totalH = headerH + heroH + gap + cellH + footerH;
    } else {
      totalH = headerH + rows * cellH + (rows - 1) * gap + footerH;
    }

    stripCanvas.width = totalW;
    stripCanvas.height = totalH;
    stripCtx.imageSmoothingEnabled = true;
    stripCtx.imageSmoothingQuality = 'high';

    const t = state.theme;

    // 1. Rich Theme Backgrounds + Custom Vector Ornaments (No plain backgrounds!)
    if (t === 'tokicam-blue') {
      const g = stripCtx.createLinearGradient(0, 0, 0, totalH);
      g.addColorStop(0, '#0a4da2');
      g.addColorStop(1, '#2563eb');
      stripCtx.fillStyle = g;
      stripCtx.fillRect(0, 0, totalW, totalH);
      stripCtx.strokeStyle = 'rgba(255,255,255,0.1)';
      stripCtx.lineWidth = Math.max(1, s);
      for (let gx = 0; gx < totalW; gx += 32 * s) {
        stripCtx.beginPath(); stripCtx.moveTo(gx, 0); stripCtx.lineTo(gx, totalH); stripCtx.stroke();
      }
      for (let gy = 0; gy < totalH; gy += 32 * s) {
        stripCtx.beginPath(); stripCtx.moveTo(0, gy); stripCtx.lineTo(totalW, gy); stripCtx.stroke();
      }
      for (let oy = headerH; oy < totalH - footerH; oy += 180 * s) {
        drawVectorOrnament(stripCtx, 'star4', padX * 0.45, oy, 14 * s, '#93c5fd');
        drawVectorOrnament(stripCtx, 'star4', totalW - padX * 0.45, oy + 60 * s, 14 * s, '#fde047');
      }
    } else if (t === 'tokicam-maroon') {
      stripCtx.fillStyle = '#7f1d1d';
      stripCtx.fillRect(0, 0, totalW, totalH);
      stripCtx.strokeStyle = 'rgba(254, 226, 226, 0.25)';
      stripCtx.lineWidth = 3 * s;
      stripCtx.strokeRect(14 * s, 14 * s, totalW - 28 * s, totalH - 28 * s);
      drawVectorOrnament(stripCtx, 'star4', padX * 0.45, headerH * 0.5, 16 * s, '#fde047');
      drawVectorOrnament(stripCtx, 'star4', totalW - padX * 0.45, totalH - footerH * 0.5, 16 * s, '#fde047');
    } else if (t === 'tokimart') {
      stripCtx.fillStyle = '#fef3c7';
      stripCtx.fillRect(0, 0, totalW, totalH);
      const shelfColors = ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b', '#ec4899', '#a855f7'];
      for (let sy = 90 * s; sy < totalH - 70 * s; sy += 140 * s) {
        stripCtx.fillStyle = '#e5e7eb';
        stripCtx.fillRect(0, sy, totalW, 10 * s);
        for (let sx = 14 * s; sx < totalW - 20 * s; sx += 36 * s) {
          stripCtx.fillStyle = shelfColors[Math.floor(sx + sy) % shelfColors.length];
          stripCtx.fillRect(sx, sy - 26 * s, 24 * s, 26 * s);
        }
      }
      stripCtx.fillStyle = '#fde047';
      stripCtx.fillRect(0, 0, totalW, 24 * s);
      stripCtx.fillStyle = '#dc2626';
      stripCtx.fillRect(0, 24 * s, totalW, 8 * s);
      stripCtx.fillRect(0, totalH - 14 * s, totalW, 14 * s);
      drawVectorOrnament(stripCtx, 'barcode', totalW - padX - 42 * s, totalH - footerH * 0.45, 36 * s);
    } else if (t === 'yellow-pop') {
      stripCtx.fillStyle = '#ffd43b';
      stripCtx.fillRect(0, 0, totalW, totalH);
      stripCtx.strokeStyle = '#0d9488';
      stripCtx.lineWidth = 10 * s;
      stripCtx.strokeRect(12 * s, 12 * s, totalW - 24 * s, totalH - 24 * s);
      for (let y = 120 * s; y < totalH - 80 * s; y += 160 * s) {
        drawVectorOrnament(stripCtx, 'bolt', padX * 0.48, y, 16 * s, '#f43f5e');
        drawVectorOrnament(stripCtx, 'star4', totalW - padX * 0.48, y + 60 * s, 15 * s, '#0d9488');
      }
    } else if (t === 'bestie-pastel') {
      const g = stripCtx.createLinearGradient(0, 0, totalW, totalH);
      g.addColorStop(0, '#fbcfe8');
      g.addColorStop(0.5, '#f5d0fe');
      g.addColorStop(1, '#c7d2fe');
      stripCtx.fillStyle = g;
      stripCtx.fillRect(0, 0, totalW, totalH);
      for (let y = 90 * s; y < totalH - 70 * s; y += 140 * s) {
        drawVectorOrnament(stripCtx, 'heart', padX * 0.45, y, 15 * s, '#ec4899');
        drawVectorOrnament(stripCtx, 'star4', totalW - padX * 0.45, y + 50 * s, 15 * s, '#8b5cf6');
      }
    } else if (t === 'sakura-dream') {
      const g = stripCtx.createLinearGradient(0, 0, 0, totalH);
      g.addColorStop(0, '#fff1f2');
      g.addColorStop(1, '#fbcfe8');
      stripCtx.fillStyle = g;
      stripCtx.fillRect(0, 0, totalW, totalH);
      for (let sy = 60 * s; sy < totalH - 40 * s; sy += 110 * s) {
        drawVectorOrnament(stripCtx, 'sakura', padX * 0.46, sy, 18 * s, '#f472b6');
        drawVectorOrnament(stripCtx, 'sakura', totalW - padX * 0.46, sy + 50 * s, 16 * s, '#fb7185');
      }
    } else if (t === 'holo-y2k') {
      const g = stripCtx.createLinearGradient(0, 0, totalW, totalH);
      g.addColorStop(0, '#a5f3fc');
      g.addColorStop(0.35, '#f0abfc');
      g.addColorStop(0.7, '#fde047');
      g.addColorStop(1, '#93c5fd');
      stripCtx.fillStyle = g;
      stripCtx.fillRect(0, 0, totalW, totalH);
      for (let hy = 70 * s; hy < totalH - 50 * s; hy += 120 * s) {
        drawVectorOrnament(stripCtx, 'star4', padX * 0.45, hy, 18 * s, '#ffffff');
        drawVectorOrnament(stripCtx, 'star4', totalW - padX * 0.45, hy + 55 * s, 15 * s, '#ffffff');
      }
    } else if (t === 'checker-pop') {
      stripCtx.fillStyle = '#fffdf7';
      stripCtx.fillRect(0, 0, totalW, totalH);
      const sq = Math.round(24 * s);
      stripCtx.fillStyle = '#18181b';
      for (let x = 0; x < totalW; x += sq) {
        if (Math.floor(x / sq) % 2 === 0) {
          stripCtx.fillRect(x, 0, sq, sq);
          stripCtx.fillRect(x, totalH - sq, sq, sq);
        }
      }
      for (let y = sq; y < totalH - sq; y += sq * 2) {
        stripCtx.fillRect(0, y, sq * 0.85, sq);
        stripCtx.fillRect(totalW - sq * 0.85, y + sq, sq * 0.85, sq);
      }
      for (let oy = 110 * s; oy < totalH - 90 * s; oy += 160 * s) {
        drawVectorOrnament(stripCtx, 'bolt', padX * 0.55, oy, 15 * s, '#fde047');
        drawVectorOrnament(stripCtx, 'star4', totalW - padX * 0.55, oy + 60 * s, 15 * s, '#f43f5e');
      }
    } else if (t === 'pet-party') {
      stripCtx.fillStyle = '#dcfce7';
      stripCtx.fillRect(0, 0, totalW, totalH);
      for (let py = 65 * s; py < totalH - 45 * s; py += 110 * s) {
        drawVectorOrnament(stripCtx, 'paw', padX * 0.46, py, 16 * s, '#16a34a');
        drawVectorOrnament(stripCtx, 'paw', totalW - padX * 0.46, py + 45 * s, 16 * s, '#f59e0b');
      }
    } else if (t === 'arcade-neon') {
      stripCtx.fillStyle = '#110726';
      stripCtx.fillRect(0, 0, totalW, totalH);
      stripCtx.strokeStyle = 'rgba(0, 245, 212, 0.16)';
      stripCtx.lineWidth = Math.max(1, s);
      for (let gx = 0; gx < totalW; gx += 34 * s) {
        stripCtx.beginPath(); stripCtx.moveTo(gx, 0); stripCtx.lineTo(gx, totalH); stripCtx.stroke();
      }
      for (let ay = 80 * s; ay < totalH - 60 * s; ay += 140 * s) {
        drawVectorOrnament(stripCtx, 'heart', padX * 0.45, ay, 14 * s, '#f43f5e');
        drawVectorOrnament(stripCtx, 'bolt', totalW - padX * 0.45, ay + 50 * s, 15 * s, '#00f5d4');
      }
    } else if (t === 'zine-news') {
      stripCtx.fillStyle = '#f3ede2';
      stripCtx.fillRect(0, 0, totalW, totalH);
      stripCtx.strokeStyle = '#18181b';
      stripCtx.lineWidth = 4 * s;
      stripCtx.strokeRect(14 * s, 14 * s, totalW - 28 * s, totalH - 28 * s);
      drawVectorOrnament(stripCtx, 'barcode', totalW - padX - 42 * s, totalH - footerH * 0.45, 36 * s);
    } else if (t === 'anime-manga') {
      stripCtx.fillStyle = '#ffffff';
      stripCtx.fillRect(0, 0, totalW, totalH);
      stripCtx.fillStyle = '#f472b6';
      for (let my = 30 * s; my < totalH - 20 * s; my += 30 * s) {
        stripCtx.beginPath();
        stripCtx.arc(16 * s, my, 6 * s, 0, Math.PI * 2);
        stripCtx.arc(totalW - 16 * s, my + 14 * s, 6 * s, 0, Math.PI * 2);
        stripCtx.fill();
      }
      drawVectorOrnament(stripCtx, 'star4', padX * 0.5, totalH - footerH * 0.5, 18 * s, '#ec4899');
      drawVectorOrnament(stripCtx, 'star4', totalW - padX * 0.5, headerH * 0.5, 18 * s, '#ec4899');
    } else if (t === 'cartoon-sky') {
      const g = stripCtx.createLinearGradient(0, 0, 0, totalH);
      g.addColorStop(0, '#38bdf8');
      g.addColorStop(1, '#bae6fd');
      stripCtx.fillStyle = g;
      stripCtx.fillRect(0, 0, totalW, totalH);
      for (let cy = 65 * s; cy < totalH - 50 * s; cy += 130 * s) {
        drawVectorOrnament(stripCtx, 'cloud', padX * 0.46, cy, 18 * s);
        drawVectorOrnament(stripCtx, 'star4', totalW - padX * 0.46, cy + 50 * s, 16 * s, '#fde047');
      }
    } else if (t === 'magazine-cover') {
      stripCtx.fillStyle = '#18181b';
      stripCtx.fillRect(0, 0, totalW, totalH);
      stripCtx.strokeStyle = '#f43f5e';
      stripCtx.lineWidth = 8 * s;
      stripCtx.strokeRect(14 * s, 14 * s, totalW - 28 * s, totalH - 28 * s);
      drawVectorOrnament(stripCtx, 'barcode', totalW - padX - 42 * s, totalH - footerH * 0.45, 38 * s);
    } else if (t === 'balloon-party') {
      stripCtx.fillStyle = '#fef9c3';
      stripCtx.fillRect(0, 0, totalW, totalH);
      const bCols = ['#f43f5e', '#3b82f6', '#22c55e', '#a855f7'];
      for (let by = 75 * s; by < totalH - 60 * s; by += 140 * s) {
        drawVectorOrnament(stripCtx, 'balloon', padX * 0.46, by, 18 * s, bCols[Math.floor(by) % bCols.length]);
        drawVectorOrnament(stripCtx, 'balloon', totalW - padX * 0.46, by + 55 * s, 18 * s, bCols[Math.floor(by + 1) % bCols.length]);
      }
    } else if (t === 'love-xoxo') {
      const g = stripCtx.createLinearGradient(0, 0, totalW, totalH);
      g.addColorStop(0, '#ffe4e6');
      g.addColorStop(1, '#fecdd3');
      stripCtx.fillStyle = g;
      stripCtx.fillRect(0, 0, totalW, totalH);
      for (let ly = 65 * s; ly < totalH - 50 * s; ly += 110 * s) {
        drawVectorOrnament(stripCtx, 'heart', padX * 0.46, ly, 16 * s, '#e11d48');
        drawVectorOrnament(stripCtx, 'heart', totalW - padX * 0.46, ly + 45 * s, 16 * s, '#fb7185');
      }
    } else if (t === 'stamp-navy') {
      stripCtx.fillStyle = '#122b52';
      stripCtx.fillRect(0, 0, totalW, totalH);
      drawSerratedStampCard(stripCtx, 22 * s, 22 * s, totalW - 44 * s, totalH - 44 * s, 10 * s, '#f8fafc');
      drawVectorOrnament(stripCtx, 'barcode', totalW / 2, totalH - footerH * 0.36, 56 * s);
    } else if (t === 'stamp-burgundy') {
      stripCtx.fillStyle = '#e7d8c3';
      stripCtx.fillRect(0, 0, totalW, totalH);
      drawSerratedStampCard(stripCtx, 22 * s, 22 * s, totalW - 44 * s, totalH - 44 * s, 10 * s, '#73292d');
      drawVectorOrnament(stripCtx, 'waxseal', 56 * s, 54 * s, 32 * s, '#991b1b');
      drawVectorOrnament(stripCtx, 'rose', totalW - 42 * s, totalH - 85 * s, 28 * s, '#b91c1c');
      drawVectorOrnament(stripCtx, 'barcode', totalW / 2, totalH - footerH * 0.36, 56 * s);
    } else if (t === 'stamp-clip') {
      stripCtx.fillStyle = '#6e272b';
      stripCtx.fillRect(0, 0, totalW, totalH);
      drawSerratedStampCard(stripCtx, 26 * s, 28 * s, totalW - 52 * s, totalH - 54 * s, 10 * s, '#fffdf7');
      drawVectorOrnament(stripCtx, 'binderclip', totalW / 2, 26 * s, 32 * s, '#18181b');
      drawVectorOrnament(stripCtx, 'waxseal', totalW - 56 * s, totalH - 56 * s, 32 * s, '#7f1d1d');
    } else if (t === 'floral-blush') {
      stripCtx.fillStyle = '#f4cbc6';
      stripCtx.fillRect(0, 0, totalW, totalH);
      for (let fx = 60 * s; fx < totalW - 40 * s; fx += 72 * s) {
        drawVectorOrnament(stripCtx, 'sakura', fx, 28 * s, 20 * s, '#fffdf7');
        drawVectorOrnament(stripCtx, 'sakura', fx, totalH - 28 * s, 20 * s, '#fffdf7');
      }
      drawVectorOrnament(stripCtx, 'butterfly', totalW - 54 * s, headerH + 60 * s, 28 * s, '#fde2e4');
      drawVectorOrnament(stripCtx, 'butterfly', 54 * s, totalH - footerH - 60 * s, 28 * s, '#fde2e4');
    } else if (t === 'lace-linen') {
      stripCtx.fillStyle = '#4d1f1d';
      stripCtx.fillRect(0, 0, totalW, totalH);
      stripCtx.fillStyle = '#fffdf7';
      stripCtx.fillRect(34 * s, 24 * s, totalW - 68 * s, totalH - 48 * s);
      stripCtx.fillStyle = 'rgba(255, 253, 247, 0.85)';
      for (let ly = 34 * s; ly < totalH - 34 * s; ly += 24 * s) {
        stripCtx.beginPath();
        stripCtx.arc(32 * s, ly, 10 * s, 0, Math.PI * 2);
        stripCtx.arc(totalW - 32 * s, ly, 10 * s, 0, Math.PI * 2);
        stripCtx.fill();
      }
    } else if (t === 'scrapbook-tape') {
      stripCtx.fillStyle = '#64171c';
      stripCtx.fillRect(0, 0, totalW, totalH);
      drawVectorOrnament(stripCtx, 'binderclip', padX + 40 * s, 24 * s, 28 * s, '#e6c67e');
      drawVectorOrnament(stripCtx, 'washitape', totalW - 44 * s, headerH + 40 * s, 24 * s, '#e6c67e');
      drawVectorOrnament(stripCtx, 'rose', 44 * s, totalH - 95 * s, 26 * s, '#dc2626');
      drawVectorOrnament(stripCtx, 'heart', totalW - 50 * s, 60 * s, 16 * s, '#fffdf7');
    } else if (t === 'denim-film') {
      stripCtx.fillStyle = '#ebe5d5';
      stripCtx.fillRect(0, 0, totalW, totalH);
      stripCtx.fillStyle = '#4f6d9a';
      stripCtx.beginPath();
      stripCtx.moveTo(0, totalH * 0.25);
      stripCtx.lineTo(totalW, totalH * 0.18);
      stripCtx.lineTo(totalW, totalH * 0.72);
      stripCtx.lineTo(0, totalH * 0.8);
      stripCtx.closePath();
      stripCtx.fill();
      drawVectorOrnament(stripCtx, 'sakura', totalW - 55 * s, 56 * s, 26 * s, '#1d4ed8');
      drawVectorOrnament(stripCtx, 'sakura', 55 * s, totalH - 56 * s, 28 * s, '#1e40af');
    } else if (t === 'birthday-wine') {
      stripCtx.fillStyle = '#4e1318';
      stripCtx.fillRect(0, 0, totalW, totalH);
      stripCtx.fillStyle = '#f4f1ea';
      stripCtx.fillRect(28 * s, 24 * s, totalW - 56 * s, totalH - 48 * s);
      drawVectorOrnament(stripCtx, 'cake', totalW - 56 * s, totalH - 56 * s, 24 * s, '#ffffff');
    } else {
      stripCtx.fillStyle = '#18181b';
      stripCtx.fillRect(0, 0, totalW, totalH);
      stripCtx.fillStyle = '#f4f4f5';
      for (let fy = 28 * s; fy < totalH - 28 * s; fy += 38 * s) {
        stripCtx.fillRect(16 * s, fy, 24 * s, 16 * s);
        stripCtx.fillRect(totalW - 40 * s, fy, 24 * s, 16 * s);
      }
    }

    // 2. Proportional Bold Header
    const dateStr = new Date().toLocaleDateString('id-ID', {
      day: '2-digit', month: 'short', year: 'numeric'
    });
    const isDark = (
      t === 'tokicam-blue' || t === 'tokicam-maroon' || t === 'arcade-neon' ||
      t === 'film-35mm' || t === 'magazine-cover' || t === 'stamp-burgundy' || t === 'scrapbook-tape'
    );
    stripCtx.fillStyle = isDark ? '#ffffff' : '#18181b';
    stripCtx.textBaseline = 'middle';

    const titleFontSize = Math.round(36 * s);
    stripCtx.font = (t === 'zine-news' || t === 'magazine-cover' || t === 'stamp-navy' || t === 'stamp-burgundy' || t === 'stamp-clip')
      ? `900 ${titleFontSize}px "Playfair Display", Georgia, serif`
      : `700 ${titleFontSize}px "Fredoka", sans-serif`;
    stripCtx.textAlign = 'left';
    let brandTitle = 'Z-BOX! ゼッド';
    if (t === 'tokimart') brandTitle = 'TokiMart';
    else if (t === 'arcade-neon') brandTitle = '1P/2P ARCADE';
    else if (t === 'zine-news') brandTitle = 'THE Z-BOX TIMES';
    else if (t === 'pet-party') brandTitle = 'PET PARTY!';
    else if (t === 'sakura-dream') brandTitle = 'SAKURA SNAP';
    else if (t === 'holo-y2k') brandTitle = 'HOLO Y2K';
    else if (t === 'checker-pop') brandTitle = 'CHECKER CLUB';
    else if (t === 'anime-manga') brandTitle = 'MANGA HERO!';
    else if (t === 'cartoon-sky') brandTitle = 'TOON SKY';
    else if (t === 'magazine-cover') brandTitle = 'VOGUE BESTIE';
    else if (t === 'balloon-party') brandTitle = 'PARTY TIME!';
    else if (t === 'love-xoxo') brandTitle = 'XOXO LOVE';
    else if (t === 'stamp-navy' || t === 'stamp-burgundy' || t === 'stamp-clip') brandTitle = 'PHOTO BOOTH';
    else if (t === 'floral-blush') brandTitle = 'Enjoy Life';
    else if (t === 'lace-linen') brandTitle = 'july.';
    else if (t === 'scrapbook-tape') brandTitle = 'our memories';
    else if (t === 'denim-film') brandTitle = 'TX 5063 FILM';
    else if (t === 'birthday-wine') brandTitle = 'happy birthday!';
    stripCtx.fillText(brandTitle, padX, headerH / 2 + 4 * s);

    stripCtx.font = `700 ${Math.round(20 * s)}px "JetBrains Mono", monospace`;
    stripCtx.textAlign = 'right';
    stripCtx.fillText(dateStr, totalW - padX, headerH / 2 + 4 * s);

    // 3. Draw Shots
    shots.forEach((shotCanvas, idx) => {
      let x, y, drawW, drawH;
      if (state.layout === 'hero3') {
        const heroW = cols * cellW + gap;
        const heroH = Math.round(heroW * (sampleH / sampleW));
        if (idx === 0) {
          x = padX;
          y = headerH;
          drawW = heroW;
          drawH = heroH;
        } else {
          const subCol = idx - 1;
          x = padX + subCol * (cellW + gap);
          y = headerH + heroH + gap;
          drawW = cellW;
          drawH = cellH;
        }
      } else {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        x = padX + col * (cellW + gap);
        y = headerH + row * (cellH + gap);
        drawW = cellW;
        drawH = cellH;
      }

      if (t === 'tokicam-blue') {
        stripCtx.fillStyle = '#e2e8f0';
        stripCtx.fillRect(x - 4, y - 22, drawW + 8, drawH + 26);
        stripCtx.fillStyle = '#1d4ed8';
        stripCtx.fillRect(x - 4, y - 22, drawW + 8, 22);
        stripCtx.fillStyle = '#ffffff';
        stripCtx.font = 'bold 12px "JetBrains Mono", monospace';
        stripCtx.textAlign = 'left';
        stripCtx.fillText(WINDOW_TITLES[idx % WINDOW_TITLES.length], x + 6, y - 11);
        stripCtx.textAlign = 'right';
        stripCtx.fillText('_ □ ×', x + drawW - 2, y - 11);
      }

      const matCol = MAT_THEMES[t];
      if (matCol) {
        const mm = 10 * s;
        const rr = 18 * s;
        stripCtx.save();
        stripCtx.shadowColor = 'rgba(0,0,0,0.25)';
        stripCtx.shadowBlur = 12 * s;
        stripCtx.shadowOffsetY = 4 * s;
        stripCtx.fillStyle = matCol;
        stripCtx.beginPath();
        stripCtx.roundRect(x - mm, y - mm, drawW + mm * 2, drawH + mm * 2, rr + mm * 0.5);
        stripCtx.fill();
        stripCtx.restore();
        stripCtx.save();
        stripCtx.beginPath();
        stripCtx.roundRect(x, y, drawW, drawH, rr);
        stripCtx.clip();
        stripCtx.drawImage(shotCanvas, x, y, drawW, drawH);
        stripCtx.restore();
      } else {
        stripCtx.drawImage(shotCanvas, x, y, drawW, drawH);
        stripCtx.lineWidth = 3;
        stripCtx.strokeStyle = t === 'arcade-neon' ? '#00f5d4' : (t === 'film-35mm' ? '#f59e0b' : '#0f172a');
        stripCtx.strokeRect(x, y, drawW, drawH);
      }
      decoratePhoto(stripCtx, t, x, y, drawW, drawH, idx, s);

      if (t === 'tokimart') {
        const tagW = Math.round(94 * s);
        const tagH = Math.round(36 * s);
        const tx = x + drawW - tagW - 10 * s;
        const ty = y + drawH - tagH - 10 * s;
        stripCtx.fillStyle = '#ffffff';
        stripCtx.fillRect(tx, ty, tagW, tagH);
        stripCtx.strokeStyle = '#0f172a';
        stripCtx.lineWidth = 2.5 * s;
        stripCtx.strokeRect(tx, ty, tagW, tagH);
        stripCtx.fillStyle = '#dc2626';
        stripCtx.font = `bold ${Math.round(21 * s)}px "JetBrains Mono", monospace`;
        stripCtx.textAlign = 'center';
        stripCtx.fillText(PRICE_TAGS[idx % PRICE_TAGS.length], tx + tagW / 2, ty + tagH / 2 + 1);
      }
    });

    // 4. Proportional Footer
    const footerY = totalH - footerH / 2;
    stripCtx.textAlign = 'center';
    stripCtx.fillStyle = isDark ? '#fde047' : '#18181b';
    stripCtx.font = `bold ${Math.round(30 * s)}px "Fredoka", sans-serif`;
    stripCtx.fillText(state.caption || 'Z-BOX! Bestie Moment', totalW / 2, footerY - 12 * s);

    stripCtx.font = `bold ${Math.round(15 * s)}px "JetBrains Mono", monospace`;
    stripCtx.fillStyle = isDark ? '#cbd5e1' : '#475569';
    stripCtx.fillText('Z-BOX PHOTOBOOTH • RETRO EDITION', totalW / 2, footerY + 20 * s);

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

  btnHandControl.addEventListener('click', () => {
    state.handControlOn = !state.handControlOn;
    btnHandControl.classList.toggle('active', state.handControlOn);
    handStatusPill.classList.toggle('hidden', !state.handControlOn || !state.cameraReady);
  });

  resolutionSelect.addEventListener('change', (e) => {
    state.resolution = parseInt(e.target.value, 10) || 1080;
    if (state.cameraReady) startCamera();
  });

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

  btnClearHandBoxes.addEventListener('click', () => {
    savedHandBoxes = [];
    renderBoxControlBar();
  });

  btnCaptureHandBox.addEventListener('click', () => {
    if (!handBox.active) return;
    captureHandBoxMoment();
    handBox.active = false;
    handBox.phase = 'idle';
    handBox.parkTimer = 0;
    handBox.opacity = 0;
    handBox.cooldownUntil = animTime + 1.2;
    renderBoxControlBar();
  });

  toggleAutoCaptureBox.addEventListener('change', (e) => {
    state.autoCaptureBox = e.target.checked;
  });

  function updateActiveThemeBadge() {
    const activeThemeEl = document.querySelector('#themeOptions .theme-card.active .theme-name');
    const activeLayoutEl = document.querySelector('#layoutOptions .choice-chip.active');
    const tName = activeThemeEl ? activeThemeEl.textContent.trim() : state.theme;
    const lName = activeLayoutEl ? activeLayoutEl.textContent.replace(/^[^\w]+/, '').trim() : state.layout;
    activeThemeLabel.textContent = `${tName} • ${lName}`;
  }

  btnResetSession.addEventListener('click', () => {
    state.capturedShots = [];
    renderLiveThumbStrip();
    shotProgressPill.classList.add('hidden');
  });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  document.querySelectorAll('#layoutOptions .choice-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#layoutOptions .choice-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.layout = btn.dataset.layout;
      updateActiveThemeBadge();
    });
  });

  document.querySelectorAll('#themeOptions .theme-card').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#themeOptions .theme-card').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.theme = btn.dataset.theme;
      updateActiveThemeBadge();
    });
  });

  toggleFloatingWindows.addEventListener('change', (e) => {
    state.floatingWindowsOn = e.target.checked;
  });

  document.querySelectorAll('#windowSpawnOptions .choice-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#windowSpawnOptions .choice-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.windowSpawnMode = btn.dataset.wspawn;
    });
  });

  document.querySelectorAll('#windowStyleOptions .choice-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#windowStyleOptions .choice-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.windowStyle = btn.dataset.wstyle;
    });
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

  togglePets.addEventListener('change', (e) => {
    state.petsOn = e.target.checked;
  });

  document.querySelectorAll('#tab-pets .pet-chip').forEach(btn => {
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

  document.querySelectorAll('#filterOptions .choice-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#filterOptions .choice-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.filter = btn.dataset.filter;
    });
  });

  document.querySelectorAll('#particleOptions .choice-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#particleOptions .choice-chip').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.particle = btn.dataset.particle;
    });
  });

  customCaptionInput.addEventListener('input', (e) => {
    state.caption = e.target.value;
  });

  btnCloseResult.addEventListener('click', () => resultModal.classList.add('hidden'));
  btnRetakeAll.addEventListener('click', () => {
    resultModal.classList.add('hidden');
    state.capturedShots = [];
    renderLiveThumbStrip();
  });

  beautySmoothRange.addEventListener('input', (e) => {
    state.beautySmooth = parseInt(e.target.value, 10) || 0;
    smoothValLabel.textContent = `${state.beautySmooth}%`;
  });

  beautyBrightRange.addEventListener('input', (e) => {
    state.beautyBright = parseInt(e.target.value, 10) || 0;
    brightValLabel.textContent = `${state.beautyBright}%`;
  });

  cameraZoomRange.addEventListener('input', (e) => {
    state.cameraZoom = (parseInt(e.target.value, 10) || 10) / 10;
    zoomValLabel.textContent = `${state.cameraZoom.toFixed(1)}x`;
  });

  btnRingLight.addEventListener('click', () => {
    state.ringLight = !state.ringLight;
    btnRingLight.classList.toggle('active', state.ringLight);
    stageFrame.classList.toggle('ring-light-on', state.ringLight);
  });

  btnRosyGlow.addEventListener('click', () => {
    state.rosyGlow = !state.rosyGlow;
    btnRosyGlow.classList.toggle('active', state.rosyGlow);
  });

  btnDownloadResult.addEventListener('click', () => {
    if (!state.lastResultDataUrl) return;
    const a = document.createElement('a');
    a.href = state.lastResultDataUrl;
    a.download = `zbox-${Date.now()}.png`;
    a.click();
  });

  btnDownloadSingles.addEventListener('click', () => {
    state.capturedShots.forEach((shotCanvas, idx) => {
      const a = document.createElement('a');
      a.href = shotCanvas.toDataURL('image/png');
      a.download = `zbox-foto-${idx + 1}-${Date.now()}.png`;
      setTimeout(() => a.click(), idx * 220);
    });
  });

  btnShareResult.addEventListener('click', async () => {
    if (!state.lastResultDataUrl) return;
    try {
      const res = await fetch(state.lastResultDataUrl);
      const blob = await res.blob();
      const file = new File([blob], `zbox-${Date.now()}.png`, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: 'Hasil Foto Z-BOX!',
          text: 'Lihat hasil fotobox aku di Z-BOX! 📸✨',
          files: [file]
        });
      } else {
        btnDownloadResult.click();
      }
    } catch (_) {
      btnDownloadResult.click();
    }
  });

  // Cookie Consent & Persistence for Temporary User Settings (7-day expiry)
  const cookieBanner = document.getElementById('cookieBanner');
  const btnAcceptCookies = document.getElementById('btnAcceptCookies');
  const btnDeclineCookies = document.getElementById('btnDeclineCookies');
  const cookieStatusText = document.getElementById('cookieStatusText');

  function getCookieConsent() {
    if (document.cookie.split('; ').some(r => r === 'zbox_cookie_consent=accepted')) return 'accepted';
    if (sessionStorage.getItem('zbox_cookie_consent') === 'declined') return 'declined';
    return null;
  }

  function updateCookieStatusUI() {
    const consent = getCookieConsent();
    if (!cookieStatusText) return;
    if (consent === 'accepted') {
      cookieStatusText.textContent = '🍪 Izin Cookie: Diizinkan (Aktif)';
    } else if (consent === 'declined') {
      cookieStatusText.textContent = '🍪 Izin Cookie: Ditolak (Tidak disimpan)';
    } else {
      cookieStatusText.textContent = '🍪 Izin Cookie: Menunggu pilihan';
    }
  }

  function savePrefsToCookie() {
    if (getCookieConsent() !== 'accepted') return;
    try {
      const payload = {
        layout: state.layout,
        theme: state.theme,
        filter: state.filter,
        particle: state.particle,
        resolution: state.resolution,
        beautySmooth: state.beautySmooth,
        beautyBright: state.beautyBright,
        cameraZoom: state.cameraZoom,
        ringLight: state.ringLight,
        rosyGlow: state.rosyGlow,
        windowStyle: state.windowStyle,
        windowMode: state.windowMode,
        windowSpawnMode: state.windowSpawnMode,
        petMotion: state.petMotion,
        selectedPets: Array.from(state.selectedPets),
        caption: state.caption,
        ratio: state.ratio      };
      const encoded = encodeURIComponent(JSON.stringify(payload));
      document.cookie = `zbox_prefs=${encoded}; max-age=${7 * 86400}; path=/; SameSite=Lax`;
    } catch (_) {}
  }

  function loadPrefsFromCookie() {
    if (getCookieConsent() !== 'accepted') return;
    try {
      const match = document.cookie.split('; ').find(r => r.startsWith('zbox_prefs='));
      if (!match) return;
      const data = JSON.parse(decodeURIComponent(match.split('=')[1]));
      if (data.layout) state.layout = data.layout;
      if (data.theme) state.theme = data.theme;
      if (data.filter) state.filter = data.filter;
      if (data.particle) state.particle = data.particle;
      if (data.resolution) state.resolution = data.resolution;
      if (typeof data.beautySmooth === 'number') state.beautySmooth = data.beautySmooth;
      if (typeof data.beautyBright === 'number') state.beautyBright = data.beautyBright;
      if (typeof data.cameraZoom === 'number') state.cameraZoom = data.cameraZoom;
      if (typeof data.ringLight === 'boolean') state.ringLight = data.ringLight;
      if (typeof data.rosyGlow === 'boolean') state.rosyGlow = data.rosyGlow;
      if (data.windowStyle) state.windowStyle = data.windowStyle;
      if (data.windowMode) state.windowMode = data.windowMode;
      if (data.windowSpawnMode) state.windowSpawnMode = data.windowSpawnMode;
      if (data.petMotion) state.petMotion = data.petMotion;
      if (Array.isArray(data.selectedPets) && data.selectedPets.length) {
        state.selectedPets = new Set(data.selectedPets);
      }
      if (typeof data.caption === 'string') state.caption = data.caption;
      if (typeof data.ratio === 'string' && /^\d+:\d+$/.test(data.ratio)) state.ratio = data.ratio;

      // Sync UI controls with restored cookie preferences
      const syncChip = (sel, attr, val) => {
        document.querySelectorAll(sel).forEach(el => el.classList.toggle('active', el.dataset[attr] === val));
      };
      syncChip('#layoutOptions .choice-chip', 'layout', state.layout);
      syncChip('#themeOptions .theme-card', 'theme', state.theme);
      syncChip('#filterOptions .choice-chip', 'filter', state.filter);
      syncChip('#particleOptions .choice-chip', 'particle', state.particle);
      syncChip('#windowStyleOptions .choice-chip', 'wstyle', state.windowStyle);
      syncChip('#windowContentOptions .choice-chip', 'wmode', state.windowMode);
      syncChip('#windowSpawnOptions .choice-chip', 'wspawn', state.windowSpawnMode);
      syncChip('#petMotionOptions .choice-chip', 'pmotion', state.petMotion);

      document.querySelectorAll('#tab-pets .pet-chip').forEach(el => {
        el.classList.toggle('active', state.selectedPets.has(el.dataset.pet));
      });

      resolutionSelect.value = String(state.resolution);
      customCaptionInput.value = state.caption;
      beautySmoothRange.value = String(state.beautySmooth);
      smoothValLabel.textContent = `${state.beautySmooth}%`;
      beautyBrightRange.value = String(state.beautyBright);
      brightValLabel.textContent = `${state.beautyBright}%`;
      cameraZoomRange.value = String(Math.round(state.cameraZoom * 10));
      zoomValLabel.textContent = `${state.cameraZoom.toFixed(1)}x`;
      btnRingLight.classList.toggle('active', state.ringLight);
      stageFrame.classList.toggle('ring-light-on', state.ringLight);
      btnRosyGlow.classList.toggle('active', state.rosyGlow);
      updateActiveThemeBadge();
    } catch (_) {}
  }

  const btnResetPrefs = document.getElementById('btnResetPrefs');
  if (btnResetPrefs) {
    btnResetPrefs.addEventListener('click', () => {
      document.cookie = 'zbox_prefs=; max-age=0; path=/; SameSite=Lax';
      document.cookie = 'zbox_cookie_consent=; max-age=0; path=/; SameSite=Lax';
      sessionStorage.removeItem('zbox_cookie_consent');
      location.reload();
    });
  }

  if (btnAcceptCookies) {
    btnAcceptCookies.addEventListener('click', () => {
      document.cookie = `zbox_cookie_consent=accepted; max-age=${30 * 86400}; path=/; SameSite=Lax`;
      sessionStorage.removeItem('zbox_cookie_consent');
      cookieBanner.classList.add('hidden');
      savePrefsToCookie();
      updateCookieStatusUI();
    });
  }

  if (btnDeclineCookies) {
    btnDeclineCookies.addEventListener('click', () => {
      document.cookie = 'zbox_prefs=; max-age=0; path=/; SameSite=Lax';
      document.cookie = 'zbox_cookie_consent=; max-age=0; path=/; SameSite=Lax';
      sessionStorage.setItem('zbox_cookie_consent', 'declined');
      cookieBanner.classList.add('hidden');
      updateCookieStatusUI();
    });
  }

  // Save cookie automatically whenever user interacts with controls (only if consented)
  document.querySelector('.controls-column').addEventListener('click', () => setTimeout(savePrefsToCookie, 50));
  document.querySelector('.controls-column').addEventListener('input', () => setTimeout(savePrefsToCookie, 150));
  resolutionSelect.addEventListener('change', savePrefsToCookie);

  if (!getCookieConsent() && cookieBanner) {
    cookieBanner.classList.remove('hidden');
  }
  updateCookieStatusUI();
  loadPrefsFromCookie();
  syncRatioChips();
  fitStageFrame();
  initFloatingWindows();
  initPetEntities();
  requestAnimationFrame(renderLoop);
})();
