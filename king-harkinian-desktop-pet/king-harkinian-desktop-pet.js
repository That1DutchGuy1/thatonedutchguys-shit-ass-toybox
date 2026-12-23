"use strict";

// ─── Constants ────────────────────────────────────────────────────────────────
const BASE_W = 268, BASE_H = 230;
const SPEED   = 3;
const TICK_MS = 16;
const VOICE_CHECK_EVERY = 300;
const VOICE_CHANCE = 0.55;
const FOOD_DISPLAY_SIZE = 180;
const FAT_EXPLODE_THRESHOLD = 300;
const POOP_SIZE = 128;
const FIST_SIZE = 96;
const SPONGE_SIZE = 128;
const SHOP_ITEM_SIZE = 68;
const SHOP_ROPE_MIN_LENGTH = 360;
const SHOP_HEAD_PIVOT = 0.23;
const SHOP_FIRE_MIN_TICKS = 300;
const SHOP_FIRE_MAX_TICKS = 660;
const SHOP_DISINTEGRATE_TICKS = 90;
const SHOP_FIRE_OAH_INTERVAL = 22;
const SHOP_OIL_SCRUB_TICKS = 24;
const SHOP_BOMB_BLAST_RADIUS = 94;
const ASH_PILE_TICKS = 600;
const FOOD_BIN_ANGRY_TICKS = 54;

const FOOD_FAT_POINTS = {
  "./assets/sprites/food/pizza.png": 8, "./assets/sprites/food/panini.png": 5, "./assets/sprites/food/happy-meal.png": 6,
  "./assets/sprites/food/chicken-bucket.png": 10, "./assets/sprites/food/cheesecake.png": 12, "./assets/sprites/food/ice-cream-cone.png": 7,
  "./assets/sprites/food/taco.png": 5, "./assets/sprites/food/burger.png": 9, "./assets/sprites/food/spaghetti.png": 3, "./assets/sprites/food/fish-and-chips.png": 8,
  "./assets/sprites/food/steak.png": 11, "./assets/sprites/food/cheese.png": 7, "./assets/sprites/food/salmon.png": 2, "./assets/sprites/food/hot-dog.png": 6,
  "./assets/sprites/food/french-fries.png": 4, "./assets/sprites/food/strawberry-cake.png": 15,
};
const FOOD_IMAGES = Object.keys(FOOD_FAT_POINTS);

const VOICE_LINES = [
  "./assets/audio/voice-lines/Dinner.mp3","./assets/audio/voice-lines/Mah-Boi.mp3","./assets/audio/voice-lines/King-Harkinian-Laugh.mp3",
  "./assets/audio/voice-lines/This-Peace-Is-What-All-True-Warriors-Strive-For.mp3",
  "./assets/audio/voice-lines/scrub-all-the-floors-in-hyrule.mp3","./assets/audio/voice-lines/duke-onkled-under-attack.mp3",
  "./assets/audio/voice-lines/enough.mp3","./assets/audio/voice-lines/im-going-to-gamelon.mp3","./assets/audio/voice-lines/hmm.mp3","./assets/audio/voice-lines/piece-of-shit.mp3",
  "./assets/audio/voice-lines/triforce-of-courage.mp3","./assets/audio/voice-lines/ship-sails.mp3","./assets/audio/voice-lines/wonder-whats-for-dinner.mp3",
  "./assets/audio/voice-lines/you-saved-me.mp3",
];
const AUDIO_FILES = [...new Set([
  ...VOICE_LINES,
  "./assets/audio/voice-lines/king-oah.mp3", "./assets/audio/voice-lines/king-hoa.mp3", "./assets/audio/other/eating.mp3", "./assets/audio/other/burp.mp3", "./assets/audio/other/hit.mp3",
  "./assets/audio/voice-lines/piece-of-shit.mp3", "./assets/audio/other/explode.mp3", "./assets/audio/voice-lines/enough.mp3", "./assets/audio/voice-lines/King-Harkinian-Laugh.mp3",
  "./assets/audio/voice-lines/hmm.mp3", "./assets/audio/other/shit.mp3", "./assets/audio/other/sponge-scrub.mp3",
  "./assets/audio/other/Bombs.mp3", "./assets/audio/other/Lamp-Oil.mp3", "./assets/audio/other/Rope.mp3",
  "./assets/audio/other/glass-break.mp3", "./assets/audio/other/burning.mp3", "./assets/audio/other/splat.mp3",
])];
const AUDIO_PATH_BY_FILENAME = new Map(AUDIO_FILES.map(path => [path.slice(path.lastIndexOf("/") + 1), path]));

const BEHAVIOURS = [
  ["walk",120],["bounce",90],["spin",60],["squish",80],["shake",50],
  ["zoom",70],["tilt",100],["stomp",60],["panic",80],["nod",70],
  ["moonwalk",90],["vibrate",45],["warp",75],["chalice",90],["flatline",100],
  ["dizzy",80],["creep",110],["glitch",55],["royalwave",80],["teleport",60],
  ["stretch",90],["helicopter",70],["hiccup",75],["microwave",65],
  ["buffering",70],["royal-tantrum",80],["rewind",75],
];
const THOUGHTS = [
  "Zelda, the pantry is under attack. I shall negotiate with the ham.",
  "I ordered Link to bring dinner. If he returns with a quest, send him back.",
  "The kingdom is peaceful. Suspicious. Prepare the royal kazoo.",
  "Duke Onkled owes me three rubies and an apology to my soup.",
  "I depart for Gamelon at dawn. First, I must determine where dawn is.",
  "The Triforce is powerful, but can it open this jar?",
  "The floors have formed a committee. I shall hear their demands after supper.",
  "If I do not return by supper, assume I found a larger supper.",
  "That silence is either Ganon or the dinner machine thinking.",
  "How can we help? Excellent. Begin by bringing snacks.",
  "I am a benevolent king. Every snack is subject to royal inspection.",
  "I shall defend the realm from evil and anyone reaching for my plate.",
  "My ship is ready for morning. I have not found the ship.",
  "A month without me? Send Link. A minute without dinner? Send everyone.",
  "The royal strategy: look concerned, then ask what is for dinner.",
  "My daughter must make my dinner. Otherwise she will die in a dungeon. I am a benevolent king.",
];
const THOUGHT_COOLDOWN_MIN = 900, THOUGHT_COOLDOWN_RANGE = 900;
const THOUGHT_CHAR_TICKS = 2, THOUGHT_HOLD_TICKS = 100;

// ─── Canvas setup ─────────────────────────────────────────────────────────────
const desktop   = document.getElementById("desktop");
const mainC     = document.getElementById("mainCanvas");
const recycleBinC = document.getElementById("recycleBinCanvas");
const foodC     = document.getElementById("foodCanvas");
const particleC = document.getElementById("particleCanvas");
const poopC     = document.getElementById("poopCanvas");
const shopC     = document.getElementById("shopCanvas");
const thoughtBubbleEl = document.getElementById("thoughtBubble");
const thoughtTextEl = document.getElementById("thoughtText");
const thoughtCursorEl = document.getElementById("thoughtCursor");
const ctx       = mainC.getContext("2d");
const rbctx     = recycleBinC.getContext("2d");
const fctx      = foodC.getContext("2d");
const pctx      = particleC.getContext("2d");
const dctx      = poopC.getContext("2d");
const shctx     = shopC.getContext("2d");

function resizeCanvases() {
  const w = desktop.clientWidth, h = desktop.clientHeight;
  [mainC, recycleBinC, foodC, particleC, poopC, shopC].forEach(c => { c.width = w; c.height = h; });
}
resizeCanvases();
window.addEventListener("resize", handleViewportChange);
document.addEventListener("fullscreenchange", handleViewportChange);

function handleViewportChange() {
  resizeCanvases();
  redrawPoopLayer();
}

const deskW = () => desktop.clientWidth;
const deskH = () => desktop.clientHeight;

// ─── Image loading ────────────────────────────────────────────────────────────
const imgCache = {};
function loadImg(src) {
  if (imgCache[src]) return imgCache[src];
  const im = new Image();
  im.src = src;
  imgCache[src] = im;
  return im;
}
const kingImg  = loadImg("./assets/sprites/king-harkinian/King-Harkinian-CD-i.png");
const fistImg  = loadImg("./assets/sprites/components/fist.png");
const spongeImg= loadImg("./assets/sprites/components/Sponge.png");
const shitImg  = loadImg("./assets/sprites/components/shit.png");
const recycleBinImg = loadImg("./assets/sprites/components/Recycle-Bin.png");

// Pre-load all food images
FOOD_IMAGES.forEach(f => loadImg(f));

// ─── Alpha map ────────────────────────────────────────────────────────────────
let kingAlphaMap = null, kingAlphaW = 0, kingAlphaH = 0;
const ALPHA_THRESHOLD = 30;
const _alphaCanvas = document.createElement("canvas");
const _alphaCTX    = _alphaCanvas.getContext("2d");

function buildAlphaMap(img) {
  _alphaCanvas.width  = img.naturalWidth  || img.width;
  _alphaCanvas.height = img.naturalHeight || img.height;
  _alphaCTX.clearRect(0, 0, _alphaCanvas.width, _alphaCanvas.height);
  _alphaCTX.drawImage(img, 0, 0);
  const data = _alphaCTX.getImageData(0, 0, _alphaCanvas.width, _alphaCanvas.height).data;
  const map  = new Uint8Array(_alphaCanvas.width * _alphaCanvas.height);
  for (let i = 0; i < map.length; i++) map[i] = data[i * 4 + 3];
  return { map, w: _alphaCanvas.width, h: _alphaCanvas.height };
}
kingImg.onload = () => {
  const r = buildAlphaMap(kingImg);
  kingAlphaMap = r.map; kingAlphaW = r.w; kingAlphaH = r.h;
};
if (kingImg.complete && kingImg.naturalWidth > 0) {
  const r = buildAlphaMap(kingImg);
  kingAlphaMap = r.map; kingAlphaW = r.w; kingAlphaH = r.h;
}

function cursorOnSprite(sx, sy, px, py, sqX, sqY, facing) {
  if (!kingAlphaMap) return true;
  const effW = Math.max(1, Math.round(BASE_W * Math.abs(sqX)));
  const effH = Math.max(1, Math.round(BASE_H * Math.abs(sqY)));
  let lx = sx - px, ly = sy - py;
  if (lx < 0 || lx >= effW || ly < 0 || ly >= effH) return false;
  if (facing === -1) lx = effW - 1 - lx;
  const srcX = Math.min(Math.floor(lx * kingAlphaW / effW), kingAlphaW - 1);
  const srcY = Math.min(Math.floor(ly * kingAlphaH / effH), kingAlphaH - 1);
  return kingAlphaMap[srcY * kingAlphaW + srcX] > ALPHA_THRESHOLD;
}

// ─── Audio ────────────────────────────────────────────────────────────────────
const audioCache = new Map();
const audioReady = new Map();
const audioObjectUrls = [];
for (const path of AUDIO_FILES) {
  const audio = new Audio();
  audio.preload = "auto";
  audioCache.set(path, audio);
  const ready = fetch(path).then(response => {
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return response.blob();
  }).then(blob => {
    const objectUrl = URL.createObjectURL(blob);
    audioObjectUrls.push(objectUrl);
    audio.src = objectUrl;
    audio.load();
  }).catch(error => {
    console.warn(`Could not preload audio "${path}":`, error);
    audio.src = path;
    audio.load();
  });
  audioReady.set(path, ready);
}

let audioPlaying = false;
let currentVoiceAudio = null;
let hitRecoveryVoiceAudio = null;

window.addEventListener("beforeunload", () => {
  for (const objectUrl of audioObjectUrls) URL.revokeObjectURL(objectUrl);
});

function resolveAudioPath(path) {
  return audioReady.has(path) ? path : AUDIO_PATH_BY_FILENAME.get(path) || path;
}

function createAudio(path, loop = false) {
  path = resolveAudioPath(path);
  let audio = audioCache.get(path);
  if (!audio) {
    audio = new Audio(path);
    audio.preload = "auto";
    audioCache.set(path, audio);
  }
  audio.pause();
  audio.currentTime = 0;
  audio.preload = "auto";
  audio.loop = loop;
  return audio;
}

function startAudio(audio, path, onError, shouldPlay = () => true) {
  path = resolveAudioPath(path);
  const start = () => {
    if (!shouldPlay()) return;
    const playing = audio.play();
    if (playing) {
      playing.catch(error => {
        console.warn(`Could not play audio "${path}":`, error);
        if (onError) onError();
      });
    }
  };
  (audioReady.get(path) || Promise.resolve()).then(start);
}

function playVoice(path) {
  if (audioPlaying || !path) return;
  audioPlaying = true;
  const a = createAudio(path);
  currentVoiceAudio = a;
  const clearCurrent = () => {
    if (currentVoiceAudio !== a) return;
    audioPlaying = false;
    currentVoiceAudio = null;
  };
  a.addEventListener("ended", clearCurrent, { once: true });
  a.addEventListener("error", clearCurrent, { once: true });
  startAudio(a, path, clearCurrent, () => currentVoiceAudio === a);
}
function stopVoice() {
  if (currentVoiceAudio) { currentVoiceAudio.pause(); currentVoiceAudio = null; }
  audioPlaying = false;
}

function stopKingVoiceForTelekinesis() {
  stopVoice();
  if (hitOahTimeout !== null) {
    clearTimeout(hitOahTimeout);
    hitOahTimeout = null;
  }
  if (hitRecoveryVoiceAudio) {
    hitRecoveryVoiceAudio.pause();
    hitRecoveryVoiceAudio.currentTime = 0;
    hitRecoveryVoiceAudio = null;
  }
}
function playSFX(path, shouldPlay = () => true) {
  if (!path) return;
  const audio = createAudio(path);
  startAudio(audio, path, undefined, shouldPlay);
  return audio;
}
function playOverlappingSFX(path) {
  if (!path) return;
  path = resolveAudioPath(path);
  (audioReady.get(path) || Promise.resolve()).then(() => {
    const source = audioCache.get(path)?.currentSrc;
    if (!source) return;
    const audio = new Audio(source);
    audio.preload = "auto";
    const cleanup = () => {
      audio.removeEventListener("ended", cleanup);
      audio.removeEventListener("error", cleanup);
      audio.removeAttribute("src");
      audio.load();
    };
    audio.addEventListener("ended", cleanup, { once: true });
    audio.addEventListener("error", cleanup, { once: true });
    const playing = audio.play();
    if (playing) {
      playing.catch(error => {
        console.warn(`Could not play audio "${path}":`, error);
        cleanup();
      });
    }
  });
}
function playSFXThen(path, cb) {
  if (!path) { setTimeout(cb, 0); return; }
  const a = createAudio(path);
  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    a.removeEventListener("ended", finish);
    a.removeEventListener("error", finish);
    cb();
  };
  a.addEventListener("ended", finish, { once: true });
  a.addEventListener("error", finish, { once: true });
  startAudio(a, path, finish);
}
function maybeSpeak() {
  if (!audioPlaying && Math.random() < VOICE_CHANCE && VOICE_LINES.length) {
    playVoice(VOICE_LINES[Math.floor(Math.random() * VOICE_LINES.length)]);
  }
}

// ─── State ────────────────────────────────────────────────────────────────────
let tick = 0;
let x = 0, y = 0, vx = SPEED, vy = SPEED;
let anim = "walk", animTimer = 120;
let squishX = 1.0, squishY = 1.0, angle = 0;
let facing = 1;
let bouncePhase = 0;
let thoughtActive = false, thoughtText = "";
let thoughtCharIndex = 0, thoughtCharTick = 0, thoughtHoldTick = 0;
let thoughtCooldown = THOUGHT_COOLDOWN_MIN
  + Math.floor(Math.random() * THOUGHT_COOLDOWN_RANGE);
let dieAlpha = 1.0;
let dying = false, dieTick = 0;
let visible = true;
let quitAfterDeath = false, deathNavigationRequested = false;
let voiceCounter = VOICE_CHECK_EVERY;

// Per-animation scratch
let creepFrozen = 0;
let glitchSX = 1, glitchSY = 1, glitchAng = 0, glitchNext = 0;
let hiccupActive = 0;

// Tickle
let tickleActive = false, tickleRecovery = false;
let tickleTick = 0, tickleRecoveryT = 0;
let lastCursorX = -9999, lastCursorY = -9999;
let cursorVxPrev = 0, cursorReversals = 0, reversalDecay = 0;
let savedAnimTickle = "walk", savedVxTickle = SPEED, savedVyTickle = SPEED;
const TICKLE_MIN_SPEED = 18, TICKLE_REV_NEEDED = 4;
const REVERSAL_WINDOW = 20, TICKLE_STOP_TICKS = 30;

// Hit mode
let hitMode = false;
let hitActive = false, hitRecovering = false;
let hitTick = 0, hitRecoverTick = 0;
let hitVx = 0, hitVy = 0, hitAngularV = 0;
let hitSoundCooldown = 0, ohSoundCooldown = 0;
let hitOahTimeout = null;
const HIT_SOUND_COOLDOWN = 14, OH_SOUND_COOLDOWN = 22;
const HIT_RECOVER_TICKS = 44;
const HIT_SWIPE_SPEED = 20;
const BORDER_SLAM_LAUNCH_MIN = 15, BORDER_SLAM_IMPACT_MIN = 12;
let hitLaunchSpeed = 0, borderSlamSoundCooldown = 0, hitFlightOahHandled = false;
let fistX = 0, fistY = 0, fistAngle = 0;
let fistPrevX = -9999, fistPrevY = -9999;
let fistCursorVx = 0, fistCursorVy = 0;
let comboScore = 0, comboLocked = null, comboVisible = false, comboAirborne = false;
let savedAnim = "walk", savedVxS = SPEED, savedVyS = SPEED;

// Fat
let fatPoints = 0, fatScale = 1.0;
let explodeArmed = false, exploding = false;
let explodeTick = 0, explodeHidden = false, explodeHideT = 0;
let explodeWalkIn = false, explodeWalkTick = 0, explodeWalkSide = 1;
let explodeRecovery = false, explodeRecoverT = 0;
const EXPLODE_HIDE_TICKS = 300;
const EXPL_SWELL_END = 36, EXPL_BOOM_TICK = 234;

// Food / eating
let foodDragging = false, foodPlaced = false, eating = false;
let foodPath = "", foodImg = null;
let foodX = 0, foodY = 0, foodAlpha = 1.0, foodScale = 1.0;
let eatPhase = "", eatTick = 0, eatFoodDevour = 0;
let eatTargetX = 0, eatTargetY = 0;
let savedVx2 = SPEED, savedVy2 = SPEED, savedAnim2 = "walk";
let foodDragX = 0, foodDragY = 0;

// Defecation
let shittingEnabled = true;
let defecating = false, defecationPending = false;
let defecationDueAt = null, defecationTick = 0;
let defSavedAnim = "walk", defSavedVx = SPEED, defSavedVy = SPEED, defSavedFacing = 1;
const DEFECATION_TICKS = 96, DEFECATION_OAH_INTERVAL = 30;
let poopStains = []; // each: {x,y,size,imgData (ImageData), remaining, totalPx}

// Sponge
let spongeMode = false;
let spongePrevX = null, spongePrevY = null;
let spongeStampTick = 0;
const SPONGE_ALPHA_STEP = 32, SPONGE_STAMP_TICKS = 6, SPONGE_ALPHA_THR = 30;

// Telekinesis
const TELEKINESIS_MAX_DISTANCE = 500, TELEKINESIS_FOLLOW = 0.42;
const TELEKINESIS_MAX_THROW_SPEED = 48, TELEKINESIS_STOPPED_MS = 35;
let telekinesisMode = false, telekinesisTarget = null;
let telekinesisPointerX = 0, telekinesisPointerY = 0;
let telekinesisSamples = [], telekinesisSavedKingMotion = null;
let kingPoopSplats = [];

// Morshu's Shop
let shopItems = [];
let shopRope = null;
let shopOiled = false, shopOilScrubTicks = 0;
let kingBurnStainCanvas = null, kingBurnStainCtx = null, kingBurnStainData = null;
let kingBloodStainCanvas = null, kingBloodStainCtx = null, kingBloodStainData = null;
let kingScarCanvas = null, kingScarCtx = null, kingScarData = null;
let shopBurning = false, shopDisintegrating = false;
let shopFireTick = 0, shopFireDuration = SHOP_FIRE_MIN_TICKS, shopFireOahCooldown = 0;
let shopDisintegrateTick = 0;
let shopFireVx = 0, shopFireVy = 0, shopBurnAudio = null;
let shopBlasts = [];
let shopRopeOahCooldown = 0;
let foodBinAngry = false, foodBinAngryTick = 0;
let foodBinAngryX = 0, foodBinAngryY = 0;
const RECYCLE_BIN_SIZE = 96;
const recycleBinPosition = () => ({
  x: Math.floor((deskW() - RECYCLE_BIN_SIZE) / 2),
  y: deskH() - 40 - RECYCLE_BIN_SIZE - 24,
});

// Particles: [x,y,vx,vy,size,r,g,b,a,age,maxAge,rot,rotV]
let foodParticles = [];
let bloodDrops = [];   // [x,y,vx,vy,size,a,rot,rotV]
let bloodSplatters = [];// [x,y,size,a,age,maxAge,seed]
const BLOOD_SPLATTER_TICKS = 600;
let ashParticles = [];
let ashPiles = [];

// ─── Init ─────────────────────────────────────────────────────────────────────
function init() {
  x = Math.random() * (deskW() - BASE_W);
  y = Math.random() * (deskH() - BASE_H);
  vx = SPEED * (Math.random() < 0.5 ? 1 : -1);
  vy = SPEED * (Math.random() < 0.5 ? 1 : -1);
  pickNewBehaviour();
  playVoice("Mah-Boi.mp3");
  requestAnimationFrame(mainLoop);
}

// ─── Behaviour ───────────────────────────────────────────────────────────────
function pickNewBehaviour() {
  const [name, dur] = BEHAVIOURS[Math.floor(Math.random() * BEHAVIOURS.length)];
  anim = name; animTimer = dur;
  angle = 0; bouncePhase = 0;
  creepFrozen = 0; glitchNext = tick;
  if (Math.random() < 0.3) vx *= -1;
  if (Math.random() < 0.3) vy *= -1;
}

function canShowThought() {
  return visible && !hitMode && !spongeMode && !dying && !shopBurning && !shopDisintegrating
    && !exploding && !foodBinAngry && !hitActive && !hitRecovering
    && !shopRope && !eating && !defecating && !tickleActive
    && !tickleRecovery && !foodDragging
    && !shopItems.some(item => item.state === "held");
}

