/*!
 * Widget Semut Interaktif (Interactive Ant Mascot Widget)
 * Pure JS + Optional interact.js drag/throw physics
 * License: MIT
 */
(function(){'use strict';

/* ============================================================
   CONFIG & AUTO-MOUNT
   Konfigurasi opsional via window.ANT_WIDGET_CONFIG sebelum script dimuat.
   ============================================================ */
const USER_CFG = (window.ANT_WIDGET_CONFIG && typeof window.ANT_WIDGET_CONFIG === 'object')
  ? window.ANT_WIDGET_CONFIG
  : {};

const CFG = {
  apiUrl:               typeof USER_CFG.apiUrl === 'string' ? USER_CFG.apiUrl.trim() : '',
  refreshIntervalMs:    Number(USER_CFG.refreshIntervalMs) > 0 ? Number(USER_CFG.refreshIntervalMs) : 180000,
  greetIntervalSec:     Number(USER_CFG.greetIntervalSec) > 0 ? Number(USER_CFG.greetIntervalSec) : 5,
  bubbleDurationMs:     Number(USER_CFG.bubbleDurationMs) > 0 ? Number(USER_CFG.bubbleDurationMs) : 2000,
  announceIntervalMs:   Number(USER_CFG.announceIntervalMs) > 0 ? Number(USER_CFG.announceIntervalMs) : 20000,
  femaleIntervalMs:     Number(USER_CFG.femaleIntervalMs) > 0 ? Number(USER_CFG.femaleIntervalMs) : 90000,
  hintText:             typeof USER_CFG.hintText === 'string' ? USER_CFG.hintText : '👆 Coba klik, tahan, atau seret semutnya!',
  showHint:             USER_CFG.showHint !== false,
  alwaysVisibleMobile:  !!USER_CFG.alwaysVisibleMobile,
  initialAnnouncements: Array.isArray(USER_CFG.announcements) ? USER_CFG.announcements : [],
  initialLines:         (USER_CFG.lines && typeof USER_CFG.lines === 'object') ? USER_CFG.lines : {}
};

function ensureAntDom() {
  if (document.getElementById('ant-widget') && document.getElementById('stage') && document.getElementById('ant')) {
    return;
  }
  const root = document.createElement('div');
  root.id = 'ant-widget';
  root.setAttribute('aria-label', 'Widget semut interaktif');
  root.innerHTML =
    '<div class="ant-widget-internal" aria-hidden="true">'
    + '<div id="antWidgetPatienceDots"><i></i><i></i><i></i><i></i><i></i><i></i></div>'
    + '<span id="antWidgetPatienceLabel"></span>'
    + '<span id="antWidgetPatienceNote"></span>'
    + '<span id="antWidgetHoldNote"></span>'
    + '<span id="antWidgetStatus"></span>'
    + '</div>'
    + '<div class="click-hint" id="clickHint"></div>'
    + '<div class="stage" id="stage">'
    +   '<div class="ant ant-girl" id="antGirl" aria-hidden="true">'
    +     '<div class="bubble" id="girlBubble">Hai...</div>'
    +     '<div class="ant-flip" id="girlFlip">'
    +       '<div class="ant-inner">'
    +         '<div class="ant-antenna a1"></div><div class="ant-antenna a2"></div>'
    +         '<div class="ant-head"></div><div class="ant-eye e1"></div><div class="ant-eye e2"></div>'
    +         '<div class="ant-neck"></div><div class="ant-thorax"></div><div class="ant-waist"></div><div class="ant-abdomen"></div>'
    +         '<div class="ant-leg l1"></div><div class="ant-leg l2"></div><div class="ant-leg l3"></div>'
    +         '<div class="ant-leg r1"></div><div class="ant-leg r2"></div><div class="ant-leg r3"></div>'
    +         '<div class="v4-blush"></div>'
    +       '</div>'
    +     '</div>'
    +   '</div>'
    +   '<div class="ant" id="ant" role="button" tabindex="0" aria-label="Semut interaktif, klik, tahan, atau seret untuk berinteraksi">'
    +     '<div class="bubble" id="antBubble">Hai! 🐜</div>'
    +     '<div class="ant-flip" id="antFlip">'
    +       '<div class="ant-inner" id="antInner">'
    +         '<div class="ant-antenna a1"></div><div class="ant-antenna a2"></div>'
    +         '<div class="ant-head"></div><div class="ant-eye e1"></div><div class="ant-eye e2"></div>'
    +         '<div class="ant-neck"></div><div class="ant-thorax"></div><div class="ant-waist"></div><div class="ant-abdomen"></div>'
    +         '<div class="ant-leg l1"></div><div class="ant-leg l2"></div><div class="ant-leg l3"></div>'
    +         '<div class="ant-leg r1"></div><div class="ant-leg r2"></div><div class="ant-leg r3"></div>'
    +       '</div>'
    +     '</div>'
    +   '</div>'
    + '</div>';
  document.body.appendChild(root);
}

ensureAntDom();

/* ============================================================
   SETUP
   ============================================================ */
const stage     = document.getElementById('stage');
const ant       = document.getElementById('ant');
const antFlip   = document.getElementById('antFlip');
const antInner  = document.getElementById('antInner');
const antBubble = document.getElementById('antBubble');
const clickHint = document.getElementById('clickHint');
if (clickHint) clickHint.textContent = CFG.hintText;

const ANT_W = 56;
const GREET_INTERVAL_SEC    = CFG.greetIntervalSec;
const BUBBLE_DURATION_MS    = CFG.bubbleDurationMs;
const ANNOUNCE_INTERVAL_MS  = CFG.announceIntervalMs;
const FEMALE_INTERVAL_MS    = CFG.femaleIntervalMs;

function setGrabbingCursor(active) {
  document.documentElement.classList.toggle('ant-widget-grabbing', !!active);
}

/* ============================================================
   SHUFFLE BAG (KOCOK KARTU) — ACAK MERATA TANPA PENGULANGAN
   Semua kalimat tampil sekali secara acak sebelum dikocok ulang.
   ============================================================ */
const shuffleBags = new Map();

function shuffleArray(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function pickFromBag(key, items, getValue) {
  if (!Array.isArray(items) || !items.length) return null;
  if (items.length === 1) return items[0];

  const sig = items.map(item => String(getValue ? getValue(item) : item)).join('\u0001');
  let bag = shuffleBags.get(key);

  if (!bag || bag.sig !== sig) {
    bag = {
      sig,
      queue: [],
      lastVal: bag ? bag.lastVal : null
    };
    shuffleBags.set(key, bag);
  }

  if (!bag.queue.length) {
    bag.queue = shuffleArray(items.slice());
    const firstVal = String(getValue ? getValue(bag.queue[0]) : bag.queue[0]);
    if (bag.lastVal !== null && firstVal === bag.lastVal && bag.queue.length > 1) {
      const swapIdx = 1 + Math.floor(Math.random() * (bag.queue.length - 1));
      const tmp = bag.queue[0];
      bag.queue[0] = bag.queue[swapIdx];
      bag.queue[swapIdx] = tmp;
    }
  }

  const picked = bag.queue.shift();
  bag.lastVal = String(getValue ? getValue(picked) : picked);
  return picked;
}

/* ============================================================
   KONTEN SAPAAN + REAKSI
   ============================================================ */
// Sapaan normal (saat berjalan / idle)
const greetings = [
  'Hai! 🐜', 'Apa kabar? 😊', 'Cari gula~ 🍬',
  'Website siap! 🚀', 'Semangat! 💪', 'Jalan-jalan yuk! 🚶',
  'Hihi lucu ya! ✨', 'Aku semut rajin! 🌟', 'Mondar-mandir dulu~',
  'Eh, ada yang baru! 👀', 'Enak nih jalan santai~ 😌',
  'Jangan lupa istirahat! ☕', 'Aku jaga halaman ini! 🛡️',
  'Semut kecil, mimpi besar! 💫', 'Ngintip dikit ya~ 👀',
  'Kerja keras, semut kuat! 🔥', 'Selamat berkunjung! ✨',
  'Hari ini cerah ya~ ☀️', 'Aku di sini selalu! 🐜',
  'Sssst... jangan bilang siapa-siapa! 🤫'
];

// V2: percakapan berurutan disesuaikan dengan kesabaran, bukan animasi acak.
const reactionTalk = [
  { text:'Eh, halo!',              move:'v2-nudge', dust:2 },
  { text:'Hmm? Ada apa?',          move:'v2-nudge', dust:2 },
  { text:'Kok dicolek terus?',    move:'v2-wary', dust:3 },
  { text:'Udah dong...',          move:'v2-wary', dust:3 },
  { text:'Jangan ganggu aku lagi!', move:'v2-wary', dust:3 },
  { text:'IHH! AKU PERGI!',       move:'v2-angry',dust:5 }
];

// V5 (interact.js): fallback kalimat untuk interaksi angkat, lempar, dan geser makanan.
const v5Lines = {
  lift: [
    'Waaah! Turunin aku! 😵',
    'Hei, jangan dijewer!',
    'Ketinggian woi!! 🫣',
    'Eh eh, kakiku nggak napak!'
  ],
  throwLand: [
    'Aduh, pusing... 😵',
    'Woi, dikira bola apa?!',
    'Untung nggak penyok! 😅'
  ],
  gentleLand: [
    'Fiuh... akhirnya napak!',
    'Pelan-pelan dong naruhnya!',
    'Jangan dijewer lagi ya!'
  ],
  foodMove: [
    'Eh! Makananku kok jalan?! 😮',
    'Woi, lagi makan nih!',
    'Lho, makanannya pindah?!',
    'Jangan diambil dong! 😢'
  ]
};
function pickLocal(bagKey, arr){
  return pickFromBag('local:' + bagKey, arr) || arr[0];
}


/* Sumber pesan eksternal / konfigurasi: dua sumber kalimat, seluruhnya memakai shuffle bag. */
function normalizeAnnouncements(list) {
  if (!Array.isArray(list)) return [];
  return list.map(function (item) {
    if (typeof item === 'string') return { teks: item.trim() };
    if (item && typeof item.teks === 'string') return { id: item.id || 0, teks: item.teks.trim() };
    return null;
  }).filter(function (x) { return x && x.teks; });
}

const antSpeech = {
  lines: Object.assign({}, CFG.initialLines),
  announcements: normalizeAnnouncements(CFG.initialAnnouncements),
  lastAnnouncementAt: -1e9,
  loaded: false
};
function antSpeechPick(ctx,fallback){
  const list=antSpeech.lines[ctx];
  if(!Array.isArray(list)||!list.length)return fallback;
  const pick=pickFromBag('db:ctx:'+ctx, list);
  return pick || fallback;
}
function antSpeechLoad(){
  if (!CFG.apiUrl) {
    antSpeech.loaded = true;
    return;
  }
  fetch(CFG.apiUrl,{credentials:'same-origin',cache:'no-store'})
  .then(r=>r.ok?r.json():Promise.reject(new Error('api')))
  .then(data=>{
    if(!data.ok)return;
    antSpeech.lines=data.lines||{};
    antSpeech.announcements=normalizeAnnouncements(data.announcements);
    antSpeech.loaded=true;
  }).catch(()=>{/* Jika API tidak tersedia, gunakan kalimat bawaan / konfigurasi awal. */});
}
antSpeechLoad();
if (CFG.apiUrl) {
  setInterval(()=>{if(!document.hidden)antSpeechLoad()}, CFG.refreshIntervalMs);
}
function antSpeechAnnounce(){
  const speech=antSpeech,now=performance.now();
  if(!speech.announcements.length || now-speech.lastAnnouncementAt<ANNOUNCE_INTERVAL_MS || document.hidden ||
     holding || antDrag.active || v4Mode || clickStreak ||
     ['held','reacting','fleeing','hidden','peeking','obstructed','mobile-leaving','mobile-away','dragging','airborne','v4-watching-food'].includes(antC.state) ||
     (mobileC.enabled && (!mobileC.visible || mobileC.leaving)))return false;
  const picked=pickFromBag('db:announcements', speech.announcements, a => (a && a.teks ? a.teks : ''));
  const text=picked && picked.teks ? String(picked.teks) : '';
  if(!text)return false;
  speech.lastAnnouncementAt=now;
  showGreeting(text,'__announcement');
  const duration=Math.min(7000,Math.max(4000,2200+text.length*45));
  clearTimeout(showGreeting._t);
  showGreeting._t=setTimeout(()=>antBubble.classList.remove('show'),duration);
  antC.greetCooldown=Math.max(GREET_INTERVAL_SEC, Math.ceil(duration/1000)+1);
  return true;
}

/* ============================================================
   STATE SEMUT
   ============================================================ */
const antC = {
  x: 60,
  y: 0,                   // V5: offset vertikal saat diangkat/meluncur (<= 0)
  targetX: 0,
  dir: 1,
  state: 'walking',       // walking | idle | reacting | dragging | airborne | ...
  idleTimer: 0,
  reactTimer: 0,          // timer saat reaksi klik
  speed: 55,
  trailTimer: 0,
  greetCooldown: 2.5,     // sapaan pertama muncul 2,5 detik setelah halaman siap
  clickCount: 0           // untuk variasi reaksi
};

const antDrag = {
  active: false,
  endedAt: -1e9,
  vx: 0,
  vy: 0,
  bounced: false,
  wasFastThrow: false,
  throwStreak: 0,
  lastThrowAt: -1e9
};

function applyAntTransform() {
  if (antC.y < -0.5) {
    ant.style.transform = `translate3d(${antC.x}px, ${antC.y}px, 0)`;
  } else {
    antC.y = 0;
    ant.style.transform = `translateX(${antC.x}px)`;
  }
}

/* ============================================================
   EKSPRESI MATA: tatap penonton sebagai default, sesekali lirik jalan.
   ============================================================ */
let eyeLookTimeout = null;
let eyeTiltTimeout = null;
let eyeBlinkTimeout = null;

function lookAtViewer() {
  clearTimeout(eyeLookTimeout);
  antInner.classList.remove('ant-look-road');
}
function glanceAtRoad(duration = 850) {
  clearTimeout(eyeLookTimeout);
  antInner.classList.add('ant-look-road');
  eyeLookTimeout = setTimeout(() => {
    antInner.classList.remove('ant-look-road');
  }, duration);
}
function blinkAnt() {
  if (['reacting','held','dragging','airborne'].includes(antC.state)) return;
  clearTimeout(eyeBlinkTimeout);
  antInner.classList.add('ant-blink');
  eyeBlinkTimeout = setTimeout(() => antInner.classList.remove('ant-blink'), 145);
}
function tiltHead(duration = 900) {
  if (['reacting','held','dragging','airborne'].includes(antC.state)) return;
  clearTimeout(eyeTiltTimeout);
  antInner.classList.add('ant-head-tilt');
  eyeTiltTimeout = setTimeout(() => antInner.classList.remove('ant-head-tilt'), duration);
}
function endHeadTilt() {
  clearTimeout(eyeTiltTimeout);
  antInner.classList.remove('ant-head-tilt');
}
function scheduleNaturalBlink() {
  setTimeout(() => {
    if (!document.hidden) blinkAnt();
    scheduleNaturalBlink();
  }, 2800 + Math.random() * 3700);
}
scheduleNaturalBlink();

// Jarang melirik jalan; selebihnya pupil bergerak seperti versi DeepSeek.
setInterval(() => {
  if (document.hidden || antC.state !== 'walking') return;
  if (Math.random() < .38) glanceAtRoad(600 + Math.random() * 600);
}, 5200);

/* ============================================================
   BATAS LAYAR
   ============================================================ */
function getMinX() { return 10; }
function getMaxX() { return Math.max(10, stage.clientWidth - ANT_W - 10); }
function getMinY() { return -Math.max(120, window.innerHeight - 125); }

/* ============================================================
   ARAH HADAP
   ============================================================ */
function applyDirection() {
  antFlip.style.transform = antC.dir === 1 ? 'scaleX(1)' : 'scaleX(-1)';
}

/* ============================================================
   PILIH TARGET BARU (UJUNG LAYAR)
   ============================================================ */
function pickNewTarget() {
  cancelObstacle();
  antInner.classList.remove('v3-relief');
  antC.y = 0;
  applyAntTransform();
  lookAtViewer();
  endHeadTilt();
  const maxX = getMaxX();
  const minX = getMinX();

  // 75% target ujung berlawanan (perjalanan panjang)
  // 25% target acak di tengah (variasi)
  if (Math.random() < 0.75) {
    if (antC.x < (minX + maxX) / 2) {
      antC.targetX = maxX;
      antC.dir = 1;
    } else {
      antC.targetX = minX;
      antC.dir = -1;
    }
  } else {
    const target = minX + Math.random() * (maxX - minX);
    antC.targetX = target;
    antC.dir = target > antC.x ? 1 : -1;
  }

  applyDirection();
  antC.speed = 40 + Math.random() * 35;
  antC.state = 'walking';
  antFlip.classList.add('walking');
}

/* ============================================================
   BERHENTI SEBENTAR
   ============================================================ */
function pauseAndMaybeGreet() {
  antC.state = 'idle';
  antC.idleTimer = 1000 + Math.random() * 2000;
  antFlip.classList.remove('walking');
  lookAtViewer();
  if (Math.random() < .7) tiltHead(Math.min(antC.idleTimer - 150, 1100));
  if (Math.random() < .42) blinkAnt();

  if (antC.greetCooldown <= 0) {
    if (!antSpeechAnnounce()) {
      showGreeting();
      antC.greetCooldown = GREET_INTERVAL_SEC;
    }
  }
}

/* ============================================================
   TAMPILKAN SAPAAN NORMAL (BALON TAMPIL 2 DETIK)
   ============================================================ */
function positionBubbleSafe() {
  antBubble.style.left = '50%';
  const bubbleWidth = antBubble.offsetWidth;
  const desiredCenter = antC.x + ANT_W / 2;
  const minCenter = bubbleWidth / 2 + 8;
  const maxCenter = stage.clientWidth - bubbleWidth / 2 - 8;
  const safeCenter = Math.max(minCenter, Math.min(desiredCenter, Math.max(minCenter, maxCenter)));
  antBubble.style.left = (safeCenter - antC.x) + 'px';
}

function showGreeting(text = null, context = null) {
  const defaultMsg = text !== null ? text : (pickFromBag('fallback:greetings', greetings) || greetings[0]);
  const msg = context === '__announcement'
    ? defaultMsg
    : (context
      ? antSpeechPick(context, defaultMsg)
      : (text === null ? antSpeechPick('santai', defaultMsg) : defaultMsg));
  antBubble.textContent = msg;
  // Balon percakapan jangan terpotong saat semut berada di tepi HP.
  positionBubbleSafe();
  antBubble.classList.add('show');

  clearTimeout(showGreeting._t);
  showGreeting._t = setTimeout(() => {
    antBubble.classList.remove('show');
  }, BUBBLE_DURATION_MS);
}

/* ============================================================
   SAPAAN & PENGUMUMAN OTOMATIS TERJADWAL (5 DETIK / 20 DETIK)
   ============================================================ */
function autoGreetTick() {
  if (document.hidden || holding || antDrag.active || v4Mode || clickStreak) return;
  if (mobileC.enabled && (!mobileC.visible || mobileC.leaving)) return;
  if (!['walking', 'idle'].includes(antC.state)) return;
  if (antC.greetCooldown > 0) return;

  if (!antSpeechAnnounce()) {
    showGreeting();
    antC.greetCooldown = GREET_INTERVAL_SEC;
  }
}

/* ============================================================
   JEJAK KAKI
   ============================================================ */
function spawnTrail() {
  const t = document.createElement('span');
  t.className = 'trail';
  t.textContent = '·';
  const pos = antC.dir === 1
    ? antC.x + 4
    : antC.x + ANT_W - 8;
  t.style.left = pos + 'px';
  stage.appendChild(t);

  let op = 0.55;
  const fade = setInterval(() => {
    op -= 0.04;
    t.style.opacity = op;
    if (op <= 0) { clearInterval(fade); t.remove(); }
  }, 50);
}

/* ============================================================
   HANYA DEBU — tidak ada efek bintang, love, emoji atau confetti
   ============================================================ */
function spawnDust(count = 2, sprint = false) {
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (document.hidden) return;
  for (let i = 0; i < count; i++) {
    const p = document.createElement('span');
    p.className = 'v2-dust';
    const behind = antC.dir === 1 ? antC.x + 4 : antC.x + ANT_W - 7;
    p.style.left = (behind + (Math.random() - .5)*16) + 'px';
    p.style.bottom = (10 + Math.random()*9) + 'px';
    p.style.width = p.style.height = (6 + Math.random()*5) + 'px';
    const away = antC.dir === 1 ? -1 : 1;
    p.style.setProperty('--drift-x', (away*(13+Math.random()*(sprint?37:16))) + 'px');
    p.style.setProperty('--rise-y', (-9-Math.random()*(sprint?24:13)) + 'px');
    p.style.animationDelay = (i*25) + 'ms';
    stage.appendChild(p);
    p.addEventListener('animationend',()=>p.remove(),{once:true});
    setTimeout(()=>p.remove(),1200);
  }
}

/* ============================================================
   REAKSI KLIK — INTI INTERAKSI (V2.1: KLIK KE-6 BARU KABUR)
   ============================================================ */
const CLICK_WINDOW_MS = 3000; // Klik selanjutnya harus kurang dari 3 detik.
let lastClickAt = 0;
let clickStreak = 0;
let angerTimer = null;
let returnTimer = null;
let peekTimer = null;
let lastDustAt = 0;

function setPatience(n, note) {
  const dots = document.querySelectorAll('#patienceDots i, #antWidgetPatienceDots i');
  dots.forEach((dot,i)=>dot.classList.toggle('filled',i<n));
  const lbl = document.getElementById('patienceLabel') || document.getElementById('antWidgetPatienceLabel');
  if (lbl) lbl.textContent = n + ' / 6';
  const nt = document.getElementById('patienceNote') || document.getElementById('antWidgetPatienceNote');
  if (nt) nt.textContent = note;
}
function clearReactionStyles(){
  antInner.classList.remove('v2-nudge','v2-wary','v2-angry',
    'react-surprise','react-spin','react-hop','react-wiggle','react-shy','react-excite');
}
function reactToClick() {
  if (['fleeing','hidden','peeking','held','dragging','airborne'].includes(antC.state)) return;
  if (v4Mode) v4Cancel(false);
  cancelObstacle();
  const now = performance.now();
  clickStreak = (now - lastClickAt <= CLICK_WINDOW_MS) ? clickStreak + 1 : 1;
  lastClickAt = now;
  // Batasi ke tingkat 6: klik berikutnya tidak memutar hitungan ke 1.
  clickStreak = Math.min(clickStreak, 6);
  antC.clickCount++;

  lookAtViewer();
  endHeadTilt();
  antInner.classList.remove('ant-blink');
  antC.greetCooldown = GREET_INTERVAL_SEC;
  const cfg = reactionTalk[clickStreak-1];
  clearTimeout(reactToClick._t);
  clearTimeout(angerTimer);
  clearReactionStyles();
  void antInner.offsetWidth;
  antInner.classList.add(cfg.move);
  antC.state = 'reacting';
  antC.reactTimer = 1250;
  antFlip.classList.remove('walking','v2-sprinting');
  showGreeting(cfg.text,'klik_'+clickStreak);
  spawnDust(cfg.dust,clickStreak >= 6);
  const notes = ['', 'Masih ramah, cuma kaget sedikit.', 'Mulai heran...', 'Mulai risih.', 'Mulai kesal.', 'Kesabarannya nyaris habis!', 'MARAH! Si semut bersiap kabur.'];
  setPatience(clickStreak, notes[clickStreak]);
  clickHint.textContent = clickStreak < 6 ? 'Colek lagi sebelum 3 detik!' : 'Waduh, semutnya marah!';

  if (clickStreak === 6) {
    angerTimer = setTimeout(startFleeing, 510);
  } else {
    reactToClick._t = setTimeout(clearReactionStyles,650);
  }
}
function startFleeing(){
  clearReactionStyles();
  antC.y = 0;
  applyAntTransform();
  antC.state = 'fleeing';
  // Pilih ujung layar terdekat agar semut cepat benar-benar keluar.
  antC.dir = (antC.x < stage.clientWidth / 2) ? -1 : 1;
  applyDirection();
  antFlip.classList.add('walking','v2-sprinting');
  lastDustAt = 0;
}
function hideAfterFlee(){
  antC.state='hidden';
  ant.classList.add('v2-hiding');
  antFlip.classList.remove('walking','v2-sprinting');
  antBubble.classList.remove('show');
  clickHint.classList.remove('show');
  setPatience(6,'Dia kabur! Sebentar lagi mengintip dari tepi layar...');
  clearTimeout(returnTimer);
  returnTimer=setTimeout(startPeeking,3700);
}
function startPeeking(){
  antC.state='peeking';
  ant.classList.remove('v2-hiding');
  antC.dir *= -1; // Menghadap masuk lagi ke layar.
  applyDirection();
  const edgeX = antC.dir === 1 ? -30 : stage.clientWidth - 26;
  antC.x = edgeX;
  antC.y = 0;
  applyAntTransform();
  blinkAnt();
  showGreeting('Udah aman belum...?','kabur_intip');
  setPatience(0,'Dia mengintip... dan mulai berani kembali.');
  clearTimeout(peekTimer);
  peekTimer=setTimeout(()=>{
    clickStreak=0;
    lastClickAt=0;
    pickNewTarget();
    setPatience(0,'Semutnya sudah tenang. Coba lagi!');
  },1750);
}

/* ============================================================
   V3: KLIK DAN TAHAN — minta dilepaskan, lalu melompat lega
   Pointer Events menangani mouse & touch dengan satu alur.
   Sentuhan singkat tetap klik biasa (bukan klik tahan).
   Swipe untuk scrolling di HP TIDAK dihitung klik.
   ============================================================ */
const HOLD_MIN_MS = 380; // mouse: waktu minimum dianggap tahan
const TOUCH_HOLD_MIN_MS = 520; // HP: jangan bereaksi saat baru mulai scroll
const TOUCH_MOVE_TOLERANCE = 12;
let holding = false;
let activePointerId = null;
let activePointerType = null;
let holdStartedAt = 0;
let downX = 0, downY = 0, downScrollY = 0;
let touchHoldStartTimer = null;
let holdTimer800 = null;
let holdTimer1800 = null;

function setHoldNote(note){
  const el=document.getElementById('holdNote') || document.getElementById('antWidgetHoldNote');
  if(el) el.innerHTML = '<b>Status interaksi:</b> ' + note;
}
function clearHoldTimers(){
  clearTimeout(holdTimer800);
  clearTimeout(holdTimer1800);
  holdTimer800=holdTimer1800=null;
}
function clearHoldStyles(){
  setGrabbingCursor(false);
  ant.classList.remove('v3-grabbed','v5-dragging','v5-airborne');
  antFlip.style.setProperty('--drag-tilt','0deg');
  antInner.classList.remove('v3-held','v3-struggle','v3-kicking','v3-relief');
}
function beginHold(){
  if (['fleeing','hidden','peeking','held','dragging','airborne'].includes(antC.state)) return false;
  if (v4Mode) v4Cancel(false);
  // Jangan membatalkan animasi marah yang sudah dipicu oleh klik keenam.
  if (clickStreak>=6 && antC.state==='reacting') return false;
  clearTimeout(reactToClick._t);
  clearReactionStyles();
  lookAtViewer();
  endHeadTilt();
  antInner.classList.remove('ant-blink');
  cancelObstacle();
  antC.state='held';
  antFlip.classList.remove('walking');
  antInner.classList.add('v3-held');
  ant.classList.add('v3-grabbed');
  antBubble.classList.remove('show');
  clickHint.classList.remove('show');
  setHoldNote('Lho, kok ditahan? Badan sedikit merunduk dan matanya gelisah…');
  clearHoldTimers();
  holdTimer800=setTimeout(()=>{
    if(!holding || antC.state!=='held')return;
    antInner.classList.add('v3-struggle');
    showGreeting('Hei... lepas dong!','tahan_awal');
    setHoldNote('Semut mulai menggeliat: “Hei... lepas dong!”');
  },800);
  holdTimer1800=setTimeout(()=>{
    if(!holding || antC.state!=='held')return;
    antInner.classList.remove('v3-struggle');
    antInner.classList.add('v3-kicking');
    showGreeting('Sakit tau!','tahan_lanjut');
    setHoldNote('Wkwkwk! Sekarang kakinya nendang-nendang: “Sakit tau!”');
  },1800);
  return true;
}
function endHold(released=true){
  if(!holding)return;
  holding=false;
  clearHoldTimers();
  clearHoldStyles();
  antBubble.classList.remove('show');
  if(released){
    antInner.classList.add('v3-relief');
    antC.state='reacting';
    antC.reactTimer=1020;
    antC.greetCooldown=GREET_INTERVAL_SEC;
    showGreeting('Fiuh...','tahan_lepas');
    setHoldNote('Lepas! Semut melompat kecil, tarik napas: “Fiuh…” lalu lanjut jalan.');
  }else{
    pickNewTarget();
    setHoldNote('Gerakannya dibatalkan karena kursor bergeser/halaman digulir.');
  }
}

// HP: tunggu sampai jari diam sebelum mengaktifkan animasi klik-tahan.
// Jangan merebut gerakan vertikal dari browser (CSS tetap touch-action:pan-y).
function clearPendingTouchHold(){
  if(touchHoldStartTimer!==null){clearTimeout(touchHoldStartTimer);touchHoldStartTimer=null;}
}
function releasePointerCaptureIfMouse(id){
  if(activePointerType==='mouse' && id!==null){
    try{if(ant.hasPointerCapture(id))ant.releasePointerCapture(id)}catch(_){}
  }
}
function clearPress(cancelHold){
  clearPendingTouchHold();
  if(cancelHold && holding) endHold(false);
  activePointerId=null;
  activePointerType=null;
}
function scrollYNow(){
  return window.scrollY || window.pageYOffset || 0;
}
function touchHasMovedFromDown(e){
  return Math.hypot(e.clientX-downX,e.clientY-downY)>TOUCH_MOVE_TOLERANCE ||
    Math.abs(scrollYNow()-downScrollY)>3;
}

ant.addEventListener('contextmenu',(e)=>e.preventDefault());
ant.addEventListener('pointerdown',(e)=>{
  if(!e.isPrimary || (e.pointerType==='mouse' && e.button!==0))return;
  if(activePointerId!==null || holding || antDrag.active ||
     ['fleeing','hidden','peeking','dragging','airborne'].includes(antC.state))return;
  activePointerId=e.pointerId;
  activePointerType=e.pointerType;
  holdStartedAt=performance.now();
  downX=e.clientX;downY=e.clientY;downScrollY=scrollYNow();
  if(e.pointerType==='touch'){
    // Sentuhan pertama mungkin niatnya scroll, jadi JANGAN freeze di sini.
    clearPendingTouchHold();
    const id=e.pointerId;
    touchHoldStartTimer=setTimeout(()=>{
      touchHoldStartTimer=null;
      if(activePointerId!==id || holding || antDrag.active || Math.abs(scrollYNow()-downScrollY)>3)return;
      if(beginHold()) holding=true;
      else clearPress(false);
    },TOUCH_HOLD_MIN_MS);
  }else{
    holding=true;
    // Capture hanya mouse: scroll jari di HP tetap milik browser.
    try{ant.setPointerCapture(e.pointerId)}catch(_){}
    if(!beginHold()){
      releasePointerCaptureIfMouse(e.pointerId);
      clearPress(false);holding=false;
    }
  }
});
ant.addEventListener('pointermove',(e)=>{
  if(e.pointerId!==activePointerId || antDrag.active)return;
  const dx=e.clientX-downX,dy=e.clientY-downY;
  const exceeded=(activePointerType==='touch' ? touchHasMovedFromDown(e) : Math.hypot(dx,dy)>18);
  if(exceeded){
    const id=activePointerId;
    releasePointerCaptureIfMouse(id);
    clearPress(true);
  }
});
ant.addEventListener('pointerup',(e)=>{
  if(e.pointerId!==activePointerId)return;
  const id=activePointerId;
  releasePointerCaptureIfMouse(id);
  clearPendingTouchHold();
  if(antDrag.active || performance.now()-antDrag.endedAt<140){
    activePointerId=null;activePointerType=null;holding=false;
    return;
  }
  const elapsed=performance.now()-holdStartedAt;
  const isTouch=activePointerType==='touch';
  const wasHolding=holding;
  const moved=isTouch && touchHasMovedFromDown(e);
  activePointerId=null;activePointerType=null;
  if(moved){
    if(wasHolding) endHold(false);
    return; // Scroll/geser bukan colekan.
  }
  if(isTouch && !wasHolding){
    // Tap cepat HP: satu hitungan. Scroll tidak menyentuh hitungan.
    reactToClick();
    setHoldNote('Colekan singkat: satu klik. Tahan sebentar tanpa menggeser untuk protes semut.');
  }else if(elapsed < HOLD_MIN_MS){
    if(wasHolding)endHold(false);
    reactToClick();
    setHoldNote('Itu colek singkat, dihitung sebagai klik biasa. Tahan lebih lama untuk melihat reaksinya.');
  }else if(wasHolding){
    endHold(true);
  }
});
ant.addEventListener('pointercancel',(e)=>{
  if(e.pointerId===activePointerId && !antDrag.active)clearPress(true);
});
// Saat halaman bergulir, lepas setiap kandidat klik tahan di HP tanpa reaksi.
window.addEventListener('scroll',()=>{
  if(!antDrag.active && activePointerId!==null && activePointerType==='touch' &&
     Math.abs(scrollYNow()-downScrollY)>3)clearPress(true);
},{passive:true});
// Click native susulan setelah pointerup tidak boleh menambah hitungan.
// detail===0 dibiarkan untuk aksesibilitas (keyboard/alat bantu).
ant.addEventListener('click',(e)=>{
  e.stopPropagation();
  if(e.detail===0 && !holding && !antDrag.active)reactToClick();
});
ant.addEventListener('keydown',(e)=>{
  if(e.key==='Enter'||e.key===' '){e.preventDefault();reactToClick()}
});

// Hover — pointer berubah & hint muncul
ant.addEventListener('mouseenter', () => {
  if(CFG.showHint && clickHint && !antDrag.active) clickHint.classList.add('show');
});
ant.addEventListener('mouseleave', () => {
  clickHint.classList.remove('show');
});

/* ============================================================
   V4 — EVENT ACAK: TIDUR, MAKAN, MALU-MALU, TAMU BETINA
   Semua memakai satu pengendali, agar tidak terjadi tabrakan
   dengan klik, hold, kabur, drag, atau event V4 lainnya.
   ============================================================ */
const girlAnt = document.getElementById('antGirl');
const girlFlip = document.getElementById('girlFlip');
const girlBubble = document.getElementById('girlBubble');
const v4Status = document.getElementById('v4Status') || document.getElementById('antWidgetStatus');
const v4Timers = new Set();
let v4Mode = null;
let v4Food = null;
let v4NextRandom = null;
let v4NextFemale = null;
let femalePending = false;
let femaleRetryTimer = null;
const mobileQuery=window.matchMedia('(max-width: 600px)');
const mobileC={enabled:(mobileQuery.matches && !CFG.alwaysVisibleMobile),visible:!(mobileQuery.matches && !CFG.alwaysVisibleMobile),leaving:false,
  nextVisit:null,leaveTimer:null,specialTimer:null,girlTimer:null};
const girlC = { x:-70,dir:1,target:0,speed:76,walking:false,visible:false };
function v4SayStatus(str){ if(v4Status) v4Status.innerHTML = '<strong>Adegan:</strong> '+str; }
function v4Later(callback, ms) {
  const t=setTimeout(()=>{v4Timers.delete(t);callback()},ms);
  v4Timers.add(t);
  return t;
}
function v4ClearTimers(){v4Timers.forEach(clearTimeout);v4Timers.clear();}
function v4ClearFemaleRetry(){
  clearTimeout(femaleRetryTimer);
  femaleRetryTimer=null;
}
function v4GirlPosition(){girlAnt.style.transform='translateX('+girlC.x+'px)'}
function v4GirlFace(dir){girlC.dir=dir;girlFlip.style.transform=dir===1?'scaleX(1)':'scaleX(-1)'}
function v4GirlSay(msg, context){
  girlBubble.textContent=antSpeechPick(context||'betina_sapa',msg);
  girlBubble.style.left='50%';
  const width=girlBubble.offsetWidth;
  const half=width/2;
  const center=Math.max(half+7,Math.min(stage.clientWidth-half-7,girlC.x+ANT_W/2));
  girlBubble.style.left=(center-girlC.x)+'px';
  girlBubble.classList.add('show');
}
function v4GirlHide(){
  girlC.visible=false;girlC.walking=false;
  girlAnt.classList.remove('v4-visible');
  girlFlip.classList.remove('walking');girlBubble.classList.remove('show');
}
function v4RemoveFood(){
  if(v4Food){
    if(typeof window.interact==='function'){
      try{window.interact(v4Food).unset()}catch(_){}
    }
    v4Food.remove();
    v4Food=null;
  }
  if(!antDrag.active) setGrabbingCursor(false);
  sugar.dragging=false;sugar.inInertia=false;sugar.falling=false;sugar.y=0;sugar.vy=0;
}
function v4Cancel(resume=true){
  if (!v4Mode) return;
  v4Mode=null;
  v4ClearTimers();v4GirlHide();
  cancelObstacle();
  if(v4Food) sugar.resumeAt=performance.now()+2200;
  antInner.classList.remove('v4-asleep','v4-yawn','v4-nibble','v4-shy');
  ant.classList.remove('v2-hiding');
  antBubble.classList.remove('show');
  if(resume) pickNewTarget();
  v4SayStatus(mobileC.enabled?'Selesai. Semut melanjutkan kunjungan singkatnya.':'Selesai. Semut kembali patroli.');
}
function v4CanBegin(){
  return !document.hidden && !holding && !antDrag.active && !v4Mode &&
    (!mobileC.enabled || (mobileC.visible && !mobileC.leaving)) &&
    (antC.state==='walking' || antC.state==='idle') &&
    clickStreak===0 && !antInner.classList.contains('v3-relief');
}
function v4Start(mode, force=false){
  if(v4Food && mode!=='eat' && mode!=='girl' && !force) mode='eat';
  if (force && mobileC.enabled && !mobileC.visible) mobileEnter();
  if (['fleeing','hidden','peeking','held','dragging','airborne'].includes(antC.state)||holding||antDrag.active)return false;
  if (v4Mode) { if(!force)return false;v4Cancel(false); }
  if (!force && !v4CanBegin()) return false;
  if (force) {
    clearTimeout(reactToClick._t);clearTimeout(angerTimer);
    clearReactionStyles();clearHoldStyles();
    clickStreak=0;lastClickAt=0;
    setPatience(0,'Sekarang ada adegan acak.');
  }
  clearTimeout(showGreeting._t);
  antBubble.classList.remove('show');
  antInner.classList.remove('ant-blink','v3-relief');
  endHeadTilt();lookAtViewer();
  cancelObstacle();
  v4Mode=mode;antFlip.classList.remove('walking','v2-sprinting');
  if (mode==='sleep') v4Sleep();
  if (mode==='eat') v4GoEat();
  if (mode==='shy') v4GoShy();
  if (mode==='girl') v4GoGirl();
  return true;
}
/* 1) Tidur TIBA-TIBA, tidak menunggu user idle. */
function v4Sleep(){
  antC.state='v4-sleep';
  antInner.classList.add('v4-yawn');
  showGreeting('Hoooaaam...','tidur_menguap');
  v4SayStatus('Dia berhenti mendadak… menguap dan hampir tidur.');
  v4Later(()=>{
    if(v4Mode!=='sleep')return;
    antInner.classList.remove('v4-yawn');
    antInner.classList.add('v4-asleep');
    showGreeting('Zzz...','tidur_nyenyak');
    v4SayStatus('Semutnya ketiduran! Mata terpejam dan antena terkulai.');
  },1100);
  v4Later(()=>{
    if(v4Mode!=='sleep')return;
    antInner.classList.remove('v4-asleep');
    blinkAnt();showGreeting('Eh? Aku nggak tidur!','tidur_bangun');
    v4SayStatus('Dia terbangun dan pura-pura tadi tidak tidur. 😂');
  },5800);
  v4Later(()=>v4Cancel(true),8100);
}
/* Gula / makanan emoji berada di lantai dan bisa digeser / dilempar (V5 interact.js).
   Sisa dipertahankan selama halaman ini terbuka, termasuk saat kabur. */
const foodChoices = [
  {emoji:'🍬',name:'permen'}, {emoji:'🍪',name:'kukis'},
  {emoji:'🍞',name:'roti'}, {emoji:'🧀',name:'keju'}, {emoji:'🍩',name:'donat'}
];
const sugar = {
  x:0, y:0, vy:0,
  remaining:0, total:5.8, pause:0, resumeAt:0, finished:0,
  dragging:false, inInertia:false, falling:false,
  teaseCount:0, lastTeaseAt:-1e9
};
function sugarScale(){return .85*(.42+.58*Math.max(0,sugar.remaining/sugar.total));}
function sugarRender(){
  if(!v4Food)return;
  v4Food.style.left=(sugar.x-14)+'px';
  v4Food.style.setProperty('--food-y',sugar.y+'px');
  v4Food.style.setProperty('--food-scale',String(sugarScale()));
  v4Food.classList.toggle('v4-bitten',sugar.remaining<sugar.total*.78);
  v4Food.classList.toggle('v5-food-dragging',sugar.dragging);
}
function sugarTarget(){
  // Kepala mengikuti skala badan; gula tidak ikut berbalik bersama semut.
  const bodyScale=mobileC.enabled?.64:.72;
  const edge=antC.dir===1 ? sugar.x-14*sugarScale() : sugar.x+14*sugarScale();
  const mouth=28+antC.dir*28*bodyScale;
  antC.targetX=Math.max(getMinX(),Math.min(getMaxX(),edge-antC.dir*3-mouth));
}
function onFoodGrabbed(){
  const now=performance.now();
  if(v4Mode==='eat' && antC.state==='v4-eating'){
    antInner.classList.remove('v4-nibble');
    clearReactionStyles();
    void antInner.offsetWidth;
    antInner.classList.add('v2-nudge');
    sugar.teaseCount=(now-sugar.lastTeaseAt<=15000)?sugar.teaseCount+1:1;
    sugar.lastTeaseAt=now;
    const msg=sugar.teaseCount>=3 ? 'Iseng banget sih! Balikin! 😤' : pickLocal('foodMove',v5Lines.foodMove);
    showGreeting(msg,'makan_geser');
    antC.state='v4-watching-food';
    antFlip.classList.remove('walking');
    antInner.classList.add('ant-block-check');
    v4SayStatus('Makanan digeser! Semut kaget dan mengawasinya.');
  }else if(v4Mode==='eat' && antC.state==='v4-going-eat'){
    antInner.classList.add('ant-block-check');
  }
}
function onFoodMoved(){
  if(v4Mode!=='eat')return;
  if(['v4-going-eat','v4-watching-food'].includes(antC.state)){
    antC.dir=sugar.x>=antC.x+ANT_W/2?1:-1;
    applyDirection();
    sugarTarget();
    if(sugar.y<-16){
      antC.state='v4-watching-food';
      antFlip.classList.remove('walking');
      antInner.classList.add('ant-block-check','ant-head-tilt');
    }else{
      antInner.classList.remove('ant-head-tilt');
    }
  }
}
function onFoodSettled(){
  if(!v4Food || sugar.remaining<=0)return;
  if(v4Mode==='eat' && ['v4-watching-food','v4-going-eat'].includes(antC.state)){
    antInner.classList.remove('ant-block-check','ant-head-tilt','v2-nudge');
    antC.dir=sugar.x>=antC.x+ANT_W/2?1:-1;
    applyDirection();
    sugarTarget();
    antC.state='v4-going-eat';
    antFlip.classList.add('walking');
    v4SayStatus('Makanan mendarat. Semut langsung mengejarnya lagi!');
  }else if(!v4Mode){
    sugar.resumeAt=performance.now()+450;
  }
}
function bindFoodInteract(el){
  if(typeof window.interact!=='function' || !el)return;
  const foodInter=window.interact(el);
  if(typeof foodInter.styleCursor==='function') foodInter.styleCursor(false);
  foodInter.draggable({
    inertia:{
      resistance:10,
      minSpeed:50,
      endSpeed:12
    },
    listeners:{
      start(){
        sugar.dragging=true;
        sugar.inInertia=false;
        sugar.falling=false;
        sugar.vy=0;
        setGrabbingCursor(true);
        sugarRender();
        onFoodGrabbed();
      },
      move(event){
        const minX=20;
        const maxX=Math.max(minX,stage.clientWidth-20);
        sugar.x=Math.max(minX,Math.min(maxX,sugar.x+event.dx));
        if(!sugar.inInertia){
          const minY=-Math.min(240,Math.max(90,window.innerHeight-130));
          sugar.y=Math.min(0,Math.max(minY,sugar.y+event.dy));
        }
        sugarRender();
        onFoodMoved();
      },
      inertiastart(event){
        sugar.dragging=false;
        sugar.inInertia=true;
        if(!antDrag.active) setGrabbingCursor(false);
        if(sugar.y<0){
          sugar.falling=true;
          sugar.vy=Math.min(360,Math.max(-420,(event.velocityY||0)*0.45));
        }
        sugarRender();
      },
      end(){
        sugar.dragging=false;
        sugar.inInertia=false;
        if(!antDrag.active) setGrabbingCursor(false);
        if(sugar.y<0){
          sugar.falling=true;
        }else{
          onFoodSettled();
        }
        sugarRender();
      }
    }
  });
}
function foodPhysicsTick(dt){
  if(!v4Food || sugar.dragging)return;
  if(sugar.falling || sugar.y<0){
    sugar.vy+=1750*dt;
    sugar.y+=sugar.vy*dt;
    if(sugar.y>=0){
      sugar.y=0;
      if(Math.abs(sugar.vy)>190){
        sugar.vy=-Math.abs(sugar.vy)*0.36;
      }else{
        sugar.vy=0;
        sugar.falling=false;
        onFoodSettled();
      }
    }
    sugarRender();
  }
}
function v4GoEat(){
  if(!v4Food){
    const minFood=Math.min(90,stage.clientWidth/2);
    const maxFood=Math.max(minFood,stage.clientWidth-90);
    const center=antC.x+ANT_W/2;
    let direction=antC.dir;
    if(center+direction*145<minFood || center+direction*145>maxFood)
      direction*=-1;
    sugar.x=Math.max(minFood,Math.min(maxFood,center+direction*145));
    sugar.y=0;sugar.vy=0;sugar.dragging=false;sugar.inInertia=false;sugar.falling=false;
    sugar.remaining=sugar.total;
    v4Food=document.createElement('span');
    // Shuffle bag makanan agar semua variasi emoji muncul merata
    const chosen=pickFromBag('v4:food', foodChoices, f => f.emoji) || foodChoices[0];
    v4Food.className='v4-crumb v4-ground-food v4-emoji-food';
    v4Food.textContent=chosen.emoji;
    v4Food.title='Geser atau lempar makanannya!';
    v4Food.setAttribute('aria-label','Makanan semut, bisa digeser');
    stage.appendChild(v4Food);
    sugarRender();
    bindFoodInteract(v4Food);
    showGreeting('Eh, ada '+chosen.name+'!','makan_temu');
  }
  antC.dir=sugar.x>=antC.x+ANT_W/2?1:-1;
  applyDirection();sugarTarget();
  antC.state='v4-going-eat';
  antFlip.classList.add('walking');
  sugar.pause=.65;
  v4SayStatus('Makanan sudah ada di tanah. Semut berjalan mendekatinya.');
}
function v4EatAtCenter(){
  if(v4Mode!=='eat'||!v4Food)return;
  if(sugar.dragging || sugar.falling || sugar.y<-6){
    antC.state='v4-watching-food';
    antFlip.classList.remove('walking');
    return;
  }
  antC.state='v4-eating';
  antFlip.classList.remove('walking');
  sugar.pause=.65;
  v4SayStatus('Berhenti di samping makanan, lalu mulai makan.');
}
function sugarTick(dt){
  if(document.hidden)return;
  if(antC.state==='v4-watching-food'){
    if(!v4Food){v4Cancel(true);return;}
    antC.dir=sugar.x>=antC.x+ANT_W/2?1:-1;
    applyDirection();
    if(!sugar.dragging && !sugar.falling && sugar.y>=-2){
      onFoodSettled();
    }
    return;
  }
  if(antC.state==='v4-going-eat'){
    if(sugar.dragging || sugar.falling || sugar.y<-10){
      antC.dir=sugar.x>=antC.x+ANT_W/2?1:-1;
      applyDirection();
      sugarTarget();
      if(sugar.y>=-16 && Math.abs(antC.targetX-antC.x)>12){
        antFlip.classList.add('walking');
        v4MoveBoy(dt,Math.max(76,antC.speed),()=>{antFlip.classList.remove('walking');});
      }else{
        antFlip.classList.remove('walking');
      }
      return;
    }
    sugarTarget();
    antC.dir=sugar.x>=antC.x+ANT_W/2?1:-1;
    applyDirection();
    v4MoveBoy(dt,Math.max(55,antC.speed),v4EatAtCenter);
  }else if(antC.state==='v4-eating' && v4Food){
    if(sugar.dragging || sugar.falling || sugar.y<-6){
      onFoodGrabbed();
      return;
    }
    if(sugar.pause>0){
      sugar.pause-=dt;
      if(sugar.pause<=0){
        antInner.classList.add('v4-nibble');
        showGreeting('Nyam… nyam…','makan_kunyah');
      }
      return;
    }
    sugar.remaining=Math.max(0,sugar.remaining-dt);
    sugarRender();
    // Mendekat sedikit mengikuti sisi gula yang menyusut.
    sugarTarget();antC.x=antC.targetX;
    applyAntTransform();
    if(sugar.remaining<=0){
      antInner.classList.remove('v4-nibble');
      v4RemoveFood();
      antC.state='v4-eat-finished';sugar.finished=1.2;
      showGreeting('Kenyang~','makan_selesai');
      v4SayStatus('Makanannya habis. Semut selesai makan.');
    }
  }else if(antC.state==='v4-eat-finished'){
    sugar.finished-=dt;
    if(sugar.finished<=0)v4Cancel(true);
  }
}
function sugarTryResume(now){
  if(!v4Food || sugar.remaining<=0 || sugar.dragging || sugar.falling || sugar.y<-2 ||
     now<sugar.resumeAt || document.hidden || femalePending ||
     holding || antDrag.active || activePointerId!==null || clickStreak || v4Mode ||
     (mobileC.enabled && (!mobileC.visible || mobileC.leaving)) ||
     !['walking','idle'].includes(antC.state))return;
  v4Start('eat');
}
function sugarResize(){
  if(!v4Food)return;
  const margin=Math.min(90,stage.clientWidth/2);
  sugar.x=Math.max(margin,Math.min(stage.clientWidth-margin,sugar.x));
  const minY=-Math.min(240,Math.max(90,window.innerHeight-130));
  if(sugar.y<minY) sugar.y=minY;
  sugarRender();
  if(v4Mode==='eat' && ['v4-going-eat','v4-eating','obstructed'].includes(antC.state)){
    cancelObstacle(); antInner.classList.remove('v4-nibble');v4GoEat();
  }
}
/* 3) Benar-benar keluar ke pinggir, ngintip 2 kali malu-malu. */
function v4GoShy(){
  antC.state='v4-shy-going';
  const goLeft=antC.x+ANT_W/2<stage.clientWidth/2;
  antC.dir=goLeft?-1:1;
  antC.targetX=goLeft?-ANT_W-8:stage.clientWidth+8;
  applyDirection();antFlip.classList.add('walking');
  v4SayStatus('Tiba-tiba pemalu… dia pergi ke balik tepi layar.');
}
function v4ShyHidden(){
  if(v4Mode!=='shy')return;
  antC.state='v4-shy-hidden';
  antFlip.classList.remove('walking');
  ant.classList.add('v2-hiding');
  v4Later(()=>v4ShyPeek(1),850);
}
function v4ShyPeek(num){
  if(v4Mode!=='shy')return;
  antC.state='v4-shy-peek';
  ant.classList.remove('v2-hiding');
  antC.dir=antC.dir===1?-1:1; // tiap muncul balik muka ke dalam
  applyDirection();
  antC.x=antC.dir===1?-39:stage.clientWidth-17;
  antC.y=0;
  applyAntTransform();
  antInner.classList.add('v4-shy');
  showGreeting(num===1?'…':'Masih ada orang?',num===1?null:'malu_intip');
  v4SayStatus('Mengintip malu-malu dari pinggir. ('+num+'/2)');
  v4Later(()=>{
    if(v4Mode!=='shy')return;
    antBubble.classList.remove('show');
    antInner.classList.remove('v4-shy');
    ant.classList.add('v2-hiding');
    antC.x=antC.dir===1?-ANT_W-8:stage.clientWidth+8;
    applyAntTransform();
    if(num===1){
      // Balik arah agar langkah berikutnya kepala tetap ke dalam.
      antC.dir*=-1;
      v4Later(()=>v4ShyPeek(2),900);
    }else{
      v4Later(()=>{
        if(v4Mode!=='shy')return;
        ant.classList.remove('v2-hiding');
        antC.dir=antC.x<0?1:-1;
        applyDirection();
        antC.state='v4-shy-back';
        antC.targetX=Math.max(getMinX(),Math.min(getMaxX(),stage.clientWidth/2));
        antFlip.classList.add('walking');
        showGreeting('Hehe… aku balik.','malu_kembali');
      },800);
    }
  },1850);
}
/* 4) Semut betina pink: muncul rutin tiap 1,5 menit (PC & HP) + anti-hangus. */
function v4GoGirl(){
  antC.state='v4-meet-approach';
  antC.targetX=Math.max(getMinX(),Math.min(getMaxX(),stage.clientWidth/2-ANT_W/2));
  antC.dir=antC.targetX>=antC.x?1:-1;applyDirection();
  antFlip.classList.add('walking');
  v4SayStatus('Ada tamu spesial… si jantan berjalan ke tengah. 🌸');
}
function v4GirlEnter(){
  if(v4Mode!=='girl')return;
  antC.state='v4-meet';
  antFlip.classList.remove('walking');
  const fromLeft=(Math.random()<.5);
  const leftEdge=fromLeft?-70:stage.clientWidth+10;
  girlC.x=leftEdge;girlC.visible=true;girlC.walking=true;
  girlC.target=antC.x+(fromLeft?-65:65);
  girlC.speed=68;
  v4GirlFace(fromLeft?1:-1);
  v4GirlPosition();girlAnt.classList.add('v4-visible');girlFlip.classList.add('walking');
  antC.dir=fromLeft?-1:1;applyDirection();
  showGreeting('Eh… siapa tuh?','betina_jantan_awal');
  v4SayStatus('Semut betina pink masuk perlahan dari pinggir layar.');
}
function v4GirlMeet(){
  if(v4Mode!=='girl')return;
  girlC.walking=false;girlFlip.classList.remove('walking');

  v4GirlSay('Hai…','betina_sapa');
  blinkAnt();tiltHead(1250);
  v4SayStatus('Saling lihat… si jantan agak salah tingkah. 🤭');
  v4Later(()=>{if(v4Mode==='girl'){showGreeting('E-eh… hai juga.','betina_jantan_balas');v4GirlSay('Aku cuma lewat~','betina_obrol')}},1900);
  v4Later(()=>{
    if(v4Mode!=='girl')return;
    v4GirlSay('Dadaa~','betina_pamit');
    v4SayStatus('Si betina pamit. Si jantan masih melongo.');
    v4Later(()=>{
      if(v4Mode!=='girl')return;
      girlBubble.classList.remove('show');
      girlC.walking=true;
      // Pergi ke tepi asal sambil tetap menghadap arah langkah.
      girlC.target=girlC.dir===1?-70:stage.clientWidth+10;
      v4GirlFace(-girlC.dir);
      girlFlip.classList.add('walking');
    },800);
  },5000);
}
function v4GirlFinish(){
  if(v4Mode!=='girl')return;
  girlC.walking=false;girlFlip.classList.remove('walking');
  v4GirlHide();showGreeting('Lho… udah pergi?','betina_jantan_akhir');
  v4SayStatus('Semut betina pergi. Si jantan bengong sebentar. 😂');
  v4Later(()=>v4Cancel(true),2200);
}
/* Pergerakan khusus di loop utama — tetap fixed, ikut viewport. */
function v4MoveBoy(dt, speed, arrival){
  const delta=antC.targetX-antC.x;
  if(Math.abs(delta)<=speed*dt){
    antC.x=antC.targetX;applyAntTransform();arrival();
  }else{
    antC.x+=Math.sign(delta)*speed*dt;applyAntTransform();
  }
}
function v4Tick(dt){
  if(v4Mode==='eat')sugarTick(dt);
  else if(antC.state==='v4-shy-going')v4MoveBoy(dt,145,v4ShyHidden);
  else if(antC.state==='v4-shy-back')v4MoveBoy(dt,84,()=>{v4Cancel(true)});
  else if(antC.state==='v4-meet-approach')v4MoveBoy(dt,115,v4GirlEnter);
  if(v4Mode==='girl' && girlC.visible && girlC.walking){
    const delta=girlC.target-girlC.x,step=girlC.speed*dt;
    if(Math.abs(delta)<=step){
      girlC.x=girlC.target;v4GirlPosition();girlC.walking=false;
      if(girlC.target<0||girlC.target>stage.clientWidth)v4GirlFinish();
      else v4GirlMeet();
    }else{girlC.x+=Math.sign(delta)*step;v4GirlPosition()}
  }
}
/* Scheduler acak:
   - Sleep/makan/malu dicek tiap 28–46 detik (ditahan sebentar jika semut betina sedang antre).
   - Semut betina: tiap 1,5 menit (PC & HP) dengan mekanisme anti-hangus (antre & coba ulang tiap 2,5 detik). */
function v4ScheduleOrdinary(){
  clearTimeout(v4NextRandom);
  v4NextRandom=setTimeout(()=>{
    if(!mobileC.enabled && !femalePending && v4CanBegin()){
      const roll=Math.random();
      v4Start(roll<.34?'sleep':roll<.70?'eat':'shy');
    }
    v4ScheduleOrdinary();
  },28000+Math.random()*18000);
}
function v4TryRunPendingFemale(){
  if(!femalePending)return;
  v4ClearFemaleRetry();

  if(document.hidden){
    femaleRetryTimer=setTimeout(v4TryRunPendingFemale,2500);
    return;
  }

  if(mobileC.enabled){
    if(!mobileC.visible){
      mobileEnter(true);
    }else if(!mobileC.leaving){
      clearTimeout(mobileC.leaveTimer);
      mobileC.leaveTimer=setTimeout(mobileTryExit,41000);
    }
  }

  if(v4CanBegin()){
    femalePending=false;
    clearTimeout(mobileC.specialTimer);
    if(v4Start('girl')){
      v4ScheduleFemale();
      return;
    }
    femalePending=true;
  }

  // Anti-hangus: tunggu semut jantan selesai dulu, lalu masuk otomatis
  femaleRetryTimer=setTimeout(v4TryRunPendingFemale,2500);
}
function v4ScheduleFemale(){
  clearTimeout(v4NextFemale);
  v4NextFemale=setTimeout(()=>{
    femalePending=true;
    v4TryRunPendingFemale();
  }, FEMALE_INTERVAL_MS);
}

/* ============================================================
   V5: ANGKAT & LEMPAR SEMUT (taye/interact.js + FISIKA GRAVITASI)
   Koordinasi penuh dengan V2 (klik), V3 (tahan diam), dan scroll HP.
   ============================================================ */
function finishAntLanding(){
  antC.y=0;
  applyAntTransform();
  clearHoldStyles();
  clearReactionStyles();
  const now=performance.now();
  spawnDust(antDrag.wasFastThrow ? 5 : 3, antDrag.wasFastThrow);

  antDrag.throwStreak=(now-antDrag.lastThrowAt<=12000) ? antDrag.throwStreak+1 : 1;
  antDrag.lastThrowAt=now;

  // 1) Jika sedang ada tamu betina pink: lanjutkan adegan khusus
  if(girlC.visible){
    const girlDist=Math.abs((antC.x+ANT_W/2)-(girlC.x+ANT_W/2));
    v4Mode='girl';
    v4ClearTimers();
    antC.state='v4-meet';
    if(girlDist<95){
      antDrag.throwStreak=0;
      antC.dir=girlC.x>=antC.x?1:-1;
      applyDirection();
      antInner.classList.add('v4-shy');
      showGreeting('E-eh… maaf jatuh di sini!','seret_ketemu_betina');
      v4GirlSay('Lho, kok jatuh dari langit?! 😳','betina_kaget_lempar');
    }else{
      showGreeting('Aduh, mendarat kejauhan…','seret_turun');
      v4GirlSay('Duh, aku duluan ya~','betina_pamit');
    }
    v4Later(()=>{
      if(v4Mode!=='girl' || !girlC.visible)return;
      antInner.classList.remove('v4-shy');
      girlBubble.classList.remove('show');
      girlC.walking=true;
      girlC.target=girlC.x<stage.clientWidth/2 ? -70 : stage.clientWidth+10;
      v4GirlFace(girlC.target<girlC.x?-1:1);
      girlFlip.classList.add('walking');
    },2500);
    return;
  }

  // 2) Mendarat tepat di dekat makanan emoji -> langsung senang & makan!
  if(v4Food && sugar.remaining>0 && !sugar.dragging && Math.abs((antC.x+ANT_W/2)-sugar.x)<75){
    antDrag.throwStreak=0;
    antInner.classList.add('react-excite');
    antC.state='reacting';
    antC.reactTimer=900;
    antC.greetCooldown=GREET_INTERVAL_SEC;
    showGreeting('Eh, langsung ketemu makanan! 😋','seret_ketemu_makan');
    sugar.resumeAt=now+950;
    return;
  }

  // 3) Dilempar 3x berturut-turut dalam 12 detik -> pusing & kabur!
  if(antDrag.throwStreak>=3){
    antDrag.throwStreak=0;
    clickStreak=6;
    lastClickAt=now;
    antInner.classList.add('v2-angry');
    antC.state='reacting';
    antC.reactTimer=1250;
    showGreeting('CUKUP! AKU PUSING! 😵','seret_marah');
    setPatience(6,'Dilempar terus! Semutnya pusing dan kabur.');
    clearTimeout(angerTimer);
    angerTimer=setTimeout(startFleeing,560);
    return;
  }

  // 4) Mendarat normal
  antInner.classList.add(antDrag.wasFastThrow ? 'react-wiggle' : 'v3-relief');
  antC.state='reacting';
  antC.reactTimer=antDrag.wasFastThrow ? 1350 : 1050;
  antC.greetCooldown=GREET_INTERVAL_SEC;
  showGreeting(
    antDrag.wasFastThrow ? pickLocal('throwLand',v5Lines.throwLand) : pickLocal('gentleLand',v5Lines.gentleLand),
    antDrag.wasFastThrow ? 'seret_lempar' : 'seret_turun'
  );
  setHoldNote('Semut mendarat kembali di lantai!');
}

function initAntInteract(){
  if(typeof window.interact!=='function')return;
  // Toleransi 10px agar klik singkat V2 & tahan diam V3 tetap presisi.
  window.interact.pointerMoveTolerance(10);

  const antInter=window.interact(ant);
  // Matikan kursor move (tanda plus) bawaan interact.js; pakai CSS pointer -> grabbing.
  if(typeof antInter.styleCursor==='function') antInter.styleCursor(false);

  antInter.draggable({
    inertia:false,
    listeners:{
      start(event){
        if(['fleeing','hidden','peeking','mobile-away','mobile-leaving','airborne'].includes(antC.state)){
          event.interaction.stop();
          return;
        }
        // Di HP, jangan rebut scroll vertikal jika user tidak sedang menahan semut.
        if(event.pointerType==='touch' && !holding && Math.abs(event.dy)>Math.abs(event.dx)*1.15){
          event.interaction.stop();
          return;
        }

        // Ambil alih dengan bersih dari V2/V3/V4
        releasePointerCaptureIfMouse(activePointerId);
        clearPendingTouchHold();
        clearHoldTimers();
        clearTimeout(reactToClick._t);
        clearTimeout(angerTimer);
        clearReactionStyles();
        cancelObstacle();
        endHeadTilt();
        lookAtViewer();
        antInner.classList.remove('ant-blink','v3-struggle','v3-relief','v4-asleep','v4-yawn','v4-nibble','v4-shy');

        if(v4Mode==='girl' && girlC.visible){
          v4ClearTimers();
          v4Mode='girl-paused';
          girlC.walking=false;
          girlFlip.classList.remove('walking');
          v4GirlSay('Lho?! Mau dibawa ke mana?! 😮','betina_kaget_angkat');
        }else if(v4Mode){
          v4Cancel(false);
        }

        holding=false;
        activePointerId=null;
        activePointerType=null;

        antDrag.active=true;
        antDrag.vx=0;
        antDrag.vy=0;
        antDrag.bounced=false;
        antDrag.wasFastThrow=false;

        antC.state='dragging';
        antFlip.classList.remove('walking','v2-sprinting');
        ant.classList.add('v5-dragging','v3-grabbed');
        antInner.classList.add('v3-held','v3-kicking');
        setGrabbingCursor(true);
        clickHint.classList.remove('show');
        showGreeting(pickLocal('lift',v5Lines.lift),'seret_angkat');
        setHoldNote('Semut sedang diangkat! Lepas untuk menjatuhkan atau melemparnya.');
      },
      move(event){
        if(!antDrag.active)return;
        antC.x=Math.max(0,Math.min(stage.clientWidth-ANT_W,antC.x+event.dx));
        antC.y=Math.min(0,Math.max(getMinY(),antC.y+event.dy));
        applyAntTransform();

        // Haluskan kecepatan agar lemparan tetap akurat meski berhenti sesaat sebelum dilepas
        antDrag.vx=antDrag.vx*0.45+(event.velocityX||0)*0.55;
        antDrag.vy=antDrag.vy*0.45+(event.velocityY||0)*0.55;

        const tilt=Math.max(-22,Math.min(22,event.dx*1.4));
        antFlip.style.setProperty('--drag-tilt',tilt.toFixed(1)+'deg');
        if(antBubble.classList.contains('show')) positionBubbleSafe();
      },
      end(event){
        if(!antDrag.active)return;
        antDrag.active=false;
        antDrag.endedAt=performance.now();
        setGrabbingCursor(false);

        const vx=Math.abs(event.velocityX||0)>Math.abs(antDrag.vx)*0.5 ? (event.velocityX||0) : antDrag.vx;
        const vy=Math.abs(event.velocityY||0)>Math.abs(antDrag.vy)*0.5 ? (event.velocityY||0) : antDrag.vy;
        antDrag.vx=Math.max(-820,Math.min(820,vx));
        antDrag.vy=Math.max(-760,Math.min(480,vy));
        antDrag.bounced=false;
        antDrag.wasFastThrow=Math.hypot(antDrag.vx,antDrag.vy)>360 || antC.y<-95;

        ant.classList.remove('v5-dragging','v3-grabbed');
        ant.classList.add('v5-airborne');
        antFlip.style.setProperty('--drag-tilt','0deg');
        if(Math.abs(antDrag.vx)>70){
          antC.dir=antDrag.vx>0?1:-1;
          applyDirection();
        }
        antC.state='airborne';
      }
    }
  });
}

function airborneTick(dt){
  antDrag.vy+=1850*dt;
  antDrag.vx*=Math.exp(-1.4*dt);
  antC.x+=antDrag.vx*dt;
  antC.y+=antDrag.vy*dt;

  // Pantul di dinding kiri & kanan layar
  const minX=getMinX(), maxX=getMaxX();
  if(antC.x<minX){
    antC.x=minX;
    antDrag.vx=Math.abs(antDrag.vx)*0.55;
    antC.dir=1;applyDirection();
    spawnDust(2,false);
  }else if(antC.x>maxX){
    antC.x=maxX;
    antDrag.vx=-Math.abs(antDrag.vx)*0.55;
    antC.dir=-1;applyDirection();
    spawnDust(2,false);
  }

  // Jangan melewati batas atas viewport
  const minY=getMinY();
  if(antC.y<minY){
    antC.y=minY;
    if(antDrag.vy<0) antDrag.vy*=-0.3;
  }

  // Sentuh lantai
  if(antC.y>=0){
    antC.y=0;
    if(!antDrag.bounced && Math.abs(antDrag.vy)>260){
      antDrag.bounced=true;
      antDrag.vy=-Math.abs(antDrag.vy)*0.34;
      antDrag.vx*=0.65;
      spawnDust(3,true);
    }else if(Math.abs(antDrag.vx)>45){
      antDrag.vy=0;
      antDrag.vx*=Math.exp(-10*dt);
    }else{
      finishAntLanding();
      return;
    }
  }
  applyAntTransform();
}

/* ===== V4 PATCH: KUNJUNGAN SESEKALI DI LAYAR HP =====
   Desktop tetap memakai patroli penuh. Layar HP tidak ditutupi semut terus-menerus.
   Jantan: kunjungan pertama 10-17 dtk; berikutnya 90-150 dtk setelah pergi.
   Saat muncul, berlangsung 18-26 dtk, lalu berjalan keluar layar.
   Betina: tiap 1,5 menit (anti-hangus, otomatis memanggil jantan untuk adegan temu).
   Saat sedang diklik/ditahan/diseret/bercerita, semut TIDAK langsung ditarik keluar.
*/
function mobileClearVisitTimers(){
  clearTimeout(mobileC.nextVisit); clearTimeout(mobileC.leaveTimer);
  clearTimeout(mobileC.specialTimer); clearTimeout(mobileC.girlTimer);
}
function mobileScheduleVisit(first=false){
  if(!mobileC.enabled)return;
  clearTimeout(mobileC.nextVisit);
  mobileC.nextVisit=setTimeout(()=>{
    if(document.hidden){mobileScheduleVisit(false);return}
    mobileEnter();
  }, first ? 10000+Math.random()*7000 : 90000+Math.random()*60000);
}
function mobileHideBoy(){
  if(!mobileC.enabled)return;
  mobileC.visible=false;mobileC.leaving=false;
  ant.classList.add('mobile-offstage');
  antFlip.classList.remove('walking','v2-sprinting');
  antBubble.classList.remove('show');
  clickHint.classList.remove('show');
  antC.state='mobile-away';
  if(!girlC.visible)stage.classList.add('mobile-empty');
  v4SayStatus('HP: semut sedang pergi. Akan mampir lagi nanti.');
  mobileScheduleVisit();
}
function mobileTryExit(){
  if(!mobileC.enabled||!mobileC.visible)return;
  if(document.hidden || holding || antDrag.active || v4Mode || femalePending || clickStreak ||
    !['idle','walking'].includes(antC.state)){
    mobileC.leaveTimer=setTimeout(mobileTryExit,2500);
    return;
  }
  mobileC.leaving=true;
  antC.state='mobile-leaving';
  antC.dir=antC.x<stage.clientWidth/2?-1:1;
  antC.targetX=antC.dir===-1?-ANT_W-12:stage.clientWidth+12;
  applyDirection();antFlip.classList.add('walking');
  antBubble.classList.remove('show');
  v4SayStatus('HP: semut pamit dan berjalan keluar layar.');
}
function mobileEnter(forGirl=false){
  if(!mobileC.enabled)return;
  clearTimeout(mobileC.nextVisit);
  clearTimeout(mobileC.leaveTimer);
  clearTimeout(mobileC.specialTimer);
  mobileC.visible=true;mobileC.leaving=false;
  ant.classList.remove('mobile-offstage','v2-hiding');
  stage.classList.remove('mobile-empty');
  if(['mobile-away','mobile-leaving'].includes(antC.state)){
    const fromLeft=Math.random()<.5;
    antC.x=fromLeft?-ANT_W-4:stage.clientWidth+4;
    antC.y=0;
    applyAntTransform();
    antC.dir=fromLeft?1:-1;
    applyDirection();pickNewTarget();
  }
  antC.greetCooldown=Math.min(antC.greetCooldown, 2);
  v4SayStatus('HP: semut jantan mampir sebentar'+(forGirl?' karena ada tamu…':'!'));
  mobileC.leaveTimer=setTimeout(mobileTryExit,forGirl?41000:18000+Math.random()*8000);
  // Perilaku V4 masih mungkin muncul tanpa menjadikan semut terus-terusan patroli.
  if(!forGirl && !femalePending && Math.random()<.5){
    mobileC.specialTimer=setTimeout(()=>{
      if(!femalePending && v4CanBegin()){
        const roll=Math.random();
        v4Start(roll<.34?'sleep':roll<.70?'eat':'shy');
      }
    },4500+Math.random()*4500);
  }
}
function mobileConfigure(){
  cancelObstacle();
  forgetObstaclePointer();
  if(antC.state==='obstructed'){
    if(v4Mode==='eat' && v4Food)v4GoEat();else pickNewTarget();
  }
  mobileC.enabled=(mobileQuery.matches && !CFG.alwaysVisibleMobile);
  mobileClearVisitTimers();
  if(mobileC.enabled){
    // Jaga adegan yang sedang berlangsung, tetapi hentikan patroli terus-menerus.
    if(v4Mode||['held','fleeing','hidden','peeking','reacting','dragging','airborne'].includes(antC.state)){
      mobileC.visible=true;
      mobileC.leaveTimer=setTimeout(mobileTryExit,25000);
    }else{
      mobileC.visible=false; mobileC.leaving=false;
      antC.state='mobile-away';
      antFlip.classList.remove('walking');
      ant.classList.add('mobile-offstage');
      stage.classList.add('mobile-empty');
      mobileScheduleVisit(true);
    }
  }else{
    mobileC.visible=true;mobileC.leaving=false;
    ant.classList.remove('mobile-offstage');
    stage.classList.remove('mobile-empty');
    if(['mobile-away','mobile-leaving'].includes(antC.state)){
      antC.x=getMinX();antC.y=0;applyAntTransform();
      pickNewTarget();
    }
  }
  if(!femalePending && !v4NextFemale) v4ScheduleFemale();
  else if(femalePending) v4TryRunPendingFemale();
  v4ScheduleOrdinary();
}
mobileQuery.addEventListener('change',mobileConfigure);

/* Hadangan mouse: hanya di depan kepala, tanpa mengambil klik/scroll. */
const obstacle = { pointer:false, x:0, y:0, movedAt:0, phase:null,
  elapsed:0, clearFor:0, lastAt:-Infinity, cooldown:0, repeated:false };
const obstacleHead = antInner.querySelector('.ant-head');
window.addEventListener('pointermove', e => {
  if(e.pointerType !== 'mouse') { obstacle.pointer=false; return; }
  if(!obstacle.pointer || Math.hypot(e.clientX-obstacle.x,e.clientY-obstacle.y)>2)
    obstacle.movedAt=performance.now();
  obstacle.pointer=true; obstacle.x=e.clientX; obstacle.y=e.clientY;
}, {passive:true});
function forgetObstaclePointer(){ obstacle.pointer=false; }
document.documentElement.addEventListener('pointerleave',forgetObstaclePointer);
window.addEventListener('blur',()=>{forgetObstaclePointer();setGrabbingCursor(false);});
window.addEventListener('scroll',forgetObstaclePointer,{passive:true});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    forgetObstaclePointer();
    setGrabbingCursor(false);
  }else if(femalePending){
    setTimeout(v4TryRunPendingFemale,800);
  }
});
function obstacleAhead(){
  if(!obstacle.pointer || document.hidden || mobileC.enabled || sugar.dragging || antDrag.active) return false;
  const r=obstacleHead.getBoundingClientRect();
  const ahead=antC.dir===1 ? obstacle.x-r.right : r.left-obstacle.x;
  return r.width>0 && ahead>=3 && ahead<=38 &&
    obstacle.y>=r.top-12 && obstacle.y<=r.bottom+14;
}
function cancelObstacle(){
  obstacle.phase=null;
  antInner.classList.remove('ant-block-check','ant-block-look');
}
function obstacleResume(now,turn){
  const returningToSugar=v4Mode==='eat' && !!v4Food;
  cancelObstacle();
  if(returningToSugar){
    antC.state='v4-going-eat';sugarTarget();
    antFlip.classList.add('walking');obstacle.cooldown=now+200;return;
  }
  if(turn) antC.dir*=-1;
  antC.targetX=antC.dir===1 ? getMaxX() : getMinX();
  antC.state='walking';
  applyDirection(); antFlip.classList.add('walking');
  obstacle.cooldown=now+650; // beri waktu animasi putar balik selesai
}
function obstacleTick(dt,now){
  if(obstacle.phase && antC.state!=='obstructed') cancelObstacle();
  if(!obstacle.phase){
    const approachingSugar=antC.state==='v4-going-eat' && v4Mode==='eat' && !sugar.dragging;
    if((antC.state!=='walking' && !approachingSugar) || holding || antDrag.active || activePointerId!==null || (v4Mode && !approachingSugar) ||
       clickStreak || mobileC.enabled || now<obstacle.cooldown ||
       now-obstacle.movedAt<120 || !obstacleAhead()) return;
    obstacle.repeated=now-obstacle.lastAt<8000;
    obstacle.lastAt=now; obstacle.phase='check'; obstacle.elapsed=0; obstacle.clearFor=0;
    antC.state='obstructed';
    antFlip.classList.remove('walking');
    endHeadTilt(); lookAtViewer();
    antInner.classList.add('ant-block-check');
    clearTimeout(showGreeting._t); antBubble.classList.remove('show');
    antC.greetCooldown=3;
  }
  obstacle.elapsed+=dt;
  if(obstacle.phase==='check'){
    obstacle.clearFor=obstacleAhead() ? 0 : obstacle.clearFor+dt;
    if(obstacle.clearFor>=.35){ obstacleResume(now,false); return; }
    if(v4Mode==='eat' && v4Food){
      if(obstacle.elapsed>.8)antInner.classList.add('ant-block-look');
      return; // Menunggu jalan menuju gula dibuka, bukan berbalik pergi.
    }
    if(obstacle.elapsed>=(obstacle.repeated ? 1.35 : .65)){
      obstacle.phase='back'; obstacle.elapsed=0;
      antInner.classList.remove('ant-block-look');
      antFlip.classList.add('walking');
    }else if(obstacle.repeated && obstacle.elapsed>.3){
      antInner.classList.add('ant-block-look');
    }
  }else if(obstacle.phase==='back'){
    antC.x=Math.max(getMinX(),Math.min(getMaxX(),antC.x-antC.dir*32*dt));
    applyAntTransform();
    if(obstacle.elapsed>=.32){
      antFlip.classList.remove('walking');
      obstacleResume(now,true);
    }
  }
}