function positionThoughtBubble() {
  const rect = thoughtBubbleEl.getBoundingClientRect();
  const imageW = Math.max(10, Math.round(BASE_W * Math.abs(squishX)));
  const imageH = Math.max(10, Math.round(BASE_H * Math.abs(squishY)));
  const imageSize = angle === 0 ? null : Math.ceil(Math.hypot(imageW, imageH));
  const kingW = imageSize ?? imageW;
  const kingH = imageSize ?? imageH;
  const kingCenterX = x + kingW / 2;
  const aboveTop = y - rect.height - 10;
  const below = aboveTop < 8;
  const maxLeft = Math.max(8, deskW() - rect.width - 8);
  const left = Math.max(8, Math.min(maxLeft, kingCenterX - rect.width / 2));
  const belowTop = Math.min(y + kingH + 10, deskH() - rect.height - 8);
  const top = Math.max(8, below ? belowTop : aboveTop);
  thoughtBubbleEl.classList.toggle("below", below);
  thoughtBubbleEl.style.left = `${left}px`;
  thoughtBubbleEl.style.top = `${top}px`;
  thoughtBubbleEl.style.setProperty(
    "--thought-arrow-x",
    `${Math.max(18, Math.min(rect.width - 18, kingCenterX - left))}px`,
  );
}

function startThought() {
  thoughtText = THOUGHTS[Math.floor(Math.random() * THOUGHTS.length)];
  thoughtCharIndex = thoughtCharTick = thoughtHoldTick = 0;
  thoughtActive = true;
  thoughtTextEl.textContent = "";
  thoughtCursorEl.style.display = "inline-block";
  thoughtBubbleEl.style.display = "block";
  thoughtBubbleEl.setAttribute("aria-hidden", "false");
  angle = 0;
  squishX = squishY = fatScale;
  positionThoughtBubble();
}

function finishThought() {
  thoughtActive = false;
  thoughtBubbleEl.style.display = "none";
  thoughtBubbleEl.setAttribute("aria-hidden", "true");
  thoughtCooldown = THOUGHT_COOLDOWN_MIN
    + Math.floor(Math.random() * THOUGHT_COOLDOWN_RANGE);
}

function tickThought() {
  if (thoughtCharIndex < thoughtText.length) {
    thoughtCharTick++;
    if (thoughtCharTick >= THOUGHT_CHAR_TICKS) {
      thoughtCharTick = 0;
      thoughtCharIndex++;
      thoughtTextEl.textContent = thoughtText.slice(0, thoughtCharIndex);
    }
  } else {
    thoughtCursorEl.style.display = "none";
    thoughtHoldTick++;
    if (thoughtHoldTick >= THOUGHT_HOLD_TICKS) {
      finishThought();
      return;
    }
  }
  positionThoughtBubble();
}

// ─── Update animation ────────────────────────────────────────────────────────
function updateAnimation() {
  const t = tick, a = anim;
  if (a === "walk") {
    squishX = 1 + 0.04 * Math.sin(t * 0.25);
    squishY = 1 - 0.04 * Math.sin(t * 0.25);
    angle = 0;
  } else if (a === "bounce") {
    const bp = (t % 30) / 30;
    if (bp < 0.5) { const p = bp * 2; squishX = 1 - 0.25 * Math.sin(p * Math.PI); squishY = 1 + 0.25 * Math.sin(p * Math.PI); }
    else          { const p = (bp - 0.5) * 2; squishX = 1 + 0.35 * Math.sin(p * Math.PI); squishY = 1 - 0.35 * Math.sin(p * Math.PI); }
    angle = 0;
  } else if (a === "spin") {
    angle = (t * 12) % 360; squishX = squishY = 1;
  } else if (a === "squish") {
    squishX = 1 + 0.4 * Math.sin(t * 0.18);
    squishY = 1 - 0.3 * Math.sin(t * 0.18);
    angle = 0;
  } else if (a === "shake") {
    squishX = squishY = 1; angle = 20 * Math.sin(t * 0.6);
  } else if (a === "zoom") {
    const sc = 1 + 0.5 * Math.sin(t * 0.12);
    squishX = squishY = sc; angle = 0;
  } else if (a === "tilt") {
    angle = 35 * Math.sin(t * 0.08); squishX = squishY = 1;
  } else if (a === "stomp") {
    const ph = (t % 10) / 10;
    const imp = Math.pow(Math.sin(ph * Math.PI), 3);
    squishX = 1 + 0.45 * imp; squishY = 1 - 0.45 * imp; angle = 0;
  } else if (a === "panic") {
    squishX = 1 + 0.06 * Math.sin(t * 0.9);
    squishY = 1 - 0.06 * Math.sin(t * 0.9);
    angle = -12 * Math.sin(t * 0.7);
  } else if (a === "nod") {
    const ph = (t % 20) / 20;
    const nd = Math.sin(ph * 2 * Math.PI);
    squishX = 1 - 0.2 * nd; squishY = 1 + 0.3 * nd; angle = 0;
  } else if (a === "moonwalk") {
    squishX = 1 + 0.03 * Math.sin(t * 0.3);
    squishY = 1 - 0.03 * Math.sin(t * 0.3);
    angle = 0;
  } else if (a === "vibrate") {
    squishX = 1 + 0.08 * Math.sin(t * 2.8);
    squishY = 1 - 0.08 * Math.sin(t * 2.8);
    angle = 8 * Math.sin(t * 3.1);
  } else if (a === "warp") {
    const wp = (t % 8) / 8;
    if (wp < 0.5) { const w = Math.sin(wp * 2 * Math.PI); squishX = 1 + 0.6 * w; squishY = 1 - 0.4 * w; }
    else          { const w = Math.sin((wp - 0.5) * 2 * Math.PI); squishX = 1 - 0.3 * w; squishY = 1 + 0.55 * w; }
    angle = 0;
  } else if (a === "chalice") {
    const ph = (t % 60) / 60;
    const loom = Math.sin(ph * 2 * Math.PI);
    const sc = 1 + 0.55 * Math.max(0, loom);
    squishX = squishY = sc; angle = 8 * Math.sin(t * 0.07);
  } else if (a === "flatline") {
    const sc = (t % 80) / 80;
    if      (sc < 0.15) { const p = sc / 0.15; squishY = 1 - 0.82 * p; squishX = 1 + 0.7 * p; }
    else if (sc < 0.85) { squishY = 0.18; squishX = 1.7; }
    else                { const p = (sc - 0.85) / 0.15; squishY = 0.18 + 0.82 * p; squishX = 1.7 - 0.7 * p; }
    angle = 0;
  } else if (a === "dizzy") {
    angle = 25 * Math.sin(t * 0.11);
    squishX = 1 + 0.15 * Math.sin(t * 0.22);
    squishY = 1 + 0.15 * Math.cos(t * 0.22);
  } else if (a === "creep") {
    squishX = squishY = 1; angle = 0;
    if (creepFrozen <= 0) creepFrozen = 50 + Math.floor(Math.random() * 40);
    creepFrozen--;
  } else if (a === "glitch") {
    if (tick >= glitchNext) {
      glitchSX = 0.4 + Math.random() * 1.4;
      glitchSY = 0.4 + Math.random() * 1.4;
      const angs = [0,0,0,15,-15,30,-30,45,90,180];
      glitchAng = angs[Math.floor(Math.random() * angs.length)];
      glitchNext = tick + 3 + Math.floor(Math.random() * 9);
    }
    squishX = glitchSX; squishY = glitchSY; angle = glitchAng;
  } else if (a === "royalwave") {
    const ph = (t % 100) / 100;
    if      (ph < 0.25) { const p = ph / 0.25; squishY = 1 + 0.55 * p; squishX = 1 - 0.2 * p; }
    else if (ph < 0.75) { const lp = (ph - 0.25) / 0.5; squishY = 1.55; squishX = 0.80; angle = 22 * Math.sin(lp * 2 * Math.PI * 2.5); }
    else                { const p = (ph - 0.75) / 0.25; squishY = 1.55 - 0.55 * p; squishX = 0.80 + 0.2 * p; angle = 22 * Math.sin(p * Math.PI) * (1 - p); }
  } else if (a === "teleport") {
    const ph = (t % 30) / 30;
    if      (ph < 0.30) { const p = ph / 0.3; squishX = 1 + 0.8 * p; squishY = Math.max(0.02, 1 - p); angle = 0; }
    else if (ph < 0.35) { squishX = squishY = 0.02; angle = 0; }
    else if (ph < 0.65) { const p = (ph - 0.35) / 0.3; const pop = Math.sin(p * Math.PI); squishX = 0.02 + 1.6 * p - 0.4 * pop; squishY = 0.02 + 1.4 * p + 0.3 * pop; angle = 15 * Math.sin(p * Math.PI * 3) * (1 - p); }
    else                { const p = (ph - 0.65) / 0.35; squishX = 1.2 - 0.2 * p; squishY = 1.3 - 0.3 * p; angle = 0; }
  } else if (a === "stretch") {
    const ph = (t % 80) / 80;
    if      (ph < 0.20) { const p = ph / 0.2; squishY = 1 + 1.6 * p; squishX = 1 - 0.55 * p; angle = 0; }
    else if (ph < 0.65) { const lp = (ph - 0.2) / 0.45; squishY = 2.6; squishX = 0.45; angle = 12 * Math.sin(lp * Math.PI * 5); }
    else                { const p = (ph - 0.65) / 0.35; const b = Math.exp(-p * 6) * Math.cos(p * Math.PI * 4); squishY = 1 + 0.4 * b; squishX = 1 - 0.15 * b; angle = 8 * b; }
  } else if (a === "helicopter") {
    angle = (t * 15) % 360;
    squishX = 1 + 0.08 * Math.sin(t * 0.4);
    squishY = 1 - 0.08 * Math.sin(t * 0.4);
  } else if (a === "hiccup") {
    angle = 3 * Math.sin(t * 0.08); squishX = squishY = 1;
    if (t % 22 === 0 && Math.random() < 0.7) hiccupActive += 1;
    if (hiccupActive > 0) {
      const jt = hiccupActive;
      hiccupActive = Math.max(0, hiccupActive - 1);
      squishY = 1 + 0.55 * Math.exp(-jt * 0.4);
      squishX = 1 - 0.30 * Math.exp(-jt * 0.4);
      angle   = 12 * Math.sin(jt * 1.8) * Math.exp(-jt * 0.3);
    }
  } else if (a === "microwave") {
    angle = (t * 2.5) % 360;
    const pulse = 1 + 0.2 * Math.sin(t * 0.22);
    squishX = squishY = pulse;
  } else if (a === "buffering") {
    const phase = t % 30;
    if (phase < 21) {
      angle = (Math.floor(t / 4) % 4) * 90;
      squishX = 0.92; squishY = 1.08;
    } else if (phase < 24) {
      angle = 0; squishX = 1.5; squishY = 0.35;
    } else {
      const p = (phase - 24) / 6;
      angle = 45 * (1 - p);
      squishX = 1.5 - 0.5 * p;
      squishY = 0.35 + 0.65 * p;
    }
  } else if (a === "royal-tantrum") {
    const phase = t % 36;
    if (phase < 12) {
      const p = phase / 12;
      squishX = 1 - 0.25 * p; squishY = 1 + 0.45 * p;
      angle = 20 * Math.sin(t * 1.2);
    } else if (phase < 18) {
      const pulse = Math.sin((phase - 12) / 6 * Math.PI);
      squishX = 1 + 0.65 * pulse; squishY = 1 - 0.55 * pulse;
      angle = 40 * Math.sin(phase);
    } else if (phase < 26) {
      squishX = 1 + 0.2 * Math.sin(t * 2.4);
      squishY = 1 - 0.18 * Math.sin(t * 2.4);
      angle = 28 * Math.sin(t * 2.1);
    } else {
      const p = (phase - 26) / 10;
      squishX = 1 + 0.25 * (1 - p);
      squishY = 1 - 0.25 * (1 - p);
      angle = 8 * Math.sin(t * 0.8) * (1 - p);
    }
  } else if (a === "rewind") {
    const phase = Math.floor(t / 5) % 2;
    const wobble = Math.sin(t * 0.9);
    facing = (vx >= 0 ? 1 : -1) * (phase === 0 ? -1 : 1);
    squishX = 1 + 0.16 * wobble;
    squishY = 1 - 0.12 * wobble;
    angle = (phase === 0 ? -1 : 1) * (10 + 8 * Math.abs(wobble));
  }
}

// ─── Move ─────────────────────────────────────────────────────────────────────
function move() {
  const a = anim;
  if      (a === "spin")       { x += vx * 0.3; y += vy * 0.3; }
  else if (a === "shake")      { x += 6 * Math.sin(tick * 0.8); }
  else if (a === "stomp")      { x += vx * 0.1; y += vy * 0.1; }
  else if (a === "panic")      { x += vx * 2.2; y += vy * 2.2 + 4 * Math.sin(tick * 0.5); }
  else if (a === "tilt")       { x += vx * 0.4; y += vy * 0.4; }
  else if (a === "vibrate")    { x += vx * 0.15 + 3 * Math.sin(tick * 3.3); y += vy * 0.15 + 3 * Math.cos(tick * 2.9); }
  else if (a === "moonwalk")   { x -= vx; y += vy * 0.3; }
  else if (a === "warp")       { x += vx * 0.5; y += vy * 0.5; }
  else if (a === "chalice")    { x += vx * 0.2; y += vy * 0.2; }
  else if (a === "flatline")   { const cy = (tick % 80) / 80; if (cy >= 0.15 && cy < 0.85) { x += vx * 0.8; y += vy * 0.3; } }
  else if (a === "dizzy")      { x += vx * 0.35; y += vy * 0.35; }
  else if (a === "creep")      { if (creepFrozen <= 0) { x += (Math.random() < 0.5 ? -1 : 1) * (40 + Math.random() * 80); y += (Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 60); } }
  else if (a === "glitch")     { if (tick >= glitchNext - 1) { x += (Math.random() < 0.5 ? -1 : 1) * Math.random() * 30; y += (Math.random() < 0.5 ? -1 : 1) * Math.random() * 20; } }
  else if (a === "royalwave")  { x += vx * 0.25; y += vy * 0.25; }
  else if (a === "teleport")   { const ph = (tick % 30) / 30; if (ph >= 0.3 && ph < 0.35) { x = Math.random() * Math.max(0, deskW() - BASE_W); y = Math.random() * Math.max(0, deskH() - BASE_H); } }
  else if (a === "stretch")    { x += vx * 0.15; y += vy * 0.15; }
  else if (a === "helicopter") { x += vx * 1.6; y += vy * 0.4; }
  else if (a === "hiccup")     { x += vx * 0.3 + (hiccupActive > 0 ? 3 * (Math.random() < 0.5 ? -1 : 1) : 0); y += vy * 0.3 - (hiccupActive > 0 ? 8 : 0); }
  else if (a === "microwave")  { x += vx * 0.18; y += vy * 0.18; }
  else if (a === "buffering")  { if (tick % 30 === 21 || tick % 30 === 22) { x += vx * 4; y += vy * 2; } }
  else if (a === "royal-tantrum") {
    const phase = tick % 36;
    if (phase < 12) { x += vx * 0.1; y += vy * 0.1; }
    else if (phase < 18) { x += vx * 3; y += vy * 2; }
    else if (phase < 26) { x -= vx * 1.6; y -= vy * 1.1; }
  }
  else if (a === "rewind")  { x += tick % 24 < 12 ? -vx * 1.2 : vx * 2; y += vy * 0.25; }
  else                         { x += vx; y += vy; }

  if (!["shake","vibrate","stomp","moonwalk","flatline","creep","glitch","helicopter","microwave","teleport","rewind"].includes(a) && vx !== 0)
    facing = vx > 0 ? 1 : -1;

  const effW = BASE_W * Math.abs(squishX);
  const effH = BASE_H * Math.abs(squishY);
  if (x < 0)              { x = 0;             vx =  Math.abs(vx); }
  if (x + effW > deskW()) { x = deskW() - effW; vx = -Math.abs(vx); }
  if (y < 0)              { y = 0;             vy =  Math.abs(vy); }
  if (y + effH > deskH()) { y = deskH() - effH; vy = -Math.abs(vy); }
}

// ─── Draw King ────────────────────────────────────────────────────────────────
function applyTelekinesisGlow(context) {
  const pulse = 0.5 + 0.5 * Math.sin(tick * 0.2);
  context.shadowColor = `rgba(176, 79, 255, ${0.62 + pulse * 0.3})`;
  context.shadowBlur = 9 + pulse * 10;
  context.shadowOffsetX = 0;
  context.shadowOffsetY = 0;
}

function drawKing() {
  if (!visible) return;
  const imgW = Math.max(10, Math.round(BASE_W  * Math.abs(squishX)));
  const imgH = Math.max(10, Math.round(BASE_H * Math.abs(squishY)));

  let canvasW, canvasH, offsetX, offsetY;
  if (angle !== 0) {
    const diag = Math.ceil(Math.hypot(imgW, imgH));
    canvasW = canvasH = diag;
    offsetX = (diag - imgW) / 2;
    offsetY = (diag - imgH) / 2;
  } else {
    canvasW = imgW; canvasH = imgH; offsetX = offsetY = 0;
  }

  ctx.clearRect(0, 0, mainC.width, mainC.height);
  ctx.save();
  ctx.globalAlpha = dieAlpha;
  const ropePivot = shopRope !== null;
  ctx.translate(
    x + (ropePivot ? 0 : offsetX) + imgW / 2,
    y + (ropePivot ? imgH * SHOP_HEAD_PIVOT : offsetY + imgH / 2)
  );
  if (angle !== 0) ctx.rotate(angle * Math.PI / 180);
  if (facing === -1) ctx.scale(-1, 1);
  const imageTop = ropePivot ? -imgH * SHOP_HEAD_PIVOT : -imgH / 2;
  const telekineticKingHeld = telekinesisTarget?.type === "king";
  if (telekineticKingHeld) applyTelekinesisGlow(ctx);
  ctx.drawImage(kingImg, -imgW / 2, imageTop, imgW, imgH);
  if (telekineticKingHeld) {
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
  }
  ctx.save();
  ctx.translate(-imgW / 2, imageTop);
  drawShopKingOverlays(imgW, imgH);
  ctx.restore();
  ctx.restore();
  ctx.globalAlpha = 1;
}

function drawShopKingOverlays(imgW, imgH) {
  if (shopOiled) {
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    const alpha = 0.42 * Math.max(0, 1 - shopOilScrubTicks / SHOP_OIL_SCRUB_TICKS);
    ctx.fillStyle = `rgba(117,94,10,${alpha})`;
    for (const [rx, ry, rw, rh] of [
      [0.42, 0.31, 0.20, 0.11], [0.58, 0.47, 0.23, 0.12],
      [0.49, 0.65, 0.25, 0.10], [0.31, 0.55, 0.12, 0.09],
      [0.68, 0.69, 0.12, 0.08],
    ]) {
      ctx.beginPath();
      ctx.ellipse(imgW * rx, imgH * ry, imgW * rw, imgH * rh, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  if (kingBurnStainCanvas) ctx.drawImage(kingBurnStainCanvas, 0, 0, imgW, imgH);
  if (kingBloodStainCanvas) ctx.drawImage(kingBloodStainCanvas, 0, 0, imgW, imgH);
  if (kingScarCanvas) ctx.drawImage(kingScarCanvas, 0, 0, imgW, imgH);
  drawKingPoopSplats(imgW, imgH);
  drawShopBurnMarks(imgW, imgH);

  if (shopBurning) {
    const positions = [[0.08,0.30],[0.12,0.62],[0.90,0.28],[0.87,0.67],
      [0.27,0.91],[0.62,0.90],[0.47,0.16],[0.70,0.49]];
    positions.forEach(([xr, yr], index) => {
      const fx = imgW * xr, fy = imgH * yr;
      const flicker = 0.8 + 0.2 * Math.sin(tick * 0.8 + index);
      const height = imgH * (0.09 + 0.07 * flicker);
      const halfWidth = imgW * 0.035;
      ctx.fillStyle = "rgba(255,56,3,.92)";
      ctx.beginPath();
      ctx.moveTo(fx - halfWidth, fy);
      ctx.bezierCurveTo(fx - halfWidth * 1.5, fy - height * 0.45,
        fx + halfWidth * 0.9, fy - height * 0.62, fx + halfWidth * 0.35, fy - height);
      ctx.bezierCurveTo(fx + halfWidth * 1.7, fy - height * 0.56,
        fx + halfWidth * 1.4, fy - height * 0.2, fx + halfWidth, fy);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(255,199,20,.9)";
      ctx.beginPath();
      ctx.moveTo(fx - halfWidth * 0.42, fy);
      ctx.lineTo(fx + halfWidth * 0.18, fy - height * 0.58);
      ctx.lineTo(fx + halfWidth * 0.58, fy);
      ctx.closePath();
      ctx.fill();
    });
  }

  if (foodBinAngry) {
    const ax = imgW * 0.72 + 4 * Math.sin(foodBinAngryTick * 0.8);
    const ay = imgH * 0.16;
    ctx.fillStyle = "rgba(242,8,5,.95)";
    ctx.beginPath();
    ctx.moveTo(ax, ay + 9);
    ctx.lineTo(ax - 9, ay + 4);
    ctx.lineTo(ax - 2, ay + 2);
    ctx.lineTo(ax - 8, ay - 8);
    ctx.lineTo(ax + 1, ay - 4);
    ctx.lineTo(ax + 7, ay - 14);
    ctx.lineTo(ax + 8, ay - 2);
    ctx.lineTo(ax + 17, ay - 6);
    ctx.lineTo(ax + 11, ay + 4);
    ctx.lineTo(ax + 17, ay + 10);
    ctx.lineTo(ax + 5, ay + 9);
    ctx.closePath();
    ctx.fill();
  }
}

function drawShopBurnMarks(imgW, imgH) {
  if (!shopBurning && !shopDisintegrating) return;

  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  if (shopDisintegrating) {
    const blacken = Math.min(1, (shopDisintegrateTick + 1) / 10);
    ctx.fillStyle = `rgba(0,0,0,${blacken})`;
    ctx.fillRect(0, 0, imgW, imgH);
  } else {
    const progress = shopFireTick / shopFireDuration;
    const marks = [
      [0.46,0.12,0.085,0.045,-0.1,0.03],
      [0.34,0.31,0.070,0.055,-0.3,0.12],
      [0.64,0.34,0.090,0.060,0.2,0.23],
      [0.13,0.53,0.095,0.060,-0.2,0.34],
      [0.86,0.54,0.095,0.060,0.2,0.45],
      [0.50,0.58,0.115,0.070,0.1,0.56],
      [0.33,0.82,0.095,0.065,-0.3,0.68],
      [0.69,0.85,0.110,0.065,0.3,0.79],
    ];
    for (const [rx, ry, rw, rh, rotation, revealAt] of marks) {
      const reveal = Math.max(0, Math.min(1, (progress - revealAt) / 0.08));
      if (reveal === 0) continue;
      ctx.fillStyle = `rgba(18,14,12,${0.88 * reveal})`;
      ctx.beginPath();
      ctx.ellipse(imgW * rx, imgH * ry, imgW * rw, imgH * rh, rotation, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = `rgba(0,0,0,${0.42 * reveal})`;
      ctx.beginPath();
      ctx.ellipse(imgW * rx, imgH * ry, imgW * rw * 0.48, imgH * rh * 0.55,
        rotation, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function addBombBurnStains() {
  if (!kingAlphaMap || !kingAlphaW || !kingAlphaH) return;
  if (!kingBurnStainCanvas) {
    kingBurnStainCanvas = document.createElement("canvas");
    kingBurnStainCanvas.width = kingAlphaW;
    kingBurnStainCanvas.height = kingAlphaH;
    kingBurnStainCtx = kingBurnStainCanvas.getContext("2d");
    kingBurnStainData = kingBurnStainCtx.createImageData(kingAlphaW, kingAlphaH);
  }

  const markCanvas = document.createElement("canvas");
  markCanvas.width = kingAlphaW;
  markCanvas.height = kingAlphaH;
  const markCtx = markCanvas.getContext("2d");
  const markCount = 5 + Math.floor(Math.random() * 3);
  for (let i = 0; i < markCount; i++) {
    let pixelIndex = -1;
    for (let attempt = 0; attempt < 100; attempt++) {
      const candidate = Math.floor(Math.random() * kingAlphaMap.length);
      if (kingAlphaMap[candidate] > ALPHA_THRESHOLD) {
        pixelIndex = candidate;
        break;
      }
    }
    if (pixelIndex < 0) continue;

    const centerX = pixelIndex % kingAlphaW;
    const centerY = Math.floor(pixelIndex / kingAlphaW);
    const radiusX = 5 + Math.random() * 10;
    const radiusY = 4 + Math.random() * 8;
    markCtx.save();
    markCtx.translate(centerX, centerY);
    markCtx.rotate((Math.random() - 0.5) * 1.2);
    markCtx.fillStyle = `rgba(0,0,0,${0.78 + Math.random() * 0.2})`;
    markCtx.beginPath();
    markCtx.ellipse(0, 0, radiusX, radiusY, 0, 0, Math.PI * 2);
    markCtx.ellipse(radiusX * 0.55, -radiusY * 0.35, radiusX * 0.55, radiusY * 0.65,
      0, 0, Math.PI * 2);
    markCtx.ellipse(-radiusX * 0.5, radiusY * 0.3, radiusX * 0.45, radiusY * 0.55,
      0, 0, Math.PI * 2);
    markCtx.fill();
    markCtx.restore();
  }

  const markPixels = markCtx.getImageData(0, 0, kingAlphaW, kingAlphaH).data;
  const stainPixels = kingBurnStainData.data;
  for (let i = 0; i < kingAlphaMap.length; i++) {
    const markAlpha = markPixels[i * 4 + 3];
    if (markAlpha === 0 || kingAlphaMap[i] <= ALPHA_THRESHOLD) continue;
    const alpha = Math.round(markAlpha * kingAlphaMap[i] / 255);
    const oldAlpha = stainPixels[i * 4 + 3];
    stainPixels[i * 4 + 3] = Math.round(oldAlpha + alpha * (255 - oldAlpha) / 255);
  }
  kingBurnStainCtx.putImageData(kingBurnStainData, 0, 0);
}

function ensureKingImpactStainLayers() {
  if (!kingAlphaMap || !kingAlphaW || !kingAlphaH) return false;
  if (!kingBloodStainCanvas) {
    kingBloodStainCanvas = document.createElement("canvas");
    kingBloodStainCanvas.width = kingAlphaW;
    kingBloodStainCanvas.height = kingAlphaH;
    kingBloodStainCtx = kingBloodStainCanvas.getContext("2d");
    kingBloodStainData = kingBloodStainCtx.createImageData(kingAlphaW, kingAlphaH);
  }
  if (!kingScarCanvas) {
    kingScarCanvas = document.createElement("canvas");
    kingScarCanvas.width = kingAlphaW;
    kingScarCanvas.height = kingAlphaH;
    kingScarCtx = kingScarCanvas.getContext("2d");
    kingScarData = kingScarCtx.createImageData(kingAlphaW, kingAlphaH);
  }
  return true;
}

function findKingOpaquePixelNearBorder(side) {
  const verticalBorder = side === "left" || side === "right";
  const extent = verticalBorder ? kingAlphaW : kingAlphaH;
  const stripSize = Math.max(1, Math.floor(extent * 0.3));
  const sourceLeft = side === "left" ? facing === 1 : side === "right" && facing === -1;
  for (let attempt = 0; attempt < 400; attempt++) {
    const sx = verticalBorder
      ? (sourceLeft ? Math.floor(Math.random() * stripSize) : kingAlphaW - 1 - Math.floor(Math.random() * stripSize))
      : Math.floor(Math.random() * kingAlphaW);
    const sy = verticalBorder
      ? Math.floor(Math.random() * kingAlphaH)
      : (side === "top" ? Math.floor(Math.random() * stripSize)
        : kingAlphaH - 1 - Math.floor(Math.random() * stripSize));
    if (kingAlphaMap[sy * kingAlphaW + sx] > ALPHA_THRESHOLD) return [sx, sy];
  }
  for (let attempt = 0; attempt < 400; attempt++) {
    const sx = Math.floor(Math.random() * kingAlphaW);
    const sy = Math.floor(Math.random() * kingAlphaH);
    if (kingAlphaMap[sy * kingAlphaW + sx] > ALPHA_THRESHOLD) return [sx, sy];
  }
  return null;
}

function blendImpactMarks(markContext, stainData) {
  const markPixels = markContext.getImageData(0, 0, kingAlphaW, kingAlphaH).data;
  const stainPixels = stainData.data;
  for (let i = 0; i < kingAlphaMap.length; i++) {
    const markAlpha = markPixels[i * 4 + 3];
    if (!markAlpha || kingAlphaMap[i] <= ALPHA_THRESHOLD) continue;
    const sourceAlpha = markAlpha * kingAlphaMap[i] / (255 * 255);
    const targetAlpha = stainPixels[i * 4 + 3] / 255;
    const outputAlpha = sourceAlpha + targetAlpha * (1 - sourceAlpha);
    const targetContribution = targetAlpha * (1 - sourceAlpha);
    for (let channel = 0; channel < 3; channel++) {
      const source = markPixels[i * 4 + channel];
      const target = stainPixels[i * 4 + channel];
      stainPixels[i * 4 + channel] = Math.round(
        (source * sourceAlpha + target * targetContribution) / outputAlpha,
      );
    }
    stainPixels[i * 4 + 3] = Math.round(outputAlpha * 255);
  }
}

function addKingBorderImpactStains(side, impactSpeed) {
  if (!ensureKingImpactStainLayers()) return;
  const center = findKingOpaquePixelNearBorder(side);
  if (!center) return;
  const [centerX, centerY] = center;
  const intensity = Math.min(1, Math.max(0.35, (impactSpeed - BORDER_SLAM_IMPACT_MIN) / 24));
  const radius = 5 + intensity * 7;

  const bloodMarks = document.createElement("canvas");
  bloodMarks.width = kingAlphaW;
  bloodMarks.height = kingAlphaH;
  const bloodContext = bloodMarks.getContext("2d");
  bloodContext.save();
  bloodContext.translate(centerX, centerY);
  bloodContext.rotate((Math.random() - 0.5) * 1.2);
  bloodContext.fillStyle = "rgba(76,0,5,.9)";
  bloodContext.beginPath();
  bloodContext.ellipse(0, 0, radius, radius * 0.62, 0, 0, Math.PI * 2);
  bloodContext.fill();
  bloodContext.fillStyle = "rgba(170,8,18,.92)";
  bloodContext.beginPath();
  bloodContext.ellipse(-radius * 0.12, -radius * 0.08, radius * 0.67,
    radius * 0.34, -0.15, 0, Math.PI * 2);
  bloodContext.fill();
  for (let i = 0; i < 5; i++) {
    const angle = Math.random() * Math.PI * 2;
    const distance = radius * (0.55 + Math.random() * 0.9);
    const dropSize = 1 + Math.random() * (1 + intensity * 2);
    bloodContext.fillStyle = i % 2 ? "rgba(92,0,7,.92)" : "rgba(194,18,27,.9)";
    bloodContext.beginPath();
    bloodContext.ellipse(Math.cos(angle) * distance, Math.sin(angle) * distance * 0.7,
      dropSize, dropSize * 1.4, angle, 0, Math.PI * 2);
    bloodContext.fill();
  }
  bloodContext.restore();

  const scarMarks = document.createElement("canvas");
  scarMarks.width = kingAlphaW;
  scarMarks.height = kingAlphaH;
  const scarContext = scarMarks.getContext("2d");
  scarContext.save();
  scarContext.translate(centerX, centerY);
  scarContext.rotate((Math.random() - 0.5) * 1.4);
  scarContext.lineCap = "round";
  scarContext.lineJoin = "round";
  for (let i = 0; i < 2; i++) {
    const scarLength = radius * (1.5 + Math.random());
    const startY = (i - 0.5) * radius * 0.4;
    scarContext.beginPath();
    scarContext.moveTo(-scarLength / 2, startY);
    scarContext.lineTo(-scarLength * 0.16, startY + (Math.random() - 0.5) * radius * 0.35);
    scarContext.lineTo(scarLength * 0.12, startY + (Math.random() - 0.5) * radius * 0.35);
    scarContext.lineTo(scarLength / 2, startY + (Math.random() - 0.5) * radius * 0.35);
    scarContext.strokeStyle = "rgba(98,20,24,.95)";
    scarContext.lineWidth = 1.5 + intensity * 1.5;
    scarContext.stroke();
    scarContext.beginPath();
    scarContext.moveTo(-scarLength * 0.32, startY);
    scarContext.lineTo(0, startY + (Math.random() - 0.5) * radius * 0.2);
    scarContext.lineTo(scarLength * 0.32, startY);
    scarContext.strokeStyle = "rgba(34,9,12,.95)";
    scarContext.lineWidth = 0.9 + intensity;
    scarContext.stroke();
  }
  scarContext.restore();

  blendImpactMarks(bloodContext, kingBloodStainData);
  blendImpactMarks(scarContext, kingScarData);
  kingBloodStainCtx.putImageData(kingBloodStainData, 0, 0);
  kingScarCtx.putImageData(kingScarData, 0, 0);
}

function clearKingImpactStains() {
  kingPoopSplats = [];
  bloodDrops = [];
  bloodSplatters = [];
  for (const [canvas, context, imageData] of [
    [kingBurnStainCanvas, kingBurnStainCtx, kingBurnStainData],
    [kingBloodStainCanvas, kingBloodStainCtx, kingBloodStainData],
    [kingScarCanvas, kingScarCtx, kingScarData],
  ]) {
    if (!canvas || !context || !imageData) continue;
    imageData.data.fill(0);
    context.clearRect(0, 0, canvas.width, canvas.height);
  }
}

function drawKingPoopSplats(imgW, imgH) {
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  for (const splat of kingPoopSplats) {
    const width = imgW * splat.widthRatio;
    const height = imgH * splat.heightRatio;
    ctx.save();
    ctx.globalAlpha = splat.opacity;
    ctx.translate(imgW * splat.x, imgH * splat.y);
    ctx.rotate(splat.rotation);
    ctx.scale(width, height);

    const random = offset => {
      const value = Math.sin(splat.seed + offset) * 10000;
      return value - Math.floor(value);
    };
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * Math.PI * 2 + random(i + 1) * 0.55;
      const radius = 0.38 + random(i + 10) * 0.15;
      const dropSize = 0.025 + random(i + 20) * 0.025;
      ctx.beginPath();
      ctx.ellipse(
        Math.cos(angle) * radius,
        Math.sin(angle) * radius * 0.78,
        dropSize,
        dropSize * (0.7 + random(i + 30) * 0.55),
        angle,
        0,
        Math.PI * 2,
      );
      ctx.fillStyle = i % 2 ? "#57300f" : "#704018";
      ctx.fill();
    }

    ctx.beginPath();
    ctx.moveTo(-0.46, -0.08);
    ctx.bezierCurveTo(-0.56, -0.24, -0.40, -0.43, -0.22, -0.37);
    ctx.bezierCurveTo(-0.15, -0.55, 0.04, -0.48, 0.10, -0.35);
    ctx.bezierCurveTo(0.27, -0.45, 0.45, -0.30, 0.38, -0.15);
    ctx.bezierCurveTo(0.57, -0.06, 0.50, 0.13, 0.34, 0.16);
    ctx.bezierCurveTo(0.43, 0.34, 0.20, 0.43, 0.06, 0.30);
    ctx.bezierCurveTo(-0.05, 0.49, -0.27, 0.39, -0.31, 0.23);
    ctx.bezierCurveTo(-0.52, 0.29, -0.58, 0.07, -0.46, -0.08);
    ctx.closePath();
    const gradient = ctx.createRadialGradient(-0.16, -0.20, 0.03, 0.02, 0.04, 0.62);
    gradient.addColorStop(0, "#a86728");
    gradient.addColorStop(0.5, "#704016");
    gradient.addColorStop(1, "#3b1c08");
    ctx.fillStyle = gradient;
    ctx.fill();
    ctx.strokeStyle = "rgba(43,20,7,.78)";
    ctx.lineWidth = 0.035;
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(-0.16, -0.17, 0.17, 0.065, -0.45, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(255,207,130,.48)";
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-0.25, 0.08);
    ctx.bezierCurveTo(-0.10, -0.01, 0.09, 0.02, 0.22, -0.07);
    ctx.strokeStyle = "rgba(48,21,6,.62)";
    ctx.lineWidth = 0.025;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0.18, 0.16, 0.025, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(190,119,48,.82)";
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

// ─── Particles ────────────────────────────────────────────────────────────────
function spawnFoodParticles(count) {
  if (!foodImg || !foodImg.complete || !foodImg.naturalWidth) return;
  const off = document.createElement("canvas");
  off.width = off.height = FOOD_DISPLAY_SIZE;
  const oc = off.getContext("2d");
  oc.drawImage(foodImg, 0, 0, FOOD_DISPLAY_SIZE, FOOD_DISPLAY_SIZE);
  let data;
  try { data = oc.getImageData(0, 0, FOOD_DISPLAY_SIZE, FOOD_DISPLAY_SIZE).data; } catch(e) { return; }

  const opaque = [];
  const step = Math.max(1, Math.floor((FOOD_DISPLAY_SIZE * FOOD_DISPLAY_SIZE) / 800));
  for (let i = 0; i < FOOD_DISPLAY_SIZE * FOOD_DISPLAY_SIZE; i += step) {
    const px = i % FOOD_DISPLAY_SIZE, py = Math.floor(i / FOOD_DISPLAY_SIZE);
    const a4 = data[(py * FOOD_DISPLAY_SIZE + px) * 4 + 3];
    if (a4 < 30) continue;
    opaque.push([px, py, data[(py * FOOD_DISPLAY_SIZE + px) * 4] / 255,
                        data[(py * FOOD_DISPLAY_SIZE + px) * 4 + 1] / 255,
                        data[(py * FOOD_DISPLAY_SIZE + px) * 4 + 2] / 255]);
  }
  if (!opaque.length) return;

  for (let i = 0; i < count; i++) {
    const [sx, sy, r, g, b] = opaque[Math.floor(Math.random() * opaque.length)];
    const wx = foodX + sx, wy = foodY + sy;
    const ang = Math.random() * Math.PI * 2;
    const spd = 3 + Math.random() * 11;
    foodParticles.push([wx, wy, Math.cos(ang) * spd, Math.sin(ang) * spd - 2 - Math.random() * 6,
      5 + Math.random() * 11, r, g, b, 1.0, 0, 35 + Math.floor(Math.random() * 40),
      Math.random() * 360, (Math.random() - 0.5) * 24]);
  }
}

function spawnKingExplosionParticles() {
  // Chunky coloured blocks in king colours
  const colours = [[0.85,0.75,0.4],[0.7,0.2,0.1],[0.9,0.85,0.6],[0.3,0.5,0.2]];
  const cx = x + BASE_W / 2, cy = y + BASE_H / 2;
  for (let i = 0; i < 80; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 4 + Math.random() * 18;
    const [r,g,b] = colours[Math.floor(Math.random() * colours.length)];
    foodParticles.push([cx, cy, Math.cos(ang) * spd, Math.sin(ang) * spd - Math.random() * 12,
      8 + Math.random() * 18, r, g, b, 1.0, 0, 60 + Math.floor(Math.random() * 60),
      Math.random() * 360, (Math.random() - 0.5) * 18]);
  }
}

function spawnBloodExplosion() {
  const cx = x + BASE_W / 2, cy = y + BASE_H / 2;
  for (let i = 0; i < 40; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 5 + Math.random() * 20;
    bloodDrops.push([cx, cy, Math.cos(ang) * spd, Math.sin(ang) * spd - Math.random() * 15,
      6 + Math.random() * 12, 1.0, Math.random() * 360, (Math.random() - 0.5) * 20]);
  }
}

function tickParticles() {
  const GRAVITY = 0.55;
  foodParticles = foodParticles.filter(p => {
    p[3] += GRAVITY; p[0] += p[2]; p[1] += p[3]; p[2] *= 0.96; p[9]++;
    p[11] += p[12];
    const fs = p[10] * 0.6;
    if (p[9] > fs) p[8] = Math.max(0, 1 - (p[9] - fs) / (p[10] - fs));
    return p[9] < p[10] && p[1] < deskH() + 50;
  });

  bloodDrops = bloodDrops.filter(d => {
    d[3] += 0.7; d[0] += d[2]; d[1] += d[3]; d[2] *= 0.97; d[6] += d[7];
    if (d[1] >= deskH() - d[4] * 0.5) {
      const seed = Math.floor(Math.random() * 65536);
      bloodSplatters.push([d[0], deskH() - 2, d[4] * (2.8 + Math.random() * 1.7), 1.0, 0, BLOOD_SPLATTER_TICKS, seed]);
      return false;
    }
    return d[0] > -60 && d[0] < deskW() + 60;
  });

  bloodSplatters = bloodSplatters.filter(s => {
    s[4]++;
    const fs = s[5] * 0.75;
    if (s[4] > fs) s[3] = Math.max(0, 1 - (s[4] - fs) / (s[5] - fs));
    return s[4] < s[5];
  });

  tickAshEffects();
}

function tickAshEffects() {
  const floorY = deskH() - 1;
  ashParticles = ashParticles.filter(p => {
    p.vy += 0.28;
    p.x += p.vx; p.y += p.vy;
    p.vx *= 0.99; p.rotation += p.spin;
    if (p.y + p.size / 2 >= floorY) {
      ashPiles.push([
        Math.max(0, Math.min(deskW(), p.x)), floorY,
        p.size * (1.8 + Math.random() * 1.2), 1, 0, ASH_PILE_TICKS,
        Math.floor(Math.random() * 65536),
      ]);
      return false;
    }
    return p.x > -30 && p.x < deskW() + 30;
  });

  ashPiles = ashPiles.filter(pile => {
    pile[4]++;
    const fadeStart = pile[5] * 0.75;
    if (pile[4] > fadeStart) {
      pile[3] = Math.max(0, 1 - (pile[4] - fadeStart) / (pile[5] - fadeStart));
    }
    return pile[4] < pile[5];
  });
}

function drawParticles() {
  pctx.clearRect(0, 0, particleC.width, particleC.height);

  for (const p of foodParticles) {
    if (p[8] <= 0) continue;
    pctx.save();
    pctx.translate(p[0], p[1]);
    pctx.rotate(p[11] * Math.PI / 180);
    const half = p[4] / 2;
    pctx.globalAlpha = p[8];
    pctx.fillStyle = `rgb(${Math.round(p[5]*255)},${Math.round(p[6]*255)},${Math.round(p[7]*255)})`;
    pctx.fillRect(-half, -half, p[4], p[4]);
    pctx.strokeStyle = `rgba(${Math.round(p[5]*128)},${Math.round(p[6]*128)},${Math.round(p[7]*128)},0.6)`;
    pctx.lineWidth = 1;
    pctx.strokeRect(-half, -half, p[4], p[4]);
    pctx.restore();
  }
  pctx.globalAlpha = 1;

  // Blood drops
  for (const d of bloodDrops) {
    if (d[5] <= 0) continue;
    pctx.save();
    pctx.globalAlpha = d[5];
    pctx.fillStyle = "rgb(184,10,10)";
    pctx.beginPath();
    pctx.ellipse(d[0], d[1], d[4] * 0.45, d[4] * 0.45, 0, 0, Math.PI * 2);
    pctx.fill();
    pctx.restore();
  }

  // Blood splatters
  const rng = (seed, n) => { let x = Math.sin(seed + n) * 10000; return x - Math.floor(x); };
  for (const s of bloodSplatters) {
    if (s[3] <= 0) continue;
    pctx.save();
    pctx.globalAlpha = s[3];
    pctx.save();
    pctx.translate(s[0], s[1]);
    pctx.scale(1, 0.38);
    pctx.fillStyle = "rgba(140,5,5,1)";
    pctx.beginPath(); pctx.arc(0, 0, s[2] * 0.5, 0, Math.PI * 2); pctx.fill();
    pctx.fillStyle = "rgba(77,0,0,1)";
    pctx.beginPath(); pctx.arc(0, 0, s[2] * 0.28, 0, Math.PI * 2); pctx.fill();
    pctx.restore();
    const nArms = 5 + Math.floor(rng(s[6], 1) * 4);
    for (let i = 0; i < nArms; i++) {
      const ang = rng(s[6], i + 2) * Math.PI * 2;
      const dist = s[2] * (0.45 + rng(s[6], i + 10) * 0.6);
      const br = s[2] * (0.07 + rng(s[6], i + 20) * 0.15);
      const bx = s[0] + Math.cos(ang) * dist, by = s[1] + Math.sin(ang) * dist * 0.38;
      pctx.save();
      pctx.translate(bx, by);
      pctx.scale(1, 0.38);
      pctx.fillStyle = `rgba(153,8,8,${0.7 + rng(s[6], i + 30) * 0.3})`;
      pctx.beginPath(); pctx.arc(0, 0, br, 0, Math.PI * 2); pctx.fill();
      pctx.restore();
    }
    pctx.restore();
  }
}

function drawShopLayer() {
  shctx.clearRect(0, 0, shopC.width, shopC.height);
  drawRecycleBin();
  drawAshEffects();
  for (const [bx, by, age, duration] of shopBlasts) {
    const progress = age / duration;
    const alpha = 1 - progress;
    const radius = 18 + progress * (SHOP_BOMB_BLAST_RADIUS - 18);
    for (const [scale, colour, opacity] of [
      [1, "32,24,16", 0.45], [0.68, "255,56,5", 0.86],
      [0.39, "255,189,20", 1], [0.17, "255,245,168", 0.95],
    ]) {
      shctx.fillStyle = `rgba(${colour},${alpha * opacity})`;
      shctx.beginPath();
      shctx.arc(bx, by, radius * scale, 0, Math.PI * 2);
      shctx.fill();
    }
  }

  if (shopRope) {
    const [endX, endY] = shopRope.anchor || [shopRope.x, shopRope.y];
    const [headX, headY] = shopRopeHeadPosition();
    shctx.beginPath();
    shctx.moveTo(endX, endY);
    shctx.bezierCurveTo((endX + headX) / 2, endY + 20,
      (endX + headX) / 2, headY - 20, headX, headY);
    shctx.strokeStyle = "rgba(122,69,31,.96)";
    shctx.lineWidth = 5;
    shctx.lineCap = "round";
    shctx.stroke();
    shctx.beginPath();
    shctx.moveTo(endX, endY);
    shctx.lineTo(headX, headY);
    shctx.strokeStyle = "rgba(199,148,82,.9)";
    shctx.lineWidth = 1.5;
    shctx.stroke();
  }

  for (const item of shopItems) drawShopItem(item);
  drawTelekinesisPoop();
  drawTelekinesisBeam();
}

function drawTelekinesisPoop() {
  const stain = telekinesisTarget?.type === "poop" ? telekinesisTarget.stain : null;
  if (!stain || !poopStains.includes(stain)) return;
  drawPoopStain(shctx, stain);
}

function drawTelekinesisBeam() {
  if (!telekinesisMode || !telekinesisTarget) return;
  const [targetX, targetY] = telekinesisTargetCenter();
  const startX = telekinesisPointerX, startY = telekinesisPointerY;
  const dx = targetX - startX, dy = targetY - startY;
  const distance = Math.hypot(dx, dy);
  if (distance < 2) return;

  const normalX = -dy / distance, normalY = dx / distance;
  const segments = Math.max(4, Math.ceil(distance / 16));
  shctx.save();
  shctx.lineCap = "round";
  shctx.lineJoin = "round";
  shctx.shadowColor = "rgba(224,91,255,.9)";
  shctx.shadowBlur = 14;
  shctx.strokeStyle = `rgba(194,62,255,${0.72 + 0.2 * Math.sin(tick * 0.35)})`;
  shctx.lineWidth = 7;
  shctx.beginPath();
  shctx.moveTo(startX, startY);
  for (let i = 1; i < segments; i++) {
    const progress = i / segments;
    const spike = Math.sin(tick * 0.8 + i * 2.4) * (5 + 4 * Math.sin(tick * 0.27 + i));
    shctx.lineTo(startX + dx * progress + normalX * spike,
      startY + dy * progress + normalY * spike);
  }
  shctx.lineTo(targetX, targetY);
  shctx.stroke();

  const gradient = shctx.createLinearGradient(startX, startY, targetX, targetY);
  gradient.addColorStop(0, "rgba(255,181,255,.98)");
  gradient.addColorStop(0.5, "rgba(244,100,255,.96)");
  gradient.addColorStop(1, "rgba(160,61,255,.98)");
  shctx.shadowBlur = 4;
  shctx.strokeStyle = gradient;
  shctx.lineWidth = 2.5;
  shctx.beginPath();
  shctx.moveTo(startX, startY);
  for (let i = 1; i < segments; i++) {
    const progress = i / segments;
    const spike = Math.sin(tick * 0.8 + i * 2.4) * (5 + 4 * Math.sin(tick * 0.27 + i));
    shctx.lineTo(startX + dx * progress + normalX * spike,
      startY + dy * progress + normalY * spike);
  }
  shctx.lineTo(targetX, targetY);
  shctx.stroke();
  shctx.fillStyle = "rgba(255,204,255,.95)";
  shctx.beginPath();
  shctx.arc(targetX, targetY, 5 + 2 * Math.sin(tick * 0.55), 0, Math.PI * 2);
  shctx.fill();
  shctx.restore();
}

function drawAshEffects() {
  for (const p of ashParticles) {
    shctx.save();
    shctx.globalAlpha = 0.9;
    shctx.translate(p.x, p.y);
    shctx.rotate(p.rotation * Math.PI / 180);
    shctx.fillStyle = `rgb(${p.shade},${p.shade},${p.shade})`;
    shctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
    shctx.restore();
  }

  const random = (seed, n) => {
    const value = Math.sin(seed + n) * 10000;
    return value - Math.floor(value);
  };
  for (const pile of ashPiles) {
    shctx.save();
    shctx.globalAlpha = pile[3];
    shctx.translate(pile[0], pile[1]);
    shctx.scale(1, 0.42);
    shctx.fillStyle = "rgba(57,56,54,.9)";
    shctx.beginPath();
    shctx.ellipse(0, 0, pile[2], pile[2] * 0.34, 0, 0, Math.PI * 2);
    shctx.fill();
    for (let i = 0; i < 6; i++) {
      const dx = (random(pile[6], i) * 2 - 1) * pile[2] * 0.8;
      const dy = -random(pile[6], i + 10) * pile[2] * 0.65;
      const size = pile[2] * (0.12 + random(pile[6], i + 20) * 0.2);
      const shade = Math.floor(75 + random(pile[6], i + 30) * 70);
      shctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      shctx.beginPath();
      shctx.arc(dx, dy, size, 0, Math.PI * 2);
      shctx.fill();
    }
    shctx.restore();
  }
}

function drawRecycleBin() {
  rbctx.clearRect(0, 0, recycleBinC.width, recycleBinC.height);
  const bin = recycleBinPosition();
  if (recycleBinImg.complete && recycleBinImg.naturalWidth) {
    rbctx.drawImage(recycleBinImg, bin.x, bin.y, RECYCLE_BIN_SIZE, RECYCLE_BIN_SIZE);
  }
}

function drawShopItem(item) {
  shctx.save();
  shctx.translate(item.x, item.y);
  shctx.rotate(item.rotation || 0);
  if (telekinesisTarget?.type === "shop" && telekinesisTarget.item === item) {
    applyTelekinesisGlow(shctx);
  }
  shctx.lineWidth = 2;

  if (item.kind === "lamp_oil") {
    shctx.fillStyle = "#573312";
    shctx.fillRect(-9, -23, 18, 10);
    shctx.beginPath();
    shctx.moveTo(-9, -14);
    shctx.bezierCurveTo(-20, -6, -17, 16, -10, 21);
    shctx.bezierCurveTo(-5, 26, 5, 26, 10, 21);
    shctx.bezierCurveTo(17, 16, 20, -6, 9, -14);
    shctx.closePath();
    shctx.fillStyle = "rgba(140,82,26,.94)";
    shctx.fill();
    shctx.strokeStyle = "#d49838";
    shctx.stroke();
    shctx.fillStyle = "rgba(250,201,92,.9)";
    shctx.fillRect(-6, -6, 12, 12);
    shctx.beginPath();
    shctx.moveTo(-8, -8);
    shctx.lineTo(-11, 9);
    shctx.strokeStyle = "rgba(245,207,140,.8)";
    shctx.lineWidth = 2;
    shctx.stroke();
    shctx.fillStyle = "#4d2e14";
    shctx.fillRect(-11, -26, 22, 5);
  } else if (item.kind === "rope") {
    shctx.beginPath();
    shctx.arc(0, 0, 22, 0, Math.PI * 2);
    shctx.fillStyle = "#5c2e12";
    shctx.fill();
    shctx.beginPath();
    shctx.arc(0, 0, 17, 0, Math.PI * 2);
    shctx.strokeStyle = "#c78c4a";
    shctx.lineWidth = 5;
    shctx.stroke();
    shctx.beginPath();
    shctx.arc(0, 0, 10, 0, Math.PI * 2);
    shctx.strokeStyle = "#e3b36b";
    shctx.lineWidth = 3;
    shctx.stroke();
    shctx.beginPath();
    shctx.moveTo(11, 13);
    shctx.bezierCurveTo(19, 19, 18, 26, 25, 27);
    shctx.strokeStyle = "#e3b36b";
    shctx.stroke();
    shctx.beginPath();
    shctx.arc(0, 0, 17, 0.4, 1);
    shctx.strokeStyle = "#f2c57d";
    shctx.stroke();
  } else {
    shctx.beginPath();
    shctx.arc(0, 3, 20, 0, Math.PI * 2);
    shctx.fillStyle = "#242427";
    shctx.fill();
    shctx.strokeStyle = "#7a7a82";
    shctx.stroke();
    shctx.fillStyle = "#d01f14";
    shctx.fillRect(-8, -21, 16, 8);
    const fuseLength = item.fuse ? Math.max(0, Math.min(1, item.fuseTicks / 180)) : 1;
    const fuseX = 8 * fuseLength, fuseY = -21 - 8 * fuseLength;
    shctx.beginPath();
    shctx.moveTo(0, -21);
    shctx.lineTo(fuseX, fuseY);
    shctx.strokeStyle = "#c79e4a";
    shctx.lineWidth = 3;
    shctx.stroke();
    if (item.fuse && tick % 12 < 8) {
      shctx.beginPath();
      shctx.arc(fuseX, fuseY, 5, 0, Math.PI * 2);
      shctx.fillStyle = "#ff8c0f";
      shctx.fill();
      shctx.beginPath();
      shctx.arc(fuseX, fuseY, 2, 0, Math.PI * 2);
      shctx.fillStyle = "#ffe633";
      shctx.fill();
    }
  }
  shctx.restore();
}

// ─── Poop stains ─────────────────────────────────────────────────────────────
function spawnPoopStain() {
  const size = Math.round(POOP_SIZE * Math.min(fatScale, 1.8));
  const sx = Math.max(0, Math.min(deskW() - size, Math.round(x + (BASE_W * fatScale - size) / 2)));
  const sy = Math.max(0, Math.min(deskH() - size, Math.round(y + BASE_H * fatScale - size / 2)));
  if (!shitImg.complete || !shitImg.naturalWidth) return;

  const off = document.createElement("canvas");
  off.width = off.height = size;
  const oc = off.getContext("2d");
  oc.drawImage(shitImg, 0, 0, size, size);
  let imgData;
  try { imgData = oc.getImageData(0, 0, size, size); } catch(e) { return; }

  let remaining = 0;
  for (let i = 3; i < imgData.data.length; i += 4) if (imgData.data[i] > SPONGE_ALPHA_THR) remaining++;
  poopStains.push({
    x: sx, y: sy, size, imgData, remaining, initialRemaining: remaining,
    spriteCanvas: off, spriteContext: oc, rotation: 0, spin: 0,
    spongeTouched: false, vx: 0, vy: 0, inFlight: false,
  });
  redrawPoopLayer();
}

function poopStainHalfExtent(stain) {
  const rotation = stain.rotation || 0;
  return stain.size * (Math.abs(Math.cos(rotation)) + Math.abs(Math.sin(rotation))) / 2;
}

function drawPoopStain(context, stain) {
  context.save();
  context.translate(stain.x + stain.size / 2, stain.y + stain.size / 2);
  context.rotate(stain.rotation || 0);
  if (telekinesisTarget?.type === "poop" && telekinesisTarget.stain === stain) {
    applyTelekinesisGlow(context);
  }
  context.drawImage(stain.spriteCanvas, -stain.size / 2, -stain.size / 2);
  context.restore();
}

function redrawPoopLayer() {
  dctx.clearRect(0, 0, poopC.width, poopC.height);
  for (const st of poopStains) {
    if (telekinesisTarget?.type === "poop" && telekinesisTarget.stain === st) continue;
    drawPoopStain(dctx, st);
  }
}

function removePoopInBlast(cx, cy) {
  const radiusSq = SHOP_BOMB_BLAST_RADIUS ** 2;
  const radius = SHOP_BOMB_BLAST_RADIUS;
  const oldLength = poopStains.length;
  poopStains = poopStains.filter(stain => {
    const pixels = stain.imgData.data;
    const centerX = stain.x + stain.size / 2, centerY = stain.y + stain.size / 2;
    const extent = poopStainHalfExtent(stain);
    const cos = Math.cos(stain.rotation || 0), sin = Math.sin(stain.rotation || 0);
    const minY = Math.max(centerY - extent, cy - radius);
    const maxY = Math.min(centerY + extent, cy + radius);
    for (let worldY = Math.ceil(minY); worldY < maxY; worldY++) {
      const dy = worldY + 0.5 - cy;
      const dxLimit = Math.sqrt(radiusSq - dy * dy);
      const minX = Math.max(centerX - extent, cx - dxLimit);
      const maxX = Math.min(centerX + extent, cx + dxLimit);
      for (let worldX = Math.ceil(minX); worldX < maxX; worldX++) {
        const dx = worldX + 0.5 - centerX;
        const localX = Math.floor(dx * cos + (worldY + 0.5 - centerY) * sin + stain.size / 2);
        const localY = Math.floor(-dx * sin + (worldY + 0.5 - centerY) * cos + stain.size / 2);
        if (localX < 0 || localY < 0 || localX >= stain.size || localY >= stain.size) continue;
        if (pixels[(localY * stain.size + localX) * 4 + 3] > SPONGE_ALPHA_THR) return false;
      }
    }
    return true;
  });
  if (poopStains.length !== oldLength) redrawPoopLayer();
}

// ─── Sponge scrubbing ─────────────────────────────────────────────────────────
let scrubbingAudio = null;
function startSpongeAudio() {
  if (scrubbingAudio) return;
  scrubbingAudio = playSFX("sponge-scrub.mp3");
  if (scrubbingAudio) scrubbingAudio.loop = true;
}
function stopSpongeAudio() {
  if (scrubbingAudio) { scrubbingAudio.pause(); scrubbingAudio = null; }
}

function scrubPoopAtCursor(cx, cy) {
  if (!spongeImg.complete || !spongeImg.naturalWidth) return false;

  // Build sponge alpha map once
  if (!scrubPoopAtCursor._spongeMap) {
    const off = document.createElement("canvas");
    off.width = off.height = SPONGE_SIZE;
    const oc = off.getContext("2d");
    oc.drawImage(spongeImg, 0, 0, SPONGE_SIZE, SPONGE_SIZE);
    try {
      const d = oc.getImageData(0, 0, SPONGE_SIZE, SPONGE_SIZE).data;
      scrubPoopAtCursor._spongeMap = new Uint8Array(SPONGE_SIZE * SPONGE_SIZE);
      for (let i = 0; i < SPONGE_SIZE * SPONGE_SIZE; i++) scrubPoopAtCursor._spongeMap[i] = d[i * 4 + 3];
    } catch(e) { return false; }
  }
  const spongeAlpha = scrubPoopAtCursor._spongeMap;

  const cursorLeft = Math.round(cx - SPONGE_SIZE / 2);
  const cursorTop  = Math.round(cy - SPONGE_SIZE / 2);
  let changed = false;
  const stamp = spongeStampTick % SPONGE_STAMP_TICKS === 0;

  poopStains = poopStains.filter(stain => {
    const sz = stain.size;
    const centerX = stain.x + sz / 2, centerY = stain.y + sz / 2;
    const halfExtent = poopStainHalfExtent(stain);
    const cos = Math.cos(stain.rotation || 0), sin = Math.sin(stain.rotation || 0);
    const left = centerX - halfExtent, top = centerY - halfExtent;
    const minX = Math.max(0, Math.floor(left - cursorLeft));
    const maxX = Math.min(SPONGE_SIZE, Math.ceil(left + halfExtent * 2 - cursorLeft));
    const minY = Math.max(0, Math.floor(top - cursorTop));
    const maxY = Math.min(SPONGE_SIZE, Math.ceil(top + halfExtent * 2 - cursorTop));
    const scrubbedPixels = new Set();
    let stainChanged = false;
    for (let sy2 = minY; sy2 < maxY; sy2++) {
      for (let sx2 = minX; sx2 < maxX; sx2++) {
        const si = sy2 * SPONGE_SIZE + sx2;
        if (spongeAlpha[si] <= SPONGE_ALPHA_THR) continue;
        const dx = cursorLeft + sx2 + 0.5 - centerX;
        const dy = cursorTop + sy2 + 0.5 - centerY;
        const px = Math.floor(dx * cos + dy * sin + sz / 2);
        const py = Math.floor(-dx * sin + dy * cos + sz / 2);
        if (px < 0 || py < 0 || px >= sz || py >= sz) continue;
        const pixelIndex = py * sz + px;
        if (scrubbedPixels.has(pixelIndex)) continue;
        scrubbedPixels.add(pixelIndex);
        const pi = (py * sz + px) * 4 + 3;
        const a = stain.imgData.data[pi];
        if (a <= SPONGE_ALPHA_THR) continue;
        changed = true; stainChanged = true;
        if (stamp) {
          const na = Math.max(0, a - SPONGE_ALPHA_STEP * 4);
          stain.imgData.data[pi] = na;
          if (na <= SPONGE_ALPHA_THR) stain.remaining--;
        }
      }
    }
    if (stainChanged) stain.spongeTouched = true;
    if (stainChanged && stamp) {
      stain.spriteContext.putImageData(stain.imgData, 0, 0);
      redrawPoopLayer();
    }
    return stain.remaining > 0;
  });

  if (changed) spongeStampTick++;
  return changed;
}

function shopItemContains(item, px, py) {
  const pointerDX = px - item.x, pointerDY = py - item.y;
  const rotation = item.rotation || 0;
  const ix = pointerDX * Math.cos(rotation) + pointerDY * Math.sin(rotation) + SHOP_ITEM_SIZE / 2;
  const iy = -pointerDX * Math.sin(rotation) + pointerDY * Math.cos(rotation) + SHOP_ITEM_SIZE / 2;
  const dx = ix - SHOP_ITEM_SIZE / 2, dy = iy - SHOP_ITEM_SIZE / 2;
  if (item.kind === "bomb") {
    return dx * dx + (dy - 3) ** 2 <= 20 ** 2
      || (ix >= 26 && ix <= 42 && iy >= 13 && iy <= 21)
      || Math.hypot(ix - 42, iy - 5) <= 4;
  }
  if (item.kind === "rope") {
    return dx * dx + dy * dy <= 22 ** 2
      || Math.hypot(ix - (45 + iy - 47), iy - 47) <= 4;
  }
  return ((dx / 19) ** 2 + ((dy - 6) / 20) ** 2 <= 1)
    || (ix >= 23 && ix <= 45 && iy >= 8 && iy <= 21);
}

function shopItemAt(px, py) {
  for (let i = shopItems.length - 1; i >= 0; i--) {
    if (shopItemContains(shopItems[i], px, py)) return shopItems[i];
  }
  return null;
}

function spawnShopItem() {
  const kinds = ["lamp_oil", "rope", "bomb"];
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  const menuWidth = Number.parseFloat(getComputedStyle(document.getElementById("startMenu")).width) || 0;
  const besideMenuX = menuWidth + SHOP_ITEM_SIZE / 2 + 16;
  const besideMachineX = deskW() - 200 - SHOP_ITEM_SIZE / 2 - 12;
  const spawnX = Math.max(SHOP_ITEM_SIZE / 2,
    Math.min(deskW() - SHOP_ITEM_SIZE / 2, Math.max(besideMenuX, besideMachineX)));
  const taskbarHeight = document.getElementById("taskbar").getBoundingClientRect().height;
  const item = {
    kind, x: spawnX,
    y: Math.max(SHOP_ITEM_SIZE / 2, deskH() - taskbarHeight - SHOP_ITEM_SIZE / 2 - 8),
    prevX: 0, prevY: 0, vx: 0, vy: 0,
    rotation: 0, spin: 0,
    state: "ground", fuse: false, fuseTicks: 0,
    lastX: globalMouseX, lastY: globalMouseY,
    mouseDown: false, pickupPressed: false, movedPressed: false,
    kingTied: false, anchor: null, ropeLength: 0, ropeVx: 0, ropeVy: 0,
  };
  item.prevX = item.x;
  item.prevY = item.y;
  shopItems.push(item);
  playSFX(({lamp_oil: "Lamp-Oil.mp3", rope: "Rope.mp3", bomb: "Bombs.mp3"})[kind]);
}

function beginShopItemPointer(item, px, py) {
  if (item.state === "held" && item.kind === "rope" && !item.kingTied
      && shopRope === null && cursorOnSprite(px, py, x, y, squishX, squishY, facing)) {
    item.kingTied = true;
    item.state = "rope";
    item.anchor = null;
    item.x = px; item.y = py;
    const [headX, headY] = shopRopeHeadPosition();
    item.ropeLength = Math.max(SHOP_ROPE_MIN_LENGTH, Math.hypot(headX - px, headY - py));
    item.ropeVx = vx; item.ropeVy = vy;
    shopRopeOahCooldown = 0;
    shopRope = item;
    return true;
  }
  if (item.state === "ground" || (item.kind === "lamp_oil" && item.state === "flight")) {
    item.state = "held";
    item.mouseDown = true;
    item.pickupPressed = true;
    item.movedPressed = false;
    item.x = item.prevX = item.lastX = px;
    item.y = item.prevY = item.lastY = py;
    item.vx = item.vy = 0;
  } else if (item.state === "held") {
    item.mouseDown = true;
    item.pickupPressed = false;
    item.movedPressed = false;
  }
  return true;
}

function updateHeldShopItems(px, py) {
  for (const item of shopItems) {
    if (item.state !== "held" && !(item.kind === "rope" && item.kingTied && item.anchor === null)) continue;
    const dx = px - item.lastX, dy = py - item.lastY;
    if (item.mouseDown && Math.hypot(dx, dy) > 4) item.movedPressed = true;
    item.prevX = item.x; item.prevY = item.y;
    if (dx || dy) {
      item.vx = item.vx * 0.45 + dx * 0.55;
      item.vy = item.vy * 0.45 + dy * 0.55;
    } else {
      item.vx *= 0.65;
      item.vy *= 0.65;
    }
    item.x = px; item.y = py;
    item.lastX = px; item.lastY = py;
  }
}

function releaseShopPointer(px = globalMouseX, py = globalMouseY) {
  updateHeldShopItems(px, py);
  for (const item of [...shopItems]) {
    if (item.state !== "held" || !item.mouseDown) continue;
    item.mouseDown = false;
    if (item.pickupPressed && !item.movedPressed) {
      item.pickupPressed = false;
      continue;
    }
    item.pickupPressed = false;
    item.movedPressed = false;
    if (item.kind === "rope" && item.kingTied) continue;
    if (shopItemOverlapsRecycleBin(item)) {
      removeShopItem(item);
      continue;
    }
    if ((item.kind === "bomb" && item.fuse) || item.kind === "lamp_oil") {
      item.state = "flight";
    } else {
      item.state = "ground";
      item.vx = item.vy = 0;
      item.spin = 0;
    }
  }
}

function shopBinOpaqueAt(px, py) {
  const bin = recycleBinPosition();
  const bx = Math.floor(px - bin.x), by = Math.floor(py - bin.y);
  if (bx < 0 || by < 0 || bx >= RECYCLE_BIN_SIZE || by >= RECYCLE_BIN_SIZE) return false;
  if (!recycleBinImg.complete || !recycleBinImg.naturalWidth) return true;
  if (!shopBinOpaqueAt.alpha) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = RECYCLE_BIN_SIZE;
    const imageContext = canvas.getContext("2d", {willReadFrequently: true});
    imageContext.drawImage(recycleBinImg, 0, 0, RECYCLE_BIN_SIZE, RECYCLE_BIN_SIZE);
    const pixels = imageContext.getImageData(0, 0, RECYCLE_BIN_SIZE, RECYCLE_BIN_SIZE).data;
    shopBinOpaqueAt.alpha = new Uint8Array(RECYCLE_BIN_SIZE ** 2);
    for (let i = 0; i < shopBinOpaqueAt.alpha.length; i++) {
      shopBinOpaqueAt.alpha[i] = pixels[i * 4 + 3];
    }
  }
  return shopBinOpaqueAt.alpha[by * RECYCLE_BIN_SIZE + bx] > 30;
}

function shopItemOverlapsRecycleBin(item) {
  const halfExtent = SHOP_ITEM_SIZE
    * (Math.abs(Math.cos(item.rotation || 0)) + Math.abs(Math.sin(item.rotation || 0))) / 2;
  const left = Math.floor(item.x - halfExtent);
  const top = Math.floor(item.y - halfExtent);
  const right = Math.ceil(item.x + halfExtent);
  const bottom = Math.ceil(item.y + halfExtent);
  const bin = recycleBinPosition();
  if (item.kind === "rope"
      && rectsOverlap([item.x - 22, item.y - 22, 44, 44],
        [bin.x, bin.y, RECYCLE_BIN_SIZE, RECYCLE_BIN_SIZE])) return true;
  if (!rectsOverlap([left, top, right - left, bottom - top],
    [bin.x, bin.y, RECYCLE_BIN_SIZE, RECYCLE_BIN_SIZE])) return false;
  for (let py = Math.max(top, bin.y); py < Math.min(bottom, bin.y + RECYCLE_BIN_SIZE); py++) {
    for (let px = Math.max(left, bin.x); px < Math.min(right, bin.x + RECYCLE_BIN_SIZE); px++) {
      if (shopItemContains(item, px, py) && shopBinOpaqueAt(px, py)) return true;
    }
  }
  return false;
}

function foodOverlapsRecycleBin(fx, fy) {
  const bin = recycleBinPosition();
  const left = Math.floor(fx), top = Math.floor(fy);
  if (!foodImg?.complete || !foodImg.naturalWidth) {
    return rectsOverlap([left, top, FOOD_DISPLAY_SIZE, FOOD_DISPLAY_SIZE],
      [bin.x, bin.y, RECYCLE_BIN_SIZE, RECYCLE_BIN_SIZE]);
  }
  let alphaMap = foodOverlapsRecycleBin.alphaMaps?.get(foodPath);
  if (!alphaMap) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = FOOD_DISPLAY_SIZE;
    const imageContext = canvas.getContext("2d", {willReadFrequently: true});
    imageContext.drawImage(foodImg, 0, 0, FOOD_DISPLAY_SIZE, FOOD_DISPLAY_SIZE);
    const pixels = imageContext.getImageData(0, 0, FOOD_DISPLAY_SIZE, FOOD_DISPLAY_SIZE).data;
    alphaMap = new Uint8Array(FOOD_DISPLAY_SIZE ** 2);
    for (let i = 0; i < alphaMap.length; i++) alphaMap[i] = pixels[i * 4 + 3];
    if (!foodOverlapsRecycleBin.alphaMaps) foodOverlapsRecycleBin.alphaMaps = new Map();
    foodOverlapsRecycleBin.alphaMaps.set(foodPath, alphaMap);
  }
  if (!rectsOverlap([left, top, FOOD_DISPLAY_SIZE, FOOD_DISPLAY_SIZE],
    [bin.x, bin.y, RECYCLE_BIN_SIZE, RECYCLE_BIN_SIZE])) return false;
  for (let py = Math.max(top, bin.y); py < Math.min(top + FOOD_DISPLAY_SIZE, bin.y + RECYCLE_BIN_SIZE); py++) {
    const sourceY = py - top;
    for (let px = Math.max(left, bin.x); px < Math.min(left + FOOD_DISPLAY_SIZE, bin.x + RECYCLE_BIN_SIZE); px++) {
      const sourceX = px - left;
      if (alphaMap[sourceY * FOOD_DISPLAY_SIZE + sourceX] > 30 && shopBinOpaqueAt(px, py)) return true;
    }
  }
  return false;
}

function removeShopItem(item) {
  shopItems = shopItems.filter(candidate => candidate !== item);
  if (telekinesisTarget?.item === item) telekinesisTarget = null;
  if (shopRope === item) {
    shopRope = null;
    shopRopeOahCooldown = 0;
  }
}

function anchorShopRope(item, px, py) {
  if (item.anchor !== null) return false;
  item.anchor = [px, py];
  item.x = item.lastX = px;
  item.y = item.lastY = py;
  item.mouseDown = false;
  clearHitCombo();
  return true;
}

function clearHitCombo() {
  comboScore = 0;
  comboLocked = null;
  comboVisible = false;
  comboAirborne = false;
  hideCombo();
}

function releaseShopRope(item) {
  angle = 0;
  squishX = squishY = fatScale;
  removeShopItem(item);
}

function shopRopeHeadPosition() {
  return [x + BASE_W * Math.abs(squishX) / 2,
    y + BASE_H * Math.abs(squishY) * SHOP_HEAD_PIVOT];
}

function constrainShopRope() {
  const rope = shopRope;
  if (!rope) return;
  const [headX, headY] = shopRopeHeadPosition();
  const [endX, endY] = rope.anchor || [rope.x, rope.y];
  const dx = headX - endX, dy = headY - endY;
  const distance = Math.hypot(dx, dy);
  if (distance < 0.001) return;
  const nx = dx / distance, ny = dy / distance;
  x = endX + nx * rope.ropeLength - BASE_W * Math.abs(squishX) / 2;
  y = endY + ny * rope.ropeLength - BASE_H * Math.abs(squishY) * SHOP_HEAD_PIVOT;
  if (hitActive) {
    const radialVelocity = hitVx * nx + hitVy * ny;
    hitVx -= radialVelocity * nx;
    hitVy -= radialVelocity * ny;
  } else {
    const radialVelocity = rope.ropeVx * nx + rope.ropeVy * ny;
    rope.ropeVx -= radialVelocity * nx;
    rope.ropeVy -= radialVelocity * ny;
  }
  const imgW = Math.max(10, BASE_W * Math.abs(squishX));
  const imgH = Math.max(10, BASE_H * Math.abs(squishY));
  const pivotX = imgW / 2, pivotY = imgH * SHOP_HEAD_PIVOT;
  const radians = angle * Math.PI / 180;
  const cosine = Math.cos(radians), sine = Math.sin(radians);
  const corners = [[-pivotX,-pivotY],[imgW-pivotX,-pivotY],
    [imgW-pivotX,imgH-pivotY],[-pivotX,imgH-pivotY]].map(([cx, cy]) => [
    cx * cosine - cy * sine, cx * sine + cy * cosine,
  ]);
  const minOffsetX = Math.floor(Math.min(...corners.map(point => point[0])));
  const minOffsetY = Math.floor(Math.min(...corners.map(point => point[1])));
  const maxOffsetX = Math.ceil(Math.max(...corners.map(point => point[0])));
  const maxOffsetY = Math.ceil(Math.max(...corners.map(point => point[1])));
  const minX = -(pivotX + minOffsetX);
  const minY = -(pivotY + minOffsetY);
  const maxX = Math.max(minX, deskW() - pivotX - maxOffsetX);
  const maxY = Math.max(minY, deskH() - pivotY - maxOffsetY);
  x = Math.max(minX, Math.min(maxX, x));
  y = Math.max(minY, Math.min(maxY, y));
}

function tickShopRope() {
  const rope = shopRope;
  if (!rope) return;
  const prevX = x, prevY = y;
  rope.ropeVy += 0.48;
  x += rope.ropeVx;
  y += rope.ropeVy;
  const [headX, headY] = shopRopeHeadPosition();
  const [endX, endY] = rope.anchor || [rope.x, rope.y];
  const swingAngle = Math.atan2(headX - endX, headY - endY) * 180 / Math.PI;
  const squirm = Math.sin(tick * 0.55);
  angle = swingAngle + 6 * squirm;
  squishX = fatScale * (1 + 0.05 * squirm);
  squishY = fatScale * (1 - 0.07 * squirm);
  constrainShopRope();
  shopRopeOahCooldown = Math.max(0, shopRopeOahCooldown - 1);
  if (shopRopeOahCooldown === 0) {
    playOverlappingSFX("king-oah.mp3");
    shopRopeOahCooldown = Math.hypot(x - prevX, y - prevY) >= 2 ? 30 : 180;
  }
}

function shopItemHitsKing(item) {
  if (explodeHidden || shopBurning || shopDisintegrating || dying) return false;
  const dx = item.x - item.prevX, dy = item.y - item.prevY;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 12));
  for (let step = 0; step <= steps; step++) {
    if (cursorOnSprite(item.prevX + dx * step / steps, item.prevY + dy * step / steps,
      x, y, squishX, squishY, facing)) return true;
  }
  return false;
}

function spawnShopBurst(px, py, colours, count, speedMin, speedMax, sizeMin, sizeMax, lifeMin, lifeMax, upward = 0) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const speed = speedMin + Math.random() * (speedMax - speedMin);
    const [r, g, b] = colours[Math.floor(Math.random() * colours.length)];
    foodParticles.push([px, py, Math.cos(a) * speed, Math.sin(a) * speed - upward,
      sizeMin + Math.random() * (sizeMax - sizeMin), r, g, b, 1, 0,
      lifeMin + Math.floor(Math.random() * (lifeMax - lifeMin + 1)),
      Math.random() * 360, (Math.random() - 0.5) * 24]);
  }
}

function explodeShopBomb(item) {
  shopBlasts.push([item.x, item.y, 0, 24]);
  removePoopInBlast(item.x, item.y);
  spawnShopBurst(item.x, item.y,
    [[1,.20,.02],[1,.52,.03],[1,.82,.12],[.42,.38,.34]], 38, 3, 14, 5, 15, 20, 42);
  playSFX("explode.mp3");
  const kingX = x + BASE_W / 2, kingY = y + BASE_H / 2;
  if (Math.hypot(kingX - item.x, kingY - item.y) <= 125 || shopItemHitsKing(item)) {
    if (shopOiled) shopBurnKing();
    else if (!exploding && !shopBurning && !shopDisintegrating && !dying) {
      addBombBurnStains();
      triggerHit(item.vx * 1.5, Math.min(-18, item.vy * 1.2),
        Math.max(35, Math.hypot(item.vx, item.vy) * 1.5));
    }
  }
  removeShopItem(item);
}

function tickShopItems() {
  if (shopItems.some(item => item.state === "held"
      || (item.kind === "rope" && item.kingTied && item.anchor === null))) {
    updateHeldShopItems(globalMouseX, globalMouseY);
  }
  for (const item of [...shopItems]) {
    if (item.state === "flight") {
      item.prevX = item.x; item.prevY = item.y;
      item.rotation = (item.rotation + item.spin) % (Math.PI * 2);
      item.vy += 0.42;
      item.x += item.vx; item.y += item.vy;
      item.vx *= 0.985;
      item.spin *= 0.995;
      const halfExtent = SHOP_ITEM_SIZE
        * (Math.abs(Math.cos(item.rotation)) + Math.abs(Math.sin(item.rotation))) / 2;
      if (item.y + halfExtent >= deskH()) {
        item.y = deskH() - halfExtent;
        item.vy = -Math.abs(item.vy) * 0.48;
        item.vx *= 0.78;
        item.spin = Math.max(-0.38, Math.min(0.38,
          item.spin * 0.62 + item.vx / SHOP_ITEM_SIZE * 0.45));
        if (item.kind === "lamp_oil" && Math.abs(item.vy) < 1 && Math.abs(item.vx) < 0.8) {
          item.state = "ground";
          item.vx = item.vy = item.spin = 0;
        }
      }
      if (item.x - halfExtent < 0 || item.x + halfExtent > deskW()) {
        item.spin = Math.max(-0.38, Math.min(0.38,
          item.spin * 0.7 + item.vy / SHOP_ITEM_SIZE * 0.18));
        item.vx *= -0.7;
        item.x = Math.max(halfExtent, Math.min(deskW() - halfExtent, item.x));
      }
      if (item.y - halfExtent < 0) {
        item.y = halfExtent;
        item.vy = Math.abs(item.vy) * 0.55;
      }
      if (shopItemOverlapsRecycleBin(item)) {
        removeShopItem(item);
        continue;
      }
      if (item.kind === "lamp_oil" && shopItemHitsKing(item)) {
        playSFX("glass-break.mp3");
        spawnShopBurst(item.x, item.y, [
          [0.65,0.78,0.85],[0.82,0.94,1],[0.95,1,1],
        ], 28, 2, 11, 3, 8, 18, 34, 2);
        shopOiled = true;
        shopOilScrubTicks = 0;
        removeShopItem(item);
        continue;
      }
    }

    if (item.state === "ground" && shopItemOverlapsRecycleBin(item)) {
      removeShopItem(item);
      continue;
    }
    if (item.kind === "bomb" && item.fuse) {
      item.fuseTicks--;
      if (item.fuseTicks <= 0 || (item.state === "flight" && shopItemHitsKing(item))) {
        explodeShopBomb(item);
      }
    }
  }
  shopBlasts = shopBlasts.filter(blast => ++blast[2] < blast[3]);
}

function startShopBurnAudio() {
  stopShopBurnAudio();
  const audio = createAudio("burning.mp3", true);
  shopBurnAudio = audio;
  startAudio(audio, "burning.mp3", stopShopBurnAudio, () => shopBurnAudio === audio);
}

function stopShopBurnAudio() {
  if (shopBurnAudio) {
    shopBurnAudio.pause();
    shopBurnAudio.currentTime = 0;
    shopBurnAudio.loop = false;
    shopBurnAudio = null;
  }
}

function shopBurnKing() {
  if (shopBurning || shopDisintegrating || exploding || dying) return;
  shopOiled = false;
  shopOilScrubTicks = 0;
  if (shopRope) removeShopItem(shopRope);
  shopBurning = true;
  shopDisintegrating = false;
  shopFireTick = 0;
  shopFireDuration = SHOP_FIRE_MIN_TICKS
    + Math.floor(Math.random() * (SHOP_FIRE_MAX_TICKS - SHOP_FIRE_MIN_TICKS + 1));
  shopFireOahCooldown = 0;
  shopFireVx = (Math.random() < 0.5 ? -1 : 1) * (7 + Math.random() * 4);
  shopFireVy = (Math.random() < 0.5 ? -1 : 1) * (5 + Math.random() * 4);
  stopVoice();
  startShopBurnAudio();
  savedAnim = anim; savedVxS = vx; savedVyS = vy;
  explodeArmed = false; exploding = false; explodeHidden = false;
  explodeWalkIn = false; explodeRecovery = false;
  dieAlpha = 1;
  squishX = squishY = fatScale; angle = 0;
  hitActive = hitRecovering = false;
  if (foodDragging && !hitMode && !spongeMode) desktop.style.cursor = "";
  eating = false; foodPlaced = foodDragging = false;
  foodImg = null; foodPath = "";
  foodBinAngry = false;
  tickleActive = tickleRecovery = false;
  defecating = defecationPending = false;
  defecationDueAt = null;
}

function tickShopBurning() {
  const t = ++shopFireTick;
  shopFireOahCooldown = Math.max(0, shopFireOahCooldown - 1);
  if (shopFireOahCooldown === 0) {
    playOverlappingSFX("king-oah.mp3");
    shopFireOahCooldown = SHOP_FIRE_OAH_INTERVAL;
  }
  if (t % 18 === 0) {
    shopFireVx = Math.max(-14, Math.min(14, shopFireVx + (Math.random() * 16 - 8)));
    shopFireVy = Math.max(-11, Math.min(11, shopFireVy + (Math.random() * 14 - 7)));
  }
  x += shopFireVx;
  y += shopFireVy + 3 * Math.sin(t * 0.55);
  angle = 12 * Math.sin(t * 0.45) + 7 * Math.sin(t * 0.9);
  squishX = fatScale * (1 + 0.11 * Math.sin(t * 0.72));
  squishY = fatScale * (1 - 0.10 * Math.sin(t * 0.72));
  const fireW = BASE_W * Math.abs(squishX);
  const fireH = BASE_H * Math.abs(squishY);
  if (x <= 0 || x + fireW >= deskW()) {
    shopFireVx *= -1;
    x = Math.max(0, Math.min(deskW() - fireW, x));
  }
  if (y <= 0 || y + fireH >= deskH()) {
    shopFireVy *= -1;
    y = Math.max(0, Math.min(deskH() - fireH, y));
  }
  facing = shopFireVx >= 0 ? 1 : -1;
  if (t % 3 === 0) {
    const fireColours = [[1,.2,.01],[1,.52,.02],[1,.83,.08]];
    for (let i = 0; i < 5; i++) {
      const [r, g, b] = fireColours[Math.floor(Math.random() * fireColours.length)];
      foodParticles.push([
        x + fireW / 2 + (Math.random() * 2 - 1) * fireW * 0.42,
        y + fireH * 0.65 + (Math.random() * 2 - 1) * fireH * 0.35,
        Math.random() * 4 - 2, Math.random() * 5 - 7,
        5 + Math.random() * 6, r, g, b, 1, 0, 12 + Math.floor(Math.random() * 13),
        Math.random() * 360, (Math.random() - 0.5) * 16,
      ]);
    }
  }
  if (t >= shopFireDuration) {
    stopShopBurnAudio();
    shopBurning = false;
    shopDisintegrating = true;
    shopDisintegrateTick = 0;
  }
}

function tickShopDisintegration() {
  if (shopDisintegrateTick >= SHOP_DISINTEGRATE_TICKS) {
    shopDisintegrating = false;
    fatPoints = 0; fatScale = 1.0;
    exploding = true;
    explodeTick = EXPL_BOOM_TICK + 1;
    explodeHidden = true;
    explodeHideT = 0;
    explodeWalkIn = explodeRecovery = false;
    dieAlpha = 0;
    squishX = squishY = 0.01;
    angle = 0;
    return;
  }

  const t = shopDisintegrateTick++;
  const progress = t / SHOP_DISINTEGRATE_TICKS;
  const remaining = 1 - progress;
  angle = 720 * progress + 18 * Math.sin(t * 0.8);
  squishX = fatScale * (0.7 + 0.6 * Math.abs(Math.sin(t * 0.75)))
    * (0.55 + 0.45 * remaining);
  squishY = fatScale * Math.max(0.02, remaining * (1 + 0.3 * Math.sin(t * 1.1)));
  dieAlpha = remaining;
  x += 2.5 * Math.sin(t * 1.3);
  y += 1.5 * Math.cos(t * 1.7);

  const ashW = BASE_W * Math.abs(squishX);
  const ashH = BASE_H * Math.abs(squishY);
  const ashParticleCount = Math.round(9 * fatScale);
  for (let i = 0; i < ashParticleCount; i++) {
    const shade = Math.floor(72 + Math.random() * 110);
    ashParticles.push({
      x: x + Math.random() * ashW,
      y: y + Math.random() * ashH,
      vx: (Math.random() - 0.5) * 3.5,
      vy: -1.5 - Math.random() * 2.5,
      size: 2 + Math.random() * 6,
      rotation: Math.random() * 360,
      spin: (Math.random() - 0.5) * 16,
      shade,
    });
  }
}

function startFoodBinAngry() {
  startFoodBinAngryWithAudio(true);
}

function startFoodBinAngryWithAudio(playAngryLine) {
  if (dying || exploding || shopBurning || shopDisintegrating) return;
  foodBinAngry = true;
  foodBinAngryTick = 0;
  foodBinAngryX = x;
  foodBinAngryY = y;
  stopVoice();
  if (playAngryLine) playSFX("piece-of-shit.mp3");
}

function telekinesisKingUnavailable() {
  return !visible || dying || exploding || shopBurning || shopDisintegrating || foodBinAngry
    || shopRope || eating || defecating
    || tickleActive || tickleRecovery || thoughtActive;
}

function telekinesisTargetCenter() {
  const target = telekinesisTarget;
  if (!target) return [telekinesisPointerX, telekinesisPointerY];
  if (target.type === "shop") return [target.item.x, target.item.y];
  if (target.type === "poop") return [target.stain.x + target.stain.size / 2,
    target.stain.y + target.stain.size / 2];
  return [x + BASE_W * Math.abs(squishX) / 2, y + BASE_H * Math.abs(squishY) / 2];
}

function nearestTelekinesisTarget(px, py) {
  const candidates = [];
  for (const item of shopItems) {
    if (!["lamp_oil", "bomb"].includes(item.kind) || item.state === "held") continue;
    candidates.push({type: "shop", item, x: item.x, y: item.y});
  }
  for (const stain of poopStains) {
    if (!stain.spongeTouched && stain.remaining > 0) {
      candidates.push({type: "poop", stain,
        x: stain.x + stain.size / 2, y: stain.y + stain.size / 2});
    }
  }
  if (!telekinesisKingUnavailable() && !shopRope && !shopBurning && !shopDisintegrating
      && !explodeHidden) {
    candidates.push({type: "king",
      x: x + BASE_W * Math.abs(squishX) / 2,
      y: y + BASE_H * Math.abs(squishY) / 2});
  }
  let nearest = null, nearestDistance = Infinity;
  for (const candidate of candidates) {
    const distance = Math.hypot(candidate.x - px, candidate.y - py);
    if (distance <= nearestDistance) {
      nearestDistance = distance;
      nearest = candidate;
    }
  }
  return nearest;
}

function rememberTelekinesisPointer(px, py) {
  telekinesisPointerX = px;
  telekinesisPointerY = py;
  const now = performance.now();
  const last = telekinesisSamples.at(-1);
  if (!last || last.x !== px || last.y !== py) telekinesisSamples.push({x: px, y: py, time: now});
  telekinesisSamples = telekinesisSamples.filter(sample => now - sample.time <= 120).slice(-16);
}

function telekinesisThrowVelocity() {
  const now = performance.now();
  const samples = telekinesisSamples.filter(sample => now - sample.time <= 70).slice(-6);
  if (samples.length < 2) return [0, 0];
  const first = samples[0], last = samples[samples.length - 1];
  if (now - last.time > TELEKINESIS_STOPPED_MS) return [0, 0];
  const elapsed = Math.max(8, last.time - first.time);
  const scale = TICK_MS / elapsed;
  let velocityX = (last.x - first.x) * scale;
  let velocityY = (last.y - first.y) * scale;
  const speed = Math.hypot(velocityX, velocityY);
  if (speed > TELEKINESIS_MAX_THROW_SPEED) {
    const ratio = TELEKINESIS_MAX_THROW_SPEED / speed;
    velocityX *= ratio;
    velocityY *= ratio;
  }
  return [velocityX, velocityY];
}

function moveTelekinesisTarget() {
  const target = telekinesisTarget;
  if (!target) return;
  if (target.type === "shop") {
    const {item} = target;
    const targetX = telekinesisPointerX + target.offsetX;
    const targetY = telekinesisPointerY + target.offsetY;
    item.prevX = item.x; item.prevY = item.y;
    item.x += (targetX - item.x) * TELEKINESIS_FOLLOW;
    item.y += (targetY - item.y) * TELEKINESIS_FOLLOW;
    item.lastX = item.x; item.lastY = item.y;
    return;
  }
  if (target.type === "poop") {
    const halfExtent = poopStainHalfExtent(target.stain);
    const targetX = Math.max(halfExtent, Math.min(deskW() - halfExtent,
      telekinesisPointerX + target.offsetX)) - target.stain.size / 2;
    const targetY = Math.max(halfExtent, Math.min(deskH() - halfExtent,
      telekinesisPointerY + target.offsetY)) - target.stain.size / 2;
    target.stain.x += (targetX - target.stain.x) * TELEKINESIS_FOLLOW;
    target.stain.y += (targetY - target.stain.y) * TELEKINESIS_FOLLOW;
    redrawPoopLayer();
    return;
  }
  const kingW = BASE_W * Math.abs(squishX), kingH = BASE_H * Math.abs(squishY);
  const targetX = Math.max(0, Math.min(deskW() - kingW,
    telekinesisPointerX + target.offsetX - kingW / 2));
  const targetY = Math.max(0, Math.min(deskH() - kingH,
    telekinesisPointerY + target.offsetY - kingH / 2));
  x += (targetX - x) * TELEKINESIS_FOLLOW;
  y += (targetY - y) * TELEKINESIS_FOLLOW;
}

function grabTelekinesisTarget(px, py) {
  const target = nearestTelekinesisTarget(px, py);
  if (!target) return false;
  let offsetX = target.x - px, offsetY = target.y - py;
  const offsetLength = Math.hypot(offsetX, offsetY);
  if (offsetLength > TELEKINESIS_MAX_DISTANCE) {
    offsetX = offsetX / offsetLength * TELEKINESIS_MAX_DISTANCE;
    offsetY = offsetY / offsetLength * TELEKINESIS_MAX_DISTANCE;
  }
  telekinesisSamples = [{x: px, y: py, time: performance.now()}];
  telekinesisTarget = {...target, offsetX, offsetY};
  if (target.type === "king") {
    telekinesisSavedKingMotion = {anim, animTimer, vx, vy, facing, angle, squishX, squishY};
    anim = "walk";
    vx = vy = 0;
    angle = 0;
    squishX = squishY = fatScale;
    stopKingVoiceForTelekinesis();
    playOverlappingSFX("king-oah.mp3");
  } else if (target.type === "shop") {
    target.item.state = "telekinetic";
  } else {
    target.stain.inFlight = false;
    target.stain.vx = target.stain.vy = 0;
  }
  moveTelekinesisTarget();
  return true;
}

function releaseTelekinesisTarget() {
  const target = telekinesisTarget;
  if (!target) return;
  const [throwVx, throwVy] = telekinesisThrowVelocity();
  telekinesisTarget = null;
  if (target.type === "shop") {
    const {item} = target;
    item.vx = throwVx; item.vy = throwVy;
    item.state = "flight";
  } else if (target.type === "poop") {
    target.stain.vx = throwVx;
    target.stain.vy = throwVy;
    target.stain.inFlight = true;
    const sizeSq = target.stain.size ** 2;
    const torque = (target.offsetX * throwVy - target.offsetY * throwVx) / sizeSq;
    const fallbackSpin = Math.sign(throwVx || throwVy || 1) * Math.min(0.16,
      Math.hypot(throwVx, throwVy) / target.stain.size * 0.6);
    target.stain.spin = Math.max(-0.38, Math.min(0.38,
      target.stain.spin + torque * 0.55 + fallbackSpin));
    redrawPoopLayer();
  } else if (telekinesisSavedKingMotion) {
    const saved = telekinesisSavedKingMotion;
    anim = saved.anim;
    animTimer = saved.animTimer;
    facing = throwVx ? (throwVx > 0 ? 1 : -1) : saved.facing;
    vx = saved.vx;
    vy = saved.vy;
    telekinesisSavedKingMotion = null;
    const throwSpeed = Math.hypot(throwVx, throwVy);
    if (throwSpeed >= 1) {
      hitActive = hitRecovering = false;
      hitVx = hitVy = hitAngularV = 0;
      triggerHit(throwVx, throwVy, throwSpeed, false, throwSpeed);
    } else {
      startTelekinesisKingDrop(saved);
    }
  }
  telekinesisSamples = [];
}

function startTelekinesisKingDrop(saved) {
  angle = saved.angle;
  squishX = saved.squishX;
  squishY = saved.squishY;
  hitActive = true;
  hitRecovering = false;
  hitTick = 0;
  hitVx = hitVy = hitAngularV = hitLaunchSpeed = 0;
  savedAnim = saved.anim;
  savedVxS = saved.vx;
  savedVyS = saved.vy;
  comboScore = 0;
  comboVisible = comboAirborne = false;
  hideCombo();
}

function cancelTelekinesisKingGrab() {
  if (telekinesisTarget?.type !== "king" || !telekinesisSavedKingMotion) return;
  telekinesisTarget = null;
  anim = telekinesisSavedKingMotion.anim;
  animTimer = telekinesisSavedKingMotion.animTimer;
  vx = telekinesisSavedKingMotion.vx;
  vy = telekinesisSavedKingMotion.vy;
  facing = telekinesisSavedKingMotion.facing;
  angle = telekinesisSavedKingMotion.angle;
  squishX = telekinesisSavedKingMotion.squishX;
  squishY = telekinesisSavedKingMotion.squishY;
  telekinesisSavedKingMotion = null;
}

function poopStainHitsKing(stain) {
  if (!visible || dying || exploding || explodeHidden || shopBurning || shopDisintegrating
      || foodBinAngry || hitActive || hitRecovering || shopRope) return false;
  const centerX = stain.x + stain.size / 2, centerY = stain.y + stain.size / 2;
  const extent = poopStainHalfExtent(stain);
  const left = Math.max(centerX - extent, x), right = Math.min(centerX + extent,
    x + BASE_W * Math.abs(squishX));
  const top = Math.max(centerY - extent, y), bottom = Math.min(centerY + extent,
    y + BASE_H * Math.abs(squishY));
  const cos = Math.cos(stain.rotation || 0), sin = Math.sin(stain.rotation || 0);
  for (let py = Math.ceil(top); py < bottom; py += 5) {
    for (let px = Math.ceil(left); px < right; px += 5) {
      const dx = px + 0.5 - centerX, dy = py + 0.5 - centerY;
      const sx = Math.floor(dx * cos + dy * sin + stain.size / 2);
      const sy = Math.floor(-dx * sin + dy * cos + stain.size / 2);
      if (sx < 0 || sy < 0 || sx >= stain.size || sy >= stain.size) continue;
      if (stain.imgData.data[(sy * stain.size + sx) * 4 + 3] <= SPONGE_ALPHA_THR) continue;
      if (cursorOnSprite(px, py, x, y, squishX, squishY, facing)) return true;
    }
  }
  return false;
}

function splatPoopOnKing(stain) {
  const width = BASE_W * Math.abs(squishX), height = BASE_H * Math.abs(squishY);
  let centerX = (stain.x + stain.size / 2 - x) / width;
  if (facing === -1) centerX = 1 - centerX;
  const centerY = (stain.y + stain.size / 2 - y) / height;
  kingPoopSplats.push({
    x: Math.max(0, Math.min(1, centerX)),
    y: Math.max(0, Math.min(1, centerY)),
    widthRatio: Math.min(0.62, stain.size * 1.25 / width),
    heightRatio: Math.min(0.62, stain.size * 1.25 / height),
    rotation: (Math.random() - 0.5) * 0.6,
    seed: Math.random() * 10000,
    opacity: 1,
  });
  startFoodBinAngryWithAudio(false);
  playSFXThen("splat.mp3", () => playSFXThen("king-oah.mp3",
    () => playSFX("piece-of-shit.mp3")));
}

function tickTelekinesisPoop() {
  let moved = false;
  poopStains = poopStains.filter(stain => {
    if (!stain.inFlight || telekinesisTarget?.stain === stain) return true;
    stain.rotation = (stain.rotation + stain.spin) % (Math.PI * 2);
    stain.vy += 0.42;
    stain.x += stain.vx;
    stain.y += stain.vy;
    stain.vx *= 0.985;
    stain.spin *= 0.995;
    moved = true;
    if (poopStainHitsKing(stain)) {
      splatPoopOnKing(stain);
      return false;
    }
    const halfExtent = poopStainHalfExtent(stain);
    const centerX = stain.x + stain.size / 2, centerY = stain.y + stain.size / 2;
    if (centerY + halfExtent >= deskH()) {
      stain.y = deskH() - halfExtent - stain.size / 2;
      stain.vy = -Math.abs(stain.vy) * 0.36;
      stain.vx *= 0.78;
      stain.spin = Math.max(-0.38, Math.min(0.38,
        stain.spin * 0.62 + stain.vx / stain.size * 0.45));
      if (Math.abs(stain.vy) < 1 && Math.abs(stain.vx) < 0.8 && Math.abs(stain.spin) < 0.012) {
        stain.inFlight = false;
        stain.vx = stain.vy = stain.spin = 0;
      }
    }
    if (centerX - halfExtent < 0 || centerX + halfExtent > deskW()) {
      stain.spin = Math.max(-0.38, Math.min(0.38,
        stain.spin * 0.7 + stain.vy / stain.size * 0.18));
      stain.vx *= -0.7;
      stain.x = Math.max(halfExtent, Math.min(deskW() - halfExtent, centerX)) - stain.size / 2;
    }
    if (centerY - halfExtent < 0) {
      stain.y = halfExtent - stain.size / 2;
      stain.vy = Math.abs(stain.vy) * 0.55;
    }
    return true;
  });
  if (moved) redrawPoopLayer();
}

function tickFoodBinAngry() {
  const t = foodBinAngryTick++;
  const wobble = Math.sin(t * 1.25);
  if (!shopRope) {
    x = Math.max(0, Math.min(deskW() - BASE_W, foodBinAngryX + 7 * wobble));
    y = Math.max(0, Math.min(deskH() - BASE_H, foodBinAngryY - Math.abs(wobble) * 5));
  }
  angle = 24 * wobble + 8 * Math.sin(t * 2.4);
  squishX = fatScale * (1 + 0.12 * Math.abs(wobble));
  squishY = fatScale * (1 - 0.16 * Math.abs(wobble));
  if (foodBinAngryTick >= FOOD_BIN_ANGRY_TICKS) {
    foodBinAngry = false;
    x = foodBinAngryX; y = foodBinAngryY;
    angle = 0;
    squishX = squishY = fatScale;
  }
}

function scrubOilAtCursor(cx, cy) {
  if (!shopOiled || !scrubPoopAtCursor._spongeMap || !kingAlphaMap) {
    if (!shopOiled) shopOilScrubTicks = 0;
    return false;
  }
  const left = Math.round(cx - SPONGE_SIZE / 2), top = Math.round(cy - SPONGE_SIZE / 2);
  const kingW = Math.max(1, Math.round(BASE_W * Math.abs(squishX)));
  const kingH = Math.max(1, Math.round(BASE_H * Math.abs(squishY)));
  const minX = Math.max(0, Math.ceil(x - left)), maxX = Math.min(SPONGE_SIZE, Math.floor(x + kingW - left));
  const minY = Math.max(0, Math.ceil(y - top)), maxY = Math.min(SPONGE_SIZE, Math.floor(y + kingH - top));
  if (minX >= maxX || minY >= maxY) return false;
  const spongeAlpha = scrubPoopAtCursor._spongeMap;
  for (let sy = minY; sy < maxY; sy++) {
    const kingY = top + sy - y;
    const srcY = Math.min(kingAlphaH - 1, Math.floor(kingY * kingAlphaH / kingH));
    for (let sx = minX; sx < maxX; sx++) {
      if (spongeAlpha[sy * SPONGE_SIZE + sx] <= SPONGE_ALPHA_THR) continue;
      let kingX = left + sx - x;
      if (facing === -1) kingX = kingW - 1 - kingX;
      const srcX = Math.min(kingAlphaW - 1, Math.floor(kingX * kingAlphaW / kingW));
      if (kingAlphaMap[srcY * kingAlphaW + srcX] > ALPHA_THRESHOLD) {
        shopOilScrubTicks++;
        if (shopOilScrubTicks >= SHOP_OIL_SCRUB_TICKS) {
          shopOiled = false;
          shopOilScrubTicks = 0;
        }
        return true;
      }
    }
  }
  return false;
}

function scrubBurnStainsAtCursor(cx, cy) {
  return scrubKingOverlayAtCursor(cx, cy, kingBurnStainData, kingBurnStainCtx);
}

function scrubBloodStainsAtCursor(cx, cy) {
  return scrubKingOverlayAtCursor(cx, cy, kingBloodStainData, kingBloodStainCtx);
}

function scrubKingOverlayAtCursor(cx, cy, stainData, stainContext) {
  if (!stainData || !stainContext || !scrubPoopAtCursor._spongeMap || !kingAlphaMap) return false;
  const left = Math.round(cx - SPONGE_SIZE / 2), top = Math.round(cy - SPONGE_SIZE / 2);
  const kingW = Math.max(1, Math.round(BASE_W * Math.abs(squishX)));
  const kingH = Math.max(1, Math.round(BASE_H * Math.abs(squishY)));
  const minX = Math.max(0, Math.ceil(x - left)), maxX = Math.min(SPONGE_SIZE, Math.floor(x + kingW - left));
  const minY = Math.max(0, Math.ceil(y - top)), maxY = Math.min(SPONGE_SIZE, Math.floor(y + kingH - top));
  if (minX >= maxX || minY >= maxY) return false;

  const spongeAlpha = scrubPoopAtCursor._spongeMap;
  const stainPixels = stainData.data;
  const scrubbedPixels = new Set();
  const stamp = spongeStampTick % SPONGE_STAMP_TICKS === 0;
  let changed = false;
  for (let sy = minY; sy < maxY; sy++) {
    const kingY = top + sy - y;
    const srcY = Math.min(kingAlphaH - 1, Math.max(0, Math.floor(kingY * kingAlphaH / kingH)));
    for (let sx = minX; sx < maxX; sx++) {
      if (spongeAlpha[sy * SPONGE_SIZE + sx] <= SPONGE_ALPHA_THR) continue;
      let kingX = left + sx - x;
      if (facing === -1) kingX = kingW - 1 - kingX;
      const srcX = Math.min(kingAlphaW - 1, Math.max(0, Math.floor(kingX * kingAlphaW / kingW)));
      const pixelIndex = srcY * kingAlphaW + srcX;
      if (scrubbedPixels.has(pixelIndex)) continue;
      scrubbedPixels.add(pixelIndex);
      const alphaIndex = pixelIndex * 4 + 3;
      const alpha = stainPixels[alphaIndex];
      if (alpha <= SPONGE_ALPHA_THR) continue;
      changed = true;
      if (stamp) stainPixels[alphaIndex] = Math.max(0, alpha - SPONGE_ALPHA_STEP * 4);
    }
  }

  if (changed && stamp) stainContext.putImageData(stainData, 0, 0);
  if (changed) spongeStampTick++;
  return changed;
}

function scrubKingPoopSplatsAtCursor(cx, cy) {
  if (!kingPoopSplats.length || !scrubPoopAtCursor._spongeMap || !kingAlphaMap) return false;
  const left = Math.round(cx - SPONGE_SIZE / 2), top = Math.round(cy - SPONGE_SIZE / 2);
  const kingW = Math.max(1, Math.round(BASE_W * Math.abs(squishX)));
  const kingH = Math.max(1, Math.round(BASE_H * Math.abs(squishY)));
  const minX = Math.max(0, Math.ceil(x - left)), maxX = Math.min(SPONGE_SIZE, Math.floor(x + kingW - left));
  const minY = Math.max(0, Math.ceil(y - top)), maxY = Math.min(SPONGE_SIZE, Math.floor(y + kingH - top));
  if (minX >= maxX || minY >= maxY) return false;

  const spongeAlpha = scrubPoopAtCursor._spongeMap;
  const stamp = spongeStampTick % SPONGE_STAMP_TICKS === 0;
  const touchedSplats = kingPoopSplats.filter(splat => {
    const cos = Math.cos(splat.rotation), sin = Math.sin(splat.rotation);
    const centerX = x + (facing === -1 ? 1 - splat.x : splat.x) * kingW;
    const centerY = y + splat.y * kingH;
    const halfWidth = kingW * splat.widthRatio * 0.58;
    const halfHeight = kingH * splat.heightRatio * 0.55;
    const boundX = Math.abs(cos) * halfWidth + Math.abs(sin) * halfHeight;
    const boundY = Math.abs(sin) * halfWidth + Math.abs(cos) * halfHeight;
    const splatMinX = Math.max(minX, Math.floor(centerX - boundX - left));
    const splatMaxX = Math.min(maxX, Math.ceil(centerX + boundX - left));
    const splatMinY = Math.max(minY, Math.floor(centerY - boundY - top));
    const splatMaxY = Math.min(maxY, Math.ceil(centerY + boundY - top));
    for (let sy = splatMinY; sy < splatMaxY; sy++) {
      for (let sx = splatMinX; sx < splatMaxX; sx++) {
        if (spongeAlpha[sy * SPONGE_SIZE + sx] <= SPONGE_ALPHA_THR) continue;
        const screenX = left + sx - x;
        const screenY = top + sy - y;
        const localX = Math.min(kingW - 1, Math.max(0,
          facing === -1 ? kingW - 1 - screenX : screenX)) / kingW;
        const localY = Math.min(kingH - 1, Math.max(0, screenY)) / kingH;
        const srcX = Math.min(kingAlphaW - 1, Math.floor(localX * kingAlphaW));
        const srcY = Math.min(kingAlphaH - 1, Math.floor(localY * kingAlphaH));
        if (kingAlphaMap[srcY * kingAlphaW + srcX] <= ALPHA_THRESHOLD) continue;
        const dx = localX - splat.x, dy = localY - splat.y;
        const rotatedX = dx * cos + dy * sin;
        const rotatedY = -dx * sin + dy * cos;
        if (Math.abs(rotatedX) <= splat.widthRatio * 0.58
            && Math.abs(rotatedY) <= splat.heightRatio * 0.55) return true;
      }
    }
    return false;
  });
  if (touchedSplats.length) {
    if (stamp) {
      touchedSplats.forEach(splat => {
        splat.opacity = Math.max(0, splat.opacity - 0.35);
      });
      kingPoopSplats = kingPoopSplats.filter(splat => splat.opacity > 0);
    }
    spongeStampTick++;
  }
  return touchedSplats.length > 0;
}

// ─── Eat sequence ─────────────────────────────────────────────────────────────
function startEatSequence() {
  eating = true; eatPhase = "run"; eatTick = 0; eatFoodDevour = 0;
  foodAlpha = 1.0; foodScale = 1.0;
  foodParticles = [];
  savedAnim2 = anim; savedVx2 = vx; savedVy2 = vy;
  stopVoice();
  playSFX("king-hoa.mp3");
  const kingW = BASE_W * fatScale;
  const kingH = BASE_H * fatScale;
  const foodCX = foodX + FOOD_DISPLAY_SIZE / 2;
  const kingCX = x + kingW / 2;
  if (kingCX < foodCX) { eatTargetX = foodX - kingW + 20; facing = 1; }
  else                  { eatTargetX = foodX + FOOD_DISPLAY_SIZE - 20; facing = -1; }
  eatTargetY = foodY + FOOD_DISPLAY_SIZE / 2 - kingH / 2;
  eatTargetX = Math.max(0, Math.min(deskW() - kingW, eatTargetX));
  eatTargetY = Math.max(0, Math.min(deskH() - kingH, eatTargetY));
}

function tickEatSequence() {
  const t = eatTick; eatTick++;

  if (eatPhase === "run") {
    if (t < 15) {
      angle = (t / 15) * 360 * (facing === 1 ? 1 : -1);
      squishX = squishY = fatScale; return;
    }
    angle = 0;
    const dx = eatTargetX - x, dy = eatTargetY - y;
    const dist = Math.hypot(dx, dy);
    if (dist > 6) {
      const ratio = 9 / dist;
      x += dx * ratio; y += dy * ratio;
      const rt = t - 15;
      squishX = (1 + 0.3 * Math.sin(rt * 0.7)) * fatScale;
      squishY = (1 - 0.3 * Math.sin(rt * 0.7)) * fatScale;
      angle = 10 * Math.sin(rt * 0.9);
    } else {
      x = eatTargetX; y = eatTargetY;
      squishX = squishY = fatScale; angle = 0;
      eatPhase = "eat"; eatTick = 0; eatFoodDevour = 0;
      playSFXThen("eating.mp3", onEatingDone);
    }
  } else if (eatPhase === "eat") {
    eatFoodDevour++;
    squishX = (1 + 0.25 * Math.sin(t * 1.1)) * fatScale;
    squishY = (1 - 0.25 * Math.sin(t * 1.1)) * fatScale;
    angle = 5 * Math.sin(t * 0.8);
    foodScale = Math.max(0, foodScale - 0.012);
    if (t % 6 === 0 && foodScale > 0.05) spawnFoodParticles(Math.max(2, Math.round(8 * foodScale)));
  } else if (eatPhase === "burp") {
    if (t < 30) {
      squishX = (1 + 0.4 * Math.sin(t * 0.5)) * fatScale;
      squishY = (1 - 0.2 * Math.sin(t * 0.5)) * fatScale;
      angle = 15 * Math.sin(t * 0.4);
    } else {
      squishX = squishY = fatScale; angle = 0;
      eating = false; foodPlaced = false; foodImg = null;
      anim = savedAnim2; vx = savedVx2; vy = savedVy2;
      pickNewBehaviour();
    }
  }
}

function onEatingDone() {
  foodScale = 0;
  const remaining = Math.max(5, Math.floor(25 * Math.max(0, foodScale)));
  spawnFoodParticles(remaining + 15);
  const pts = FOOD_FAT_POINTS[foodPath] || 5;
  fatPoints += pts;
  const ratio = Math.min(1, fatPoints / FAT_EXPLODE_THRESHOLD);
  fatScale = 1 + 0.8 * ratio;
  foodImg = null;
  eatPhase = "burp"; eatTick = 0;
  playSFXThen("burp.mp3", onBurpDone);
}

function onBurpDone() {
  if (shittingEnabled) defecationDueAt = Date.now() + 10000 + Math.random() * 20000, defecationPending = true;
  if (fatPoints >= FAT_EXPLODE_THRESHOLD && !explodeArmed) {
    explodeArmed = true;
    startExplodeSequence();
  }
}

// ─── Defecation ───────────────────────────────────────────────────────────────
function startDefecation() {
  defecating = true; defecationPending = false; defecationDueAt = null;
  defecationTick = 0;
  defSavedAnim = anim; defSavedVx = vx; defSavedVy = vy; defSavedFacing = facing;
  stopVoice();
  return true;
}

function tickDefecation() {
  const t = defecationTick; defecationTick++;
  if (t === 0 || t === DEFECATION_OAH_INTERVAL || t === DEFECATION_OAH_INTERVAL * 2) playSFX("king-oah.mp3");
  const squat = 0.5 + 0.5 * Math.sin(t * 0.35);
  squishX = (1 + 0.16 * squat) * fatScale;
  squishY = (1 - 0.28 * squat) * fatScale;
  angle = facing * (7 + 5 * Math.sin(t * 0.22));
  if (t >= DEFECATION_TICKS) {
    squishX = squishY = fatScale; angle = 0;
    spawnPoopStain();
    playSFX("shit.mp3");
    defecating = false;
    anim = defSavedAnim; vx = defSavedVx; vy = defSavedVy; facing = defSavedFacing;
  }
}

// ─── Explode sequence ─────────────────────────────────────────────────────────
function startExplodeSequence() {
  if (!explodeArmed || exploding) return;
  exploding = true; explodeTick = 0;
  explodeHidden = false; explodeWalkIn = false; explodeRecovery = false;
  shopOiled = false;
  if (shopRope) removeShopItem(shopRope);
  eating = false; hitActive = false; hitRecovering = false;
  tickleActive = false; tickleRecovery = false;
}

function tickExplode() {
  const t = explodeTick; explodeTick++;
  if (t === 0) playSFX("king-oah.mp3");

  if (t < EXPL_SWELL_END) {
    squishX = squishY = fatScale; angle = 0;
  } else if (t < EXPL_BOOM_TICK) {
    const st = t - EXPL_SWELL_END;
    const dur = EXPL_BOOM_TICK - EXPL_SWELL_END;
    const swell = fatScale + 0.6 * (st / dur);
    squishX = swell + 0.35 * Math.sin(st * 1.1);
    squishY = swell - 0.35 * Math.sin(st * 1.1);
    angle   = 25 * Math.sin(st * 0.9);
    x += 8 * Math.sin(st * 2.7); y += 6 * Math.sin(st * 2.1);
    x = Math.max(0, Math.min(deskW() - BASE_W * squishX, x));
    y = Math.max(0, Math.min(deskH() - BASE_H * squishY, y));
  } else if (t === EXPL_BOOM_TICK) {
    playSFX("explode.mp3");
    spawnKingExplosionParticles();
    spawnBloodExplosion();
    dieAlpha = 0; squishX = squishY = 0.01; angle = 0;
    explodeHidden = true; explodeHideT = 0;
    fatPoints = 0; fatScale = 1.0; explodeArmed = false;
  } else if (explodeHidden) {
    explodeHideT++;
    if (explodeHideT >= EXPLODE_HIDE_TICKS) {
      clearKingImpactStains();
      explodeHidden = false; explodeWalkIn = true; explodeWalkTick = 0;
      explodeWalkSide = Math.random() < 0.5 ? 1 : -1;
      x = explodeWalkSide === 1 ? -BASE_W - 20 : deskW() + 20;
      facing = explodeWalkSide;
      y = deskH() - BASE_H - 10;
      dieAlpha = 1; squishX = squishY = 1; angle = 0;
    }
  } else if (explodeWalkIn) {
    explodeWalkTick++;
    const WSPD = 4;
    if (explodeWalkSide === 1) { x += WSPD; if (x >= 40) { x = 40; finishExplodeWalkin(); } }
    else                       { x -= WSPD; if (x <= deskW() - BASE_W - 40) { x = deskW() - BASE_W - 40; finishExplodeWalkin(); } }
    squishX = (1 + 0.1 * Math.sin(explodeWalkTick * 0.55)) * fatScale;
    squishY = (1 - 0.1 * Math.sin(explodeWalkTick * 0.55)) * fatScale;
  } else if (explodeRecovery) {
    explodeRecoverT++;
    const p = explodeRecoverT / 60;
    if (p < 0.35) { const lp = p / 0.35; angle = 25 * Math.sin(lp * Math.PI * 4) * (1 - lp * 0.5); squishX = (1 + 0.28 * Math.sin(lp * Math.PI * 5)) * fatScale; squishY = (1 - 0.2 * Math.sin(lp * Math.PI * 5)) * fatScale; }
    else if (p < 0.7) { const lp = (p - 0.35) / 0.35; const sc = 1 + 0.2 * Math.sin(lp * Math.PI); squishX = sc * fatScale; squishY = (2 - sc) * fatScale; angle = 12 * Math.sin(lp * Math.PI * 3); }
    else { const lp = (p - 0.7) / 0.3; const d2 = (1 - lp) ** 2; angle = 10 * Math.sin(lp * Math.PI * 2) * d2; squishX = (1 + 0.08 * Math.cos(lp * Math.PI * 3) * d2) * fatScale; squishY = (1 - 0.08 * Math.cos(lp * Math.PI * 3) * d2) * fatScale; }
    if (explodeRecoverT >= 60) { angle = 0; squishX = squishY = fatScale; explodeRecovery = false; exploding = false; pickNewBehaviour(); }
  }
}

function finishExplodeWalkin() {
  explodeWalkIn = false; explodeRecovery = true; explodeRecoverT = 0;
  playSFX("piece-of-shit.mp3");
}

// ─── Hit mode ─────────────────────────────────────────────────────────────────
function triggerHit(dvx2, dvy2, speed, playHitSound = true, launchSpeedOverride = null) {
  if (dying) return;
  stopVoice();
  const magnitude = Math.min(speed, 80) / 80;
  const fatRes = 1.0 / (0.4 + 0.6 * fatScale);
  const launchSpeed = launchSpeedOverride ?? (8 + magnitude * 22) * fatRes;
  const norm = speed || 1;
  const nvx = (dvx2 / norm) * launchSpeed;
  const nvy = (dvy2 / norm) * launchSpeed;
  const nav = (magnitude * 18 * fatRes) * (Math.random() < 0.5 ? 1 : -1);

  if (hitActive) {
    hitVx = hitVx * 0.5 + nvx; hitVy = hitVy * 0.5 + nvy; hitAngularV = nav;
    hitLaunchSpeed = Math.max(hitLaunchSpeed, Math.hypot(hitVx, hitVy));
    if (hitSoundCooldown <= 0) { comboScore++; comboVisible = true; showCombo(); }
  } else if (hitRecovering) {
    hitRecovering = false; hitActive = true; hitTick = 0;
    hitFlightOahHandled = false;
    hitVx = nvx; hitVy = nvy; hitAngularV = nav;
    hitLaunchSpeed = Math.hypot(hitVx, hitVy);
    comboScore = 0; comboVisible = false; comboAirborne = true; hideCombo();
  } else {
    hitActive = true; hitTick = 0;
    hitFlightOahHandled = false;
    hitVx = nvx; hitVy = nvy; hitAngularV = nav;
    hitLaunchSpeed = Math.hypot(hitVx, hitVy);
    savedAnim = anim; savedVxS = vx; savedVyS = vy;
    comboScore = 0; comboVisible = false; comboAirborne = true; hideCombo();
  }
  if (hitSoundCooldown <= 0) {
    if (playHitSound) playSFX("hit.mp3");
    hitSoundCooldown = HIT_SOUND_COOLDOWN;
  }
  if (ohSoundCooldown <= 0) {
    hitFlightOahHandled = true;
    hitOahTimeout = setTimeout(() => {
      hitOahTimeout = null;
      playOverlappingSFX("king-oah.mp3");
    }, 200);
    ohSoundCooldown = OH_SOUND_COOLDOWN;
  }
}

function tickHitFlight() {
  const t = hitTick;
  hitTick++;
  if (hitSoundCooldown > 0) hitSoundCooldown--;
  if (ohSoundCooldown > 0)  ohSoundCooldown--;
  if (borderSlamSoundCooldown > 0) borderSlamSoundCooldown--;
  const fatT = (fatScale - 1) / 0.8;
  const GRAVITY = 0.7 + 0.35 * fatT;
  const BOUNCE  = 0.45 - 0.15 * fatT;
  const FRICTION = 0.85;
  const MAX_TICKS = 240;
  hitVy += GRAVITY;
  x += hitVx; y += hitVy;
  angle = (angle + hitAngularV) % 360;
  const effH = BASE_H * Math.abs(squishY);
  const effW = BASE_W * Math.abs(squishX);
  let hardBorderImpact = false;
  const recordBorderImpact = (side, impactSpeed) => {
    if (hitLaunchSpeed < BORDER_SLAM_LAUNCH_MIN || impactSpeed < BORDER_SLAM_IMPACT_MIN) return;
    addKingBorderImpactStains(side, impactSpeed);
    hardBorderImpact = true;
  };
  if (y + effH >= deskH()) {
    recordBorderImpact("bottom", Math.abs(hitVy));
    y = deskH() - effH;
    hitVy = -Math.abs(hitVy) * BOUNCE; hitVx *= FRICTION; hitAngularV *= FRICTION;
    squishX = 1.6 * fatScale; squishY = 0.4 * fatScale;
  } else {
    squishX += (fatScale - squishX) * 0.15;
    squishY += (fatScale - squishY) * 0.15;
  }
  if (x < 0) {
    recordBorderImpact("left", Math.abs(hitVx));
    x = 0; hitVx = Math.abs(hitVx) * BOUNCE;
  }
  if (x + effW > deskW()) {
    recordBorderImpact("right", Math.abs(hitVx));
    x = deskW() - effW; hitVx = -Math.abs(hitVx) * BOUNCE;
  }
  if (y < 0) {
    recordBorderImpact("top", Math.abs(hitVy));
    y = 0; hitVy = Math.abs(hitVy) * BOUNCE;
  }
  if (hardBorderImpact && borderSlamSoundCooldown <= 0) {
    if (!hitFlightOahHandled) {
      playOverlappingSFX("king-oah.mp3");
      hitFlightOahHandled = true;
    }
    borderSlamSoundCooldown = 18;
  }
  const total = Math.hypot(hitVx, hitVy);
  const grounded = (y + effH >= deskH() - 2);
  if (grounded && (total < 1.5 && Math.abs(hitAngularV) < 1 || t >= MAX_TICKS)) endHitFlight();
}

function endHitFlight() {
  hitActive = false; hitRecovering = true; hitRecoverTick = 0;
  hitLaunchSpeed = 0;
  squishX = squishY = fatScale; angle = 0; hitVx = hitVy = hitAngularV = 0;
  fistCursorVx = fistCursorVy = 0;
  let recoveryAudio;
  recoveryAudio = playSFX("piece-of-shit.mp3",
    () => hitRecoveryVoiceAudio === recoveryAudio);
  hitRecoveryVoiceAudio = recoveryAudio;
  recoveryAudio?.addEventListener("ended", () => {
    if (hitRecoveryVoiceAudio === recoveryAudio) hitRecoveryVoiceAudio = null;
  }, {once: true});
  if (shopRope && shopRope.anchor !== null) clearHitCombo();
  else if (comboScore > 0) { comboLocked = comboScore; comboVisible = false; showCombo(true); }
  else { comboVisible = comboAirborne = false; hideCombo(); }
  comboScore = 0; comboAirborne = false;
}

function tickHitRecovery() {
  const t = hitRecoverTick; hitRecoverTick++;
  const p = t / HIT_RECOVER_TICKS;
  if (p < 0.25) { const lp = p / 0.25; angle = 18 * Math.sin(lp * Math.PI * 5) * (1 - lp); squishX = (1 + 0.3 * Math.sin(lp * Math.PI * 6)) * fatScale; squishY = (1 - 0.2 * Math.sin(lp * Math.PI * 6)) * fatScale; }
  else if (p < 0.65) { const lp = (p - 0.25) / 0.4; const sc = 1 + 0.35 * Math.sin(lp * Math.PI); squishX = (sc + 0.12 * Math.sin(lp * Math.PI * 7)) * fatScale; squishY = (sc - 0.08 * Math.sin(lp * Math.PI * 7)) * fatScale; angle = 20 * Math.sin(lp * Math.PI * 4); }
  else { const lp = (p - 0.65) / 0.35; const d = (1 - lp) ** 2; angle = 15 * Math.sin(lp * Math.PI * 3) * d; squishX = (1 + 0.1 * Math.cos(lp * Math.PI * 4) * d) * fatScale; squishY = (1 - 0.1 * Math.cos(lp * Math.PI * 4) * d) * fatScale; }
  if (t >= HIT_RECOVER_TICKS) {
    angle = 0; squishX = squishY = fatScale; hitRecovering = false;
    anim = savedAnim; vx = savedVxS; vy = savedVyS; pickNewBehaviour();
  }
}

// ─── Tickle ───────────────────────────────────────────────────────────────────
function startTickle() {
  tickleActive = true; tickleRecovery = false; tickleTick = 0;
  savedAnimTickle = anim; savedVxTickle = vx; savedVyTickle = vy;
  stopVoice(); playOverlappingSFX("king-oah.mp3");
}
function stopTickle() {
  tickleActive = false; tickleRecovery = true; tickleRecoveryT = 0;
  cursorReversals = 0; cursorVxPrev = 0;
}
function tickTickle() {
  const t = tickleTick; tickleTick++;
  reversalDecay--;
  if (reversalDecay <= 0) cursorReversals = Math.max(0, cursorReversals - 1);
  if (cursorReversals < 2 && t > 10) { stopTickle(); return; }
  if (t % 18 === 0) playOverlappingSFX("king-oah.mp3");
  const ph = t * 0.55;
  const leanAmp = 22 + 10 * Math.sin(t * 0.08);
  const sqF = 0.28 + 0.1 * Math.abs(Math.sin(t * 0.06));
  angle   = leanAmp * Math.sin(ph);
  squishX = (1 + sqF * Math.cos(ph * 1.3)) * fatScale;
  squishY = (1 - sqF * Math.cos(ph * 1.3)) * fatScale;
  x += 5 * Math.sin(t * 1.7); y += 3 * Math.sin(t * 2.1 + 1);
  x = Math.max(0, Math.min(deskW() - BASE_W, x));
  y = Math.max(0, Math.min(deskH() - BASE_H, y));
}
function tickTickleRecovery() {
  const t = tickleRecoveryT; tickleRecoveryT++;
  const RECOV = 40;
  if (t >= RECOV) { angle = 0; squishX = squishY = fatScale; tickleRecovery = false; anim = savedAnimTickle; vx = savedVxTickle; vy = savedVyTickle; return; }
  const p = t / RECOV; const damp = (1 - p) ** 2;
  angle   = 18 * Math.sin(t * 0.45) * damp;
  squishX = (1 + 0.18 * Math.cos(t * 0.55) * damp) * fatScale;
  squishY = (1 - 0.18 * Math.cos(t * 0.55) * damp) * fatScale;
}

// ─── Death ────────────────────────────────────────────────────────────────────
function tickDeath() {
  const d = dieTick; dieTick++;
  if (d === 0) playSFX("king-oah.mp3");
  if (d < 20) {
    squishX = 1 + 0.55 * Math.sin(d * 1.9); squishY = 1 - 0.55 * Math.sin(d * 1.9);
    angle = 30 * Math.sin(d * 1.4); dieAlpha = 1;
    x += 9 * Math.sin(d * 2.3); y += 6 * Math.sin(d * 1.8);
  } else if (d < 50) {
    const p = (d - 20) / 30;
    squishX = squishY = 1 - 0.85 * p; angle = (d * 18) % 360; dieAlpha = 1 - 0.5 * p;
  } else if (d < 80) {
    const p = (d - 50) / 30;
    squishX = squishY = Math.max(0.01, 0.15 - 0.13 * p);
    angle = (d * 22) % 360; dieAlpha = Math.max(0, 0.5 - 0.5 * p);
  } else {
    squishX = squishY = 0.01; dieAlpha = 0;
    dying = false; visible = false;
    if (quitAfterDeath && !deathNavigationRequested) {
      deathNavigationRequested = true;
      window.location.href = "../index.html";
    }
  }
}

// ─── Fist cursor / hit detection ─────────────────────────────────────────────
function updateFist(cx, cy, hitDetect) {
  const fistEl  = document.getElementById("fistCursor");
  if (isCursorOverButtons(cx, cy)) {
    fistEl.style.display = "none";
    fistPrevX = fistPrevY = -9999; fistCursorVx = fistCursorVy = 0;
    return;
  }
  fistEl.style.display = "block";
  fistEl.style.left = cx + "px"; fistEl.style.top = cy + "px";
  const kingCX = x + BASE_W / 2, kingCY = y + BASE_H / 2;
  const dx = kingCX - cx, dy2 = kingCY - cy;
  if (Math.abs(dx) > 0.1 || Math.abs(dy2) > 0.1) {
    fistAngle = Math.atan2(dy2, dx) * 180 / Math.PI + 90;
    fistEl.style.transform = `translate(-50%,-50%) rotate(${fistAngle}deg)`;
  }
  if (hitDetect && fistPrevX !== -9999) {
    const dvx2 = cx - fistPrevX, dvy2 = cy - fistPrevY;
    const alpha = 0.5;
    fistCursorVx = alpha * dvx2 + (1 - alpha) * fistCursorVx;
    fistCursorVy = alpha * dvy2 + (1 - alpha) * fistCursorVy;
    const speed = Math.hypot(fistCursorVx, fistCursorVy);
    if (speed >= HIT_SWIPE_SPEED && cursorOnSprite(cx, cy, x, y, squishX, squishY, facing)) {
      triggerHit(fistCursorVx, fistCursorVy, speed);
    }
  }
  fistPrevX = cx; fistPrevY = cy;
}

function isCursorOverButtons(cx, cy) {
  const desktopR = desktop.getBoundingClientRect();
  for (const id of ["hitBtn", "spongeBtn", "telekinesisBtn", "shopBtn", "startMenu", "taskbarStart", "ctxMenu"]) {
    const element = document.getElementById(id);
    if (id === "startMenu" && !element.classList.contains("open")) continue;
    if (!element.getClientRects().length) continue;
    const rect = element.getBoundingClientRect();
    const left = rect.left - desktopR.left, top = rect.top - desktopR.top;
    if (cx >= left && cx <= left + rect.width && cy >= top && cy <= top + rect.height) return true;
  }
  return false;
}

function isPointerOverMenu(clientX, clientY) {
  const startMenu = document.getElementById("startMenu");
  if (startMenu.classList.contains("open")) {
    const rect = startMenu.getBoundingClientRect();
    if (clientX >= rect.left && clientX <= rect.right
        && clientY >= rect.top && clientY <= rect.bottom) return true;
  }
  const contextMenu = document.getElementById("ctxMenu");
  if (contextMenu.style.display !== "none") {
    const rect = contextMenu.getBoundingClientRect();
    if (clientX >= rect.left && clientX <= rect.right
        && clientY >= rect.top && clientY <= rect.bottom) return true;
  }
  return false;
}

// ─── Combo score display ──────────────────────────────────────────────────────
function showCombo(locked) {
  const el = document.getElementById("comboScore");
  const numEl = document.getElementById("comboScoreNum");
  const labelEl = document.getElementById("comboLabel");
  el.style.display = "block";
  el.classList.toggle("live", !locked);
  el.classList.toggle("locked", Boolean(locked));
  labelEl.textContent = locked ? "FINAL COMBO" : "COMBO HIT!";
  numEl.textContent = locked ? comboLocked : comboScore;
}
function hideCombo() {
  const el = document.getElementById("comboScore");
  el.style.display = "none";
  el.classList.remove("live", "locked");
}

// ─── Food drawing ─────────────────────────────────────────────────────────────
function drawFood() {
  fctx.clearRect(0, 0, foodC.width, foodC.height);
  if (!foodImg || !foodImg.complete || !foodImg.naturalWidth
      || (!foodDragging && !foodPlaced && !eating)) return;
  const t = eatFoodDevour;
  fctx.save();
  fctx.globalAlpha = foodAlpha;
  if (eating && eatPhase === "eat") {
    const wobbleSX = 1 + 0.18 * Math.sin(t * 0.8);
    const wobbleSY = 1 - 0.18 * Math.sin(t * 0.8);
    const ang = 15 * Math.sin(t * 0.6);
    const sc = foodScale;
    const cx2 = foodX + FOOD_DISPLAY_SIZE / 2;
    const cy2 = foodY + FOOD_DISPLAY_SIZE / 2;
    fctx.translate(cx2, cy2);
    fctx.rotate(ang * Math.PI / 180);
    fctx.scale(wobbleSX * sc, wobbleSY * sc);
    fctx.drawImage(foodImg, -FOOD_DISPLAY_SIZE / 2, -FOOD_DISPLAY_SIZE / 2, FOOD_DISPLAY_SIZE, FOOD_DISPLAY_SIZE);
  } else if (foodDragging) {
    fctx.drawImage(foodImg, foodDragX, foodDragY, FOOD_DISPLAY_SIZE, FOOD_DISPLAY_SIZE);
  } else {
    fctx.drawImage(foodImg, foodX, foodY, FOOD_DISPLAY_SIZE, FOOD_DISPLAY_SIZE);
  }
  fctx.restore();
}

// ─── Main loop ────────────────────────────────────────────────────────────────
let lastTick = 0;
function mainLoop(ts) {
  if (ts - lastTick < TICK_MS * 0.8) { requestAnimationFrame(mainLoop); return; }
  lastTick = ts;

  if (thoughtActive && !canShowThought()) finishThought();
  if (dying) {
    tickDeath(); drawKing(); drawFood(); drawParticles(); drawShopLayer();
    requestAnimationFrame(mainLoop); return;
  }
  tick++;

  if (telekinesisKingUnavailable()) cancelTelekinesisKingGrab();
  moveTelekinesisTarget();
  tickTelekinesisPoop();
  tickShopItems();
  if (telekinesisKingUnavailable()) cancelTelekinesisKingGrab();
  // Particles every frame
  if (foodParticles.length || bloodDrops.length || bloodSplatters.length
      || ashParticles.length || ashPiles.length) tickParticles();
  drawParticles();
  drawShopLayer();

  if (shopBurning) {
    tickShopBurning(); drawKing(); drawFood(); drawShopLayer();
    requestAnimationFrame(mainLoop); return;
  }

  if (shopDisintegrating) {
    tickShopDisintegration(); drawKing(); drawFood(); drawShopLayer();
    requestAnimationFrame(mainLoop); return;
  }

  // Explode
  if (exploding) { tickExplode(); drawKing(); drawFood(); drawShopLayer(); requestAnimationFrame(mainLoop); return; }

  if (foodBinAngry) {
    tickFoodBinAngry(); drawKing(); drawFood(); drawShopLayer();
    requestAnimationFrame(mainLoop); return;
  }

  if (telekinesisTarget?.type === "king") {
    drawKing(); drawFood(); drawShopLayer();
    requestAnimationFrame(mainLoop); return;
  }

  // Hit flight
  if (hitActive) { tickHitFlight(); if (shopRope) constrainShopRope(); drawKing(); drawFood(); drawShopLayer(); requestAnimationFrame(mainLoop); return; }
  if (hitRecovering) { tickHitRecovery(); if (shopRope) constrainShopRope(); drawKing(); drawFood(); drawShopLayer(); requestAnimationFrame(mainLoop); return; }

  if (shopRope) { tickShopRope(); drawKing(); drawFood(); drawShopLayer(); requestAnimationFrame(mainLoop); return; }

  // Eating
  if (eating) { tickEatSequence(); drawKing(); drawFood(); drawShopLayer(); requestAnimationFrame(mainLoop); return; }

  // Defecation
  if (!defecating && defecationPending && defecationDueAt && Date.now() >= defecationDueAt
      && telekinesisTarget?.type !== "king"
      && !hitMode && !hitActive && !hitRecovering && !exploding && !tickleActive && !tickleRecovery) {
    startDefecation();
  }
  if (defecating) { tickDefecation(); drawKing(); drawFood(); drawShopLayer(); requestAnimationFrame(mainLoop); return; }

  // Tickle
  if (!hitMode && !spongeMode) {
    if (tickleActive)   { tickTickle();         drawKing(); drawFood(); drawShopLayer(); requestAnimationFrame(mainLoop); return; }
    if (tickleRecovery) { tickTickleRecovery();  drawKing(); drawFood(); drawShopLayer(); requestAnimationFrame(mainLoop); return; }
  }

  if (thoughtActive) {
    tickThought();
    if (thoughtActive) {
      drawKing(); drawFood(); drawShopLayer();
      requestAnimationFrame(mainLoop); return;
    }
  }
  if (canShowThought()) {
    if (thoughtCooldown > 0) thoughtCooldown--;
    else {
      startThought();
      tickThought();
      drawKing(); drawFood(); drawShopLayer();
      requestAnimationFrame(mainLoop); return;
    }
  }

  // Normal behaviour
  animTimer--;
  if (animTimer <= 0) pickNewBehaviour();

  voiceCounter--;
  if (voiceCounter <= 0) {
    voiceCounter = VOICE_CHECK_EVERY + Math.round((Math.random() - 0.5) * 120);
    maybeSpeak();
  }

  updateAnimation();
  if (fatScale !== 1) { squishX *= fatScale; squishY *= fatScale; }
  move();
  drawKing();
  drawFood();
  drawShopLayer();

  requestAnimationFrame(mainLoop);
}

// ─── Input handling ───────────────────────────────────────────────────────────
let globalMouseX = 0, globalMouseY = 0;

document.addEventListener("pointerdown", e => {
  if (e.button !== 0) return;
  if (e.target instanceof Element && e.target.closest("#startMenu, #taskbarStart, #ctxMenu")) return;
  const r = desktop.getBoundingClientRect();
  const mx = e.clientX - r.left, my = e.clientY - r.top;
  if (telekinesisMode) {
    e.preventDefault();
    e.stopPropagation();
    rememberTelekinesisPointer(mx, my);
    if (telekinesisTarget) releaseTelekinesisTarget();
    else grabTelekinesisTarget(mx, my);
    return;
  }
  const item = shopItemAt(mx, my);
  if (!item) return;
  e.preventDefault();
  e.stopPropagation();
  globalMouseX = mx; globalMouseY = my;
  beginShopItemPointer(item, mx, my);
  if (e.target.setPointerCapture) e.target.setPointerCapture(e.pointerId);
}, true);

window.addEventListener("pointerup", e => {
  if (e.button !== 0) return;
  const r = desktop.getBoundingClientRect();
  const mx = e.clientX - r.left, my = e.clientY - r.top;
  globalMouseX = mx; globalMouseY = my;
  releaseShopPointer(mx, my);
});

window.addEventListener("pointermove", e => {
  const r = desktop.getBoundingClientRect();
  globalMouseX = e.clientX - r.left;
  globalMouseY = e.clientY - r.top;
  if (telekinesisMode) {
    rememberTelekinesisPointer(globalMouseX, globalMouseY);
    const cursor = document.getElementById("telekinesisCursor");
    cursor.style.left = e.clientX + "px";
    cursor.style.top = e.clientY + "px";
  }
});

window.addEventListener("wheel", e => {
  if (!telekinesisMode || !telekinesisTarget) return;
  e.preventDefault();
  const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? deskH() : 1);
  const rotationStep = Math.max(-0.35, Math.min(0.35, delta * 0.0015));
  if (!rotationStep) return;

  if (telekinesisTarget.type === "shop") {
    const item = telekinesisTarget.item;
    item.rotation = (item.rotation + rotationStep) % (Math.PI * 2);
    item.spin = Math.max(-0.38, Math.min(0.38, item.spin + rotationStep * 0.04));
  } else if (telekinesisTarget.type === "poop") {
    const stain = telekinesisTarget.stain;
    stain.rotation = (stain.rotation + rotationStep) % (Math.PI * 2);
    stain.spin = Math.max(-0.38, Math.min(0.38, stain.spin + rotationStep * 0.04));
  } else {
    angle = (angle + rotationStep * 180 / Math.PI) % 360;
    if (telekinesisSavedKingMotion) telekinesisSavedKingMotion.angle = angle;
  }
}, {passive: false});

window.addEventListener("mousemove", e => {
  const r = desktop.getBoundingClientRect();
  const mx = e.clientX - r.left, my = e.clientY - r.top;
  const overMenu = isPointerOverMenu(e.clientX, e.clientY);
  globalMouseX = mx; globalMouseY = my;

  // Food drag
  if (foodDragging) {
    foodDragX = mx - FOOD_DISPLAY_SIZE / 2;
    foodDragY = my - FOOD_DISPLAY_SIZE / 2;
  }

  // Hit mode fist
  if (hitMode) {
    updateFist(mx, my, true);
    const fi = document.getElementById("fistCursor");
    fi.style.left = e.clientX + "px";
    fi.style.top = e.clientY + "px";
    desktop.style.cursor = "none";
  }

  // Sponge
  if (spongeMode) {
    const spEl = document.getElementById("spongeCursor");
    spEl.style.left = e.clientX + "px"; spEl.style.top = e.clientY + "px";
    if (spongePrevX !== null) {
      const moved = Math.hypot(mx - spongePrevX, my - spongePrevY) >= 2;
      const poopScrubbed = moved && !overMenu && scrubPoopAtCursor(mx, my);
      const oilScrubbed = moved && !overMenu && scrubOilAtCursor(mx, my);
      const burnScrubbed = moved && !overMenu && scrubBurnStainsAtCursor(mx, my);
      const bloodScrubbed = moved && !overMenu && scrubBloodStainsAtCursor(mx, my);
      const kingPoopScrubbed = moved && !overMenu && scrubKingPoopSplatsAtCursor(mx, my);
      if (poopScrubbed || oilScrubbed || burnScrubbed || bloodScrubbed || kingPoopScrubbed) startSpongeAudio();
      else stopSpongeAudio();
    }
    spongePrevX = mx; spongePrevY = my;
    desktop.style.cursor = "none";
  }

  // Tickle only from direct cursor rubbing, not while carrying food or shop items.
  const manipulatingShopItem = Boolean(shopRope) || shopItems.some(item => item.state === "held");
  if (telekinesisMode) desktop.style.cursor = "none";
  if (!overMenu && !hitMode && !spongeMode && !telekinesisMode && !eating && !dying && !foodDragging && !manipulatingShopItem) {
    if (cursorOnSprite(mx, my, x, y, squishX, squishY, facing)) {
      if (lastCursorX !== -9999) {
        const dvx2 = mx - lastCursorX, dvy = my - lastCursorY;
        const speed = Math.hypot(dvx2, dvy);
        if (speed >= TICKLE_MIN_SPEED) {
          if (cursorVxPrev !== 0 && Math.sign(dvx2) !== Math.sign(cursorVxPrev)) {
            cursorReversals = Math.min(cursorReversals + 1, TICKLE_REV_NEEDED + 3);
            reversalDecay = TICKLE_STOP_TICKS;
          }
          cursorVxPrev = dvx2;
        }
      }
      if (cursorReversals >= TICKLE_REV_NEEDED && !tickleActive && !tickleRecovery) startTickle();
    }
    lastCursorX = mx; lastCursorY = my;
  } else if (overMenu || foodDragging || manipulatingShopItem || telekinesisMode) {
    lastCursorX = lastCursorY = -9999;
    cursorVxPrev = cursorReversals = reversalDecay = 0;
  }
});

window.addEventListener("click", e => {
  if (e.target instanceof Element && e.target.closest("#startMenu, #taskbarStart, #ctxMenu")) return;
  const r = desktop.getBoundingClientRect();
  const mx = e.clientX - r.left, my = e.clientY - r.top;
  if (shopItemAt(mx, my)) return;

  // Place food
  if (foodDragging && !defecating) {
    const fx = mx - FOOD_DISPLAY_SIZE / 2, fy = my - FOOD_DISPLAY_SIZE / 2;
    const kingR = [x, y, BASE_W * Math.abs(squishX), BASE_H * Math.abs(squishY)];
    const foodR = [fx, fy, FOOD_DISPLAY_SIZE, FOOD_DISPLAY_SIZE];
    if (foodOverlapsRecycleBin(fx, fy)) {
      foodDragging = false;
      foodPlaced = false;
      foodImg = null;
      desktop.style.cursor = "";
      startFoodBinAngry();
    } else if (!rectsOverlap(kingR, foodR)) {
      foodDragging = false; foodPlaced = true;
      foodX = fx; foodY = fy; foodAlpha = 1; foodScale = 1;
      desktop.style.cursor = "";
      startEatSequence();
    }
    return;
  }

  // Click King (speak)
  if (!hitMode && !spongeMode && !telekinesisMode && !foodDragging) {
    if (cursorOnSprite(mx, my, x, y, squishX, squishY, facing) && VOICE_LINES.length) {
      playVoice(VOICE_LINES[Math.floor(Math.random() * VOICE_LINES.length)]);
    }
  }
});

desktop.addEventListener("contextmenu", e => {
  e.preventDefault();
  const r = desktop.getBoundingClientRect();
  const mx = e.clientX - r.left, my = e.clientY - r.top;
  const item = shopItemAt(mx, my);
  let handled = Boolean(item);
  if (item?.kind === "bomb") {
    item.fuse = true;
    item.fuseTicks = 180;
    handled = true;
  }
  if (shopRope && shopRope.anchor === null) {
    anchorShopRope(shopRope, mx, my);
    handled = true;
  }
  if (handled) {
    document.getElementById("ctxMenu").style.display = "none";
    return;
  }
  const menu = document.getElementById("ctxMenu");
  menu.style.left = e.clientX + "px"; menu.style.top = e.clientY + "px";
  menu.style.display = "block";
  syncShittingMenuLabels();
});

document.addEventListener("click", e => {
  if (e.target instanceof Element && !e.target.closest("#ctxMenu")) {
    document.getElementById("ctxMenu").style.display = "none";
  }
});

// Dinner machine click
document.getElementById("dinnerMachine").addEventListener("click", e => {
  if (foodDragging || telekinesisMode) return;
  e.stopPropagation();
  if (foodPlaced || eating) return;
  if (!FOOD_IMAGES.length) return;
  const fname = FOOD_IMAGES[Math.floor(Math.random() * FOOD_IMAGES.length)];
  foodPath = fname;
  foodImg = loadImg(fname);
  foodDragging = true;
  const r = desktop.getBoundingClientRect();
  globalMouseX = e.clientX - r.left;
  globalMouseY = e.clientY - r.top;
  foodDragX = globalMouseX - FOOD_DISPLAY_SIZE / 2;
  foodDragY = globalMouseY - FOOD_DISPLAY_SIZE / 2;
  desktop.style.cursor = "none";
});

// Hit mode button
document.getElementById("hitBtn").addEventListener("click", toggleHitMode);
document.getElementById("shopBtn").addEventListener("click", spawnShopItem);
document.getElementById("taskbarStart").addEventListener("click", () => {
  setStartMenuOpen(!document.getElementById("startMenu").classList.contains("open"));
});
document.getElementById("startMenu").addEventListener("click", e => {
  if (e.target instanceof Element && e.target.closest("button")) setStartMenuOpen(false);
});

document.addEventListener("keydown", e => {
  if (e.code === "Escape") {
    setStartMenuOpen(false);
    document.getElementById("ctxMenu").style.display = "none";
  }
  if (e.code === "Space" && shopRope) {
    e.preventDefault();
    releaseShopRope(shopRope);
  }
  if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
  const target = e.target;
  if (target instanceof HTMLElement
      && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
  const shortcut = ({
    Digit1: "1", Numpad1: "1",
    Digit2: "2", Numpad2: "2",
    Digit3: "3", Numpad3: "3",
    Digit4: "4", Numpad4: "4",
  })[e.code];
  if (!shortcut) return;
  e.preventDefault();
  if (shortcut === "1") toggleHitMode();
  else if (shortcut === "2") toggleSponge();
  else if (shortcut === "3") toggleTelekinesis();
  else spawnShopItem();
});

function toggleHitMode() {
  if (!hitMode && telekinesisMode) toggleTelekinesis();
  hitMode = !hitMode;
  const btn = document.getElementById("hitBtn");
  btn.textContent = hitMode ? "STOP HIT" : "HIT MODE";
  btn.classList.toggle("active", hitMode);
  const fi = document.getElementById("fistCursor");
  if (hitMode) {
    if (spongeMode) toggleSponge();
    document.getElementById("dinnerMachine").style.display = "none";
    if (foodDragging) { foodDragging = false; foodImg = null; }
    fi.style.display = "block";
    desktop.style.cursor = "none";
    fistPrevX = fistPrevY = -9999; fistCursorVx = fistCursorVy = 0;
    hitActive = false;
  } else {
    fi.style.display = "none";
    document.getElementById("dinnerMachine").style.display = "";
    desktop.style.cursor = "";
    comboVisible = false; comboAirborne = false;
    comboScore = 0; comboLocked = null; hideCombo();
    if (hitActive || hitRecovering) {
      hitActive = hitRecovering = false;
      squishX = squishY = fatScale; angle = 0;
      anim = savedAnim; vx = savedVxS; vy = savedVyS;
      pickNewBehaviour();
    }
  }
}

// Sponge mode button
document.getElementById("spongeBtn").addEventListener("click", toggleSponge);
function toggleSponge() {
  if (!spongeMode && telekinesisMode) toggleTelekinesis();
  if (!spongeMode && hitMode) {
    toggleHitMode();
  }
  spongeMode = !spongeMode;
  const btn = document.getElementById("spongeBtn");
  btn.textContent = spongeMode ? "STOP SPONGE" : "SPONGE MODE";
  btn.classList.toggle("active", spongeMode);
  const sp = document.getElementById("spongeCursor");
  if (spongeMode) {
    sp.style.display = "block";
    desktop.style.cursor = "none";
    spongePrevX = null; spongePrevY = null; spongeStampTick = 0;
  } else {
    sp.style.display = "none";
    stopSpongeAudio();
    desktop.style.cursor = "";
  }
}

document.getElementById("telekinesisBtn").addEventListener("click", toggleTelekinesis);
function toggleTelekinesis() {
  if (!telekinesisMode) {
    if (hitMode) toggleHitMode();
    if (spongeMode) toggleSponge();
    if (foodDragging) { foodDragging = false; foodImg = null; foodPath = ""; }
  } else if (telekinesisTarget) {
    releaseTelekinesisTarget();
  }
  telekinesisMode = !telekinesisMode;
  const button = document.getElementById("telekinesisBtn");
  button.textContent = telekinesisMode ? "STOP TELEKINESIS" : "TELEKINESIS MODE";
  button.classList.toggle("active", telekinesisMode);
  const cursor = document.getElementById("telekinesisCursor");
  cursor.style.display = telekinesisMode ? "block" : "none";
  if (telekinesisMode) {
    rememberTelekinesisPointer(globalMouseX, globalMouseY);
    cursor.style.left = globalMouseX + desktop.getBoundingClientRect().left + "px";
    cursor.style.top = globalMouseY + desktop.getBoundingClientRect().top + "px";
    desktop.style.cursor = "none";
    lastCursorX = lastCursorY = -9999;
    cursorVxPrev = cursorReversals = reversalDecay = 0;
  } else {
    telekinesisSamples = [];
    desktop.style.cursor = "";
  }
}

function setStartMenuOpen(open) {
  const menu = document.getElementById("startMenu");
  const button = document.getElementById("taskbarStart");
  menu.classList.toggle("open", open);
  menu.setAttribute("aria-hidden", String(!open));
  button.setAttribute("aria-expanded", String(open));
  button.setAttribute("aria-label", open ? "Close start menu" : "Open start menu");
  button.classList.toggle("menu-open", open);
}

function closeMenus() {
  document.getElementById("ctxMenu").style.display = "none";
  setStartMenuOpen(false);
}

function syncShittingMenuLabels() {
  const label = "💩 Desktop Shitting: " + (shittingEnabled ? "ON" : "OFF");
  document.getElementById("ctxShitting").textContent = label;
  document.getElementById("startMenuShitting").textContent = label;
}

function speakKing() {
  if (VOICE_LINES.length) playVoice(VOICE_LINES[Math.floor(Math.random() * VOICE_LINES.length)]);
  closeMenus();
}

function toggleKingVisibility() {
  visible = !visible;
  if (!visible) ctx.clearRect(0, 0, mainC.width, mainC.height);
  else clearKingImpactStains();
  closeMenus();
}

function toggleShitting() {
  shittingEnabled = !shittingEnabled;
  syncShittingMenuLabels();
  if (!shittingEnabled) { defecationPending = false; defecationDueAt = null; }
  document.getElementById("spongeBtn").style.display = shittingEnabled ? "flex" : "none";
  closeMenus();
}

function quitKing() {
  closeMenus();
  if (!dying) {
    quitAfterDeath = true;
    dying = true;
    dieTick = 0;
    stopSpongeAudio();
    stopShopBurnAudio();
    shopBurning = false;
  }
}

// Context menu and start menu actions
document.getElementById("ctxSpeak").addEventListener("click", speakKing);
document.getElementById("startMenuSpeak").addEventListener("click", speakKing);
document.getElementById("ctxToggle").addEventListener("click", toggleKingVisibility);
document.getElementById("startMenuToggle").addEventListener("click", toggleKingVisibility);
document.getElementById("ctxShitting").addEventListener("click", toggleShitting);
document.getElementById("startMenuShitting").addEventListener("click", toggleShitting);
document.getElementById("ctxQuit").addEventListener("click", quitKing);
document.getElementById("startMenuQuit").addEventListener("click", quitKing);

document.getElementById("trayIcon").addEventListener("contextmenu", e => {
  e.preventDefault();
  const menu = document.getElementById("ctxMenu");
  menu.style.left = e.clientX + "px"; menu.style.top = e.clientY + "px";
  menu.style.display = "block";
  syncShittingMenuLabels();
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
function rectsOverlap(r1, r2) {
  return !(r1[0]+r1[2] <= r2[0] || r2[0]+r2[2] <= r1[0] || r1[1]+r1[3] <= r2[1] || r2[1]+r2[3] <= r1[1]);
}

// ─── Taskbar clock ────────────────────────────────────────────────────────────
function updateClock() {
  const now = new Date();
  const weekday = now.toLocaleDateString("en-US", {weekday: "long"});
  const month = now.toLocaleDateString("en-US", {month: "long"});
  const day = now.toLocaleDateString("en-US", {day: "numeric"});
  const time = now.toLocaleTimeString("en-US", {hour: "2-digit", minute: "2-digit", hourCycle: "h23"});
  document.getElementById("taskbarClock").textContent =
    `${weekday} ${month} ${day}, ${time}`;
}
updateClock(); setInterval(updateClock, 10000);

// ─── Sponge button visibility (depends on shitting) ───────────────────────────
document.getElementById("spongeBtn").style.display = shittingEnabled ? "flex" : "none";

// ─── Boot ─────────────────────────────────────────────────────────────────────
window.addEventListener("load", init);
if (document.readyState === "complete") init();