initAntInteract();
mobileConfigure();

/* ============================================================
   POSISI AWAL
   ============================================================ */
antC.x = getMinX();
antC.y = 0;
applyAntTransform();
applyDirection();

// Tampilkan hint awal
if (CFG.showHint && clickHint) {
  setTimeout(() => {
    if(mobileC.enabled && !mobileC.visible)return;
    clickHint.classList.add('show');
    setTimeout(() => clickHint.classList.remove('show'), 2700);
  }, 1500);
}

// Mulai jalan. Jangan batalkan reaksi jika pengguna langsung mencolek semut.
setTimeout(() => {
  if (!mobileC.enabled && (antC.state === 'walking' || antC.state === 'idle')) pickNewTarget();
}, 1000);

/* ============================================================
   LOOP UTAMA
   ============================================================ */
let last = performance.now();

function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;

  if (antC.greetCooldown > 0) antC.greetCooldown -= dt;
  foodPhysicsTick(dt);
  sugarTryResume(now);
  obstacleTick(dt,now);
  if(v4Mode && !antDrag.active && antC.state!=='airborne') v4Tick(dt);
  autoGreetTick();

  if (antC.state === 'airborne') {
    airborneTick(dt);
  } else if (antC.state === 'walking') {
    const dx = antC.targetX - antC.x;
    const distance = Math.abs(dx);
    const step = antC.speed * dt;

    if (distance <= step) {
      antC.x = antC.targetX;
      applyAntTransform();
      pauseAndMaybeGreet();
    } else {
      antC.x += Math.sign(dx) * step;
      applyAntTransform();

      antC.trailTimer += dt * 1000;
      if (antC.trailTimer > 160) {
        antC.trailTimer = 0;
        spawnTrail();
      }
    }

  } else if (antC.state === 'mobile-leaving') {
    const dx=antC.targetX-antC.x;
    const step=130*dt;
    if(Math.abs(dx)<=step){
      antC.x=antC.targetX;
      applyAntTransform();
      mobileHideBoy();
    }else{
      antC.x+=Math.sign(dx)*step;
      applyAntTransform();
    }

  } else if (antC.state === 'idle') {
    antC.idleTimer -= dt * 1000;
    if (antC.idleTimer <= 0) {
      pickNewTarget();
    }

  } else if (antC.state === 'reacting') {
    antC.reactTimer -= dt * 1000;
    if (antC.reactTimer <= 0) {
      clearReactionStyles();
      pickNewTarget();
    }
  } else if (antC.state === 'fleeing') {
    antC.x += antC.dir * 395 * dt;
    applyAntTransform();
    if (now - lastDustAt >= 110) {
      lastDustAt = now;
      spawnDust(2,true);
    }
    if (antC.x < -ANT_W-5 || antC.x > stage.clientWidth+5) hideAfterFlee();
  }

  // Jika tidak diklik selama 3 detik, kesabarannya pulih secara alami.
  if (clickStreak > 0 && clickStreak < 6 && now - lastClickAt > CLICK_WINDOW_MS) {
    clickStreak = 0;
    setPatience(0,'Semutnya sudah kembali santai.');
  }
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);

/* ============================================================
   RESIZE
   ============================================================ */
window.addEventListener('resize', () => {
  sugarResize();
  const maxX = getMaxX();
  if (antC.x > maxX) {
    antC.x = maxX;
  }
  if (antC.y < getMinY()) {
    antC.y = getMinY();
  }
  applyAntTransform();
  if (antC.targetX > maxX && antC.state!=='mobile-leaving') antC.targetX = maxX;
});

/* ============================================================
   PUBLIC API (window.AntWidget)
   ============================================================ */
window.AntWidget = {
  trigger: function (mode) {
    if (['sleep', 'eat', 'shy', 'girl'].includes(mode)) {
      return v4Start(mode, true);
    }
    return false;
  },
  say: function (text, durationMs) {
    if (!text) return;
    if (mobileC.enabled && !mobileC.visible) mobileEnter(false);
    showGreeting(String(text), '__announcement');
    const dur = Number(durationMs) > 0 ? Number(durationMs) : Math.max(3000, BUBBLE_DURATION_MS);
    clearTimeout(showGreeting._t);
    showGreeting._t = setTimeout(() => antBubble.classList.remove('show'), dur);
  },
  setSpeech: function (payload) {
    if (!payload || typeof payload !== 'object') return;
    if (Array.isArray(payload.announcements)) {
      antSpeech.announcements = normalizeAnnouncements(payload.announcements);
    }
    if (payload.lines && typeof payload.lines === 'object') {
      antSpeech.lines = Object.assign({}, payload.lines);
    }
    shuffleBags.clear();
  },
  reload: function () {
    antSpeechLoad();
  },
  resetPatience: function () {
    clickStreak = 0;
    lastClickAt = 0;
    setPatience(0, 'Semut kembali santai.');
  }
};

})();
