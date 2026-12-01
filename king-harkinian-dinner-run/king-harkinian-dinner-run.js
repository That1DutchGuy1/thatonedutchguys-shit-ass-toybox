(() => {
  const canvas = document.querySelector('#game-canvas');
  const ctx = canvas.getContext('2d');
  const gameRoot = document.querySelector('.game');
  const mainMenu = document.querySelector('#main-menu');
  const shopMenu = document.querySelector('#shop-menu');
  const startButton = document.querySelector('#start-button');
  const resetProgressButton = document.querySelector('#reset-progress-button');
  const openShopButton = document.querySelector('#open-shop-button');
  const closeShopButton = document.querySelector('#close-shop-button');
  const gobletUpgradeButton = document.querySelector('#goblet-upgrade-button');
  const foodFrequencyUpgradeButton = document.querySelector('#food-frequency-upgrade-button');
  const dinnerCount = document.querySelector('#dinner-count');
  const menuDinnerBalance = document.querySelector('#menu-dinner-balance');
  const shopDinnerBalance = document.querySelector('#shop-dinner-balance');
  const shopStatus = document.querySelector('#shop-status');
  const machineCount = document.querySelector('#machine-count');
  const highMachineCount = document.querySelector('#high-machine-count');
  const highDinnerCount = document.querySelector('#high-dinner-count');
  const highScoreStatus = document.querySelector('#high-score-status');
  const gameOverPanel = document.querySelector('#game-over');
  const finalDinnerCount = document.querySelector('#final-dinner-count');
  const restartButton = document.querySelector('#restart-button');
  const mainMenuButton = document.querySelector('#main-menu-button');
  const pauseMenu = document.querySelector('#pause-menu');
  const resumeButton = document.querySelector('#resume-button');
  const pauseMainMenuButton = document.querySelector('#pause-main-menu-button');

  const foodFiles = [
    'burger.png',
    'cheesecake.png',
    'cheese.png',
    'chicken-bucket.png',
    'fish-and-chips.png',
    'french-fries.png',
    'happy-meal.png',
    'hot-dog.png',
    'ice-cream-cone.png',
    'panini.png',
    'pizza.png',
    'salmon.png',
    'spaghetti.png',
    'steak.png',
    'strawberry-cake.png',
    'taco.png'
  ];

  function createAlphaMask(image) {
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = image.naturalWidth;
    maskCanvas.height = image.naturalHeight;
    const maskContext = maskCanvas.getContext('2d', { willReadFrequently: true });
    maskContext.drawImage(image, 0, 0);
    const pixels = maskContext.getImageData(0, 0, maskCanvas.width, maskCanvas.height).data;
    const alpha = new Uint8Array(maskCanvas.width * maskCanvas.height);
    const bounds = { left: maskCanvas.width, top: maskCanvas.height, right: 0, bottom: 0 };

    for (let i = 0; i < alpha.length; i += 1) {
      alpha[i] = pixels[i * 4 + 3];
      if (alpha[i] > 128) {
        const x = i % maskCanvas.width;
        const y = Math.floor(i / maskCanvas.width);
        bounds.left = Math.min(bounds.left, x);
        bounds.top = Math.min(bounds.top, y);
        bounds.right = Math.max(bounds.right, x + 1);
        bounds.bottom = Math.max(bounds.bottom, y + 1);
      }
    }

    return { width: maskCanvas.width, height: maskCanvas.height, alpha, bounds };
  }

  function loadImage(src, withAlphaMask = false) {
    const image = new Image();
    if (withAlphaMask) {
      image.addEventListener('load', () => {
        image.alphaMask = createAlphaMask(image);
      });
    }
    image.addEventListener('error', () => {
      console.error(`Unable to load game image: ${src}`);
    });
    image.src = src;
    return image;
  }

  const kingImage = loadImage('./assets/sprites/characters/king-harkinian.png', true);
  const blissImage = loadImage('../king-harkinian-desktop-pet/assets/sprites/components/Bliss.png');
  const grassImage = loadImage('./assets/environment/grass.png');
  const machineImage = loadImage('../king-harkinian-desktop-pet/assets/sprites/components/dinner-machine.png', true);
  const trampolineImage = loadImage('./assets/sprites/obstacles/spring-trampoline.png', true);
  const powerGobletImage = loadImage('./assets/sprites/items/power-goblet.png');
  const floatingPlatformImage = loadImage('./assets/sprites/obstacles/floating-platform.png', true);
  const linkImage = loadImage('./assets/sprites/characters/link.png');
  const zeldaImage = loadImage('./assets/sprites/characters/zelda.png');
  const kingEffectCanvas = document.createElement('canvas');
  const kingEffectContext = kingEffectCanvas.getContext('2d');
  const foodImages = foodFiles.map((file) => loadImage(`../king-harkinian-desktop-pet/assets/sprites/food/${file}`));

  function loadAudio(src, loop = false) {
    const audio = new Audio(src);
    audio.preload = 'auto';
    audio.loop = loop;
    audio.addEventListener('error', () => {
      console.error(`Unable to load game audio: ${src}`);
    });
    return audio;
  }

  const collectionVoice = loadAudio('../king-harkinian-desktop-pet/assets/audio/voice-lines/king-oah.mp3');
  const impactVoice = loadAudio('../king-harkinian-desktop-pet/assets/audio/voice-lines/king-oah.mp3');
  const dinnerVoice = loadAudio('../king-harkinian-desktop-pet/assets/audio/voice-lines/Dinner.mp3');
  const startVoice = loadAudio('../king-harkinian-desktop-pet/assets/audio/voice-lines/wonder-whats-for-dinner.mp3');
  const collisionVoice = loadAudio('../king-harkinian-desktop-pet/assets/audio/voice-lines/piece-of-shit.mp3');
  const jumpVoice = loadAudio('../king-harkinian-desktop-pet/assets/audio/voice-lines/king-hoa.mp3');
  const linkEffectVoice = loadAudio('./assets/sound/voicelines/link-oh-boy.mp3');
  const zeldaEffectVoice = loadAudio('./assets/sound/voicelines/zelda-good.mp3');
  const machineBreakSound = loadAudio('./assets/sound/environment/dinner-machine-break.mp3');
  const backgroundMusic = loadAudio('./assets/sound/music/theme.mp3', true);
  const voiceLines = [
    collectionVoice,
    impactVoice,
    dinnerVoice,
    startVoice,
    collisionVoice,
    jumpVoice,
    linkEffectVoice,
    zeldaEffectVoice
  ];
  const baseGravity = 1900;
  const springLaunchDelay = 0.06;
  const kingHitboxWidthScale = 0.56;
  const kingHitboxHeightScale = 0.68;
  const minimumCollisionOverlap = 400;
  let audioContext = null;
  let impactVoiceSource = null;

  const game = {
    width: 0,
    height: 0,
    scale: 1,
    pixelRatio: 1,
    groundOffset: 0,
    backgroundOffset: 0,
    player: {
      x: 0,
      jumpHeight: 0,
      velocity: 0,
      jumpTime: 0,
      jumpDuration: 0,
      runPhase: 0,
      springLaunchDelay: 0,
      springTargetHeight: 0,
      onPlatform: null,
      onObstacle: null
    },
    entities: [],
    dinner: 0,
    machinesJumped: 0,
    elapsed: 0,
    menuIdleTime: 0,
    speed: 330,
    obstacleIn: 0,
    foodIn: 0,
    powerUpIn: 0,
    powerUpEligible: false,
    powerUpTime: 0,
    pinkInvincibilityTime: 0,
    jumpBoostTime: 0,
    deathAnimation: null,
    started: false,
    over: false,
    paused: false,
    lastFrame: 0
  };

  let highScores = { machinesJumped: 0, dinner: 0 };
  let pausedVoiceLines = [];
  const highScoresStorageKey = 'king-harkinian-dinner-run.high-scores.v1';
  const shopProgressStorageKey = 'king-harkinian-dinner-run.shop-progress.v1';
  const shopProgress = {
    dinnerBalance: 0,
    powerGobletLevel: 0,
    dinnerFrequencyLevel: 0
  };

  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }

  function difficultyProgress() {
    return Math.min(game.machinesJumped / 88, 1);
  }

  function gravity() {
    return baseGravity * game.scale;
  }

  function isInvincible() {
    return game.powerUpTime > 0 || game.pinkInvincibilityTime > 0;
  }

  function hasJumpBoost() {
    return game.powerUpTime > 0 || game.jumpBoostTime > 0;
  }

  function nextObstacleDelay() {
    const progress = difficultyProgress();
    return randomBetween(2.5 - progress * 1.2, 3.8 - progress * 2.15);
  }

  function nextFoodDelay() {
    const baseDelay = randomBetween(2.8, 3.8) + difficultyProgress() * 0.8;
    return Math.max(1.2, baseDelay * (0.88 ** shopProgress.dinnerFrequencyLevel));
  }

  function powerGobletDuration() {
    return 10 + shopProgress.powerGobletLevel * 2;
  }

  function upgradeCost(baseCost, level) {
    return Math.min(Number.MAX_SAFE_INTEGER, Math.ceil(baseCost * 1.75 ** level));
  }

  function nextPowerUpDelay() {
    return randomBetween(13, 21);
  }

  function renderHighScores() {
    highMachineCount.textContent = String(highScores.machinesJumped);
    highDinnerCount.textContent = String(highScores.dinner);
  }

  function reportProgressStorageError(error) {
    const message = 'Progress could not be saved in this browser.';
    highScoreStatus.textContent = message;
    highScoreStatus.hidden = false;
    shopStatus.textContent = message;
    shopStatus.hidden = false;
    console.error('Unable to save Dinner Run progress.', error);
  }

  function loadHighScores() {
    try {
      const saved = window.localStorage.getItem(highScoresStorageKey);
      if (saved === null) return;

      const scores = JSON.parse(saved);
      if (
        !Number.isSafeInteger(scores.machinesJumped)
        || scores.machinesJumped < 0
        || !Number.isSafeInteger(scores.dinner)
        || scores.dinner < 0
      ) {
        throw new Error('Saved high scores have an invalid format.');
      }

      highScores = { machinesJumped: scores.machinesJumped, dinner: scores.dinner };
    } catch (error) {
      reportProgressStorageError(error);
    }
  }

  function loadShopProgress() {
    try {
      const saved = window.localStorage.getItem(shopProgressStorageKey);
      if (saved === null) return;

      const progress = JSON.parse(saved);
      const values = [
        progress.dinnerBalance,
        progress.powerGobletLevel,
        progress.dinnerFrequencyLevel
      ];
      if (values.some((value) => !Number.isSafeInteger(value) || value < 0)) {
        throw new Error('Saved shop progress has an invalid format.');
      }

      shopProgress.dinnerBalance = progress.dinnerBalance;
      shopProgress.powerGobletLevel = progress.powerGobletLevel;
      shopProgress.dinnerFrequencyLevel = progress.dinnerFrequencyLevel;
    } catch (error) {
      reportProgressStorageError(error);
    }
  }

  function saveShopProgress() {
    try {
      window.localStorage.setItem(shopProgressStorageKey, JSON.stringify(shopProgress));
      return true;
    } catch (error) {
      reportProgressStorageError(error);
      return false;
    }
  }

  function renderShopProgress() {
    const balance = shopProgress.dinnerBalance;
    const gobletCost = upgradeCost(25, shopProgress.powerGobletLevel);
    const frequencyCost = upgradeCost(50, shopProgress.dinnerFrequencyLevel);

    dinnerCount.textContent = balance.toLocaleString();
    menuDinnerBalance.textContent = balance.toLocaleString();
    shopDinnerBalance.textContent = balance.toLocaleString();
    gobletUpgradeButton.textContent = (
      `Power Goblet +2 sec (Lv ${shopProgress.powerGobletLevel}) — ${gobletCost.toLocaleString()} Dinner`
    );
    foodFrequencyUpgradeButton.textContent = (
      `Dinner spawns (Lv ${shopProgress.dinnerFrequencyLevel}) — ${frequencyCost.toLocaleString()} Dinner`
    );
    gobletUpgradeButton.disabled = balance < gobletCost;
    foodFrequencyUpgradeButton.disabled = balance < frequencyCost;
  }

  function purchaseUpgrade(upgrade) {
    const isGoblet = upgrade === 'goblet';
    const levelKey = isGoblet ? 'powerGobletLevel' : 'dinnerFrequencyLevel';
    const baseCost = isGoblet ? 25 : 50;
    const cost = upgradeCost(baseCost, shopProgress[levelKey]);
    if (shopProgress.dinnerBalance < cost) {
      shopStatus.textContent = `You need ${cost.toLocaleString()} dinner for that upgrade.`;
      shopStatus.hidden = false;
      return;
    }

    shopProgress.dinnerBalance -= cost;
    shopProgress[levelKey] += 1;
    const saved = saveShopProgress();
    renderShopProgress();
    if (saved) {
      shopStatus.textContent = isGoblet
        ? `Goblet duration upgraded to ${powerGobletDuration()} seconds!`
        : 'Dinner will appear more often!';
      shopStatus.hidden = false;
    }
  }

  function updateHighScores() {
    const machinesJumped = Math.max(highScores.machinesJumped, game.machinesJumped);
    const dinner = Math.max(highScores.dinner, game.dinner);
    if (machinesJumped === highScores.machinesJumped && dinner === highScores.dinner) return;

    highScores = { machinesJumped, dinner };
    renderHighScores();
    try {
      window.localStorage.setItem(
        highScoresStorageKey,
        JSON.stringify(highScores)
      );
      highScoreStatus.textContent = '';
      highScoreStatus.hidden = true;
    } catch (error) {
      reportProgressStorageError(error);
    }
  }

  function countMachineAsJumped(obstacle) {
    if (obstacle.counted) return;
    obstacle.counted = true;
    game.machinesJumped += 1;
    machineCount.textContent = String(game.machinesJumped);
    updateHighScores();
  }

  function grantPlatformReward(platform) {
    if (platform.rewarded) return;
    platform.rewarded = true;
    platform.rewardAnimationTime = 0;
    stopVoiceLines();
    if (platform.characterName === 'Link') {
      game.jumpBoostTime = 15;
      playClip(linkEffectVoice);
    } else {
      game.pinkInvincibilityTime = 20;
      playClip(zeldaEffectVoice);
    }
  }

  function machineBounds(obstacle) {
    const size = obstacleSize();
    const mask = machineImage.alphaMask;
    const bounds = mask?.bounds;
    const left = bounds && bounds.right > bounds.left ? bounds.left / mask.width : 125 / 512;
    const right = bounds && bounds.right > bounds.left ? bounds.right / mask.width : 390 / 512;
    const top = bounds && bounds.bottom > bounds.top ? bounds.top / mask.height : 5 / 512;
    const bottom = bounds && bounds.bottom > bounds.top ? bounds.bottom / mask.height : 509 / 512;
    const imageY = groundY() - size + 8 * game.scale;

    return {
      left: obstacle.x + size * left,
      right: obstacle.x + size * right,
      top: imageY + size * top,
      bottom: imageY + size * bottom
    };
  }

  function kingOverlapsMachine(obstacle, bounds = machineBounds(obstacle)) {
    const playerHalfWidth = kingGeometry().size * kingHitboxWidthScale / 2;
    return game.player.x + playerHalfWidth > bounds.left
      && game.player.x - playerHalfWidth < bounds.right;
  }

  function machineTopHeight(bounds) {
    return groundY() - bounds.top;
  }

  function floatingPlatformBounds(platform) {
    const mask = floatingPlatformImage.alphaMask;
    const bounds = mask?.bounds;
    const rect = floatingPlatformRect(platform);
    const left = bounds && bounds.right > bounds.left ? bounds.left / mask.width : 4 / 512;
    const right = bounds && bounds.right > bounds.left ? bounds.right / mask.width : 504 / 512;
    return {
      left: rect.x + rect.width * left,
      right: rect.x + rect.width * right,
      top: rect.y + rect.height * (bounds && bounds.bottom > bounds.top ? bounds.top / mask.height : 135 / 512),
      bottom: rect.y + rect.height * (bounds && bounds.bottom > bounds.top ? bounds.bottom / mask.height : 399 / 512)
    };
  }

  function kingOverlapsPlatform(platform, jumpHeight) {
    const bounds = floatingPlatformBounds(platform);
    const kingHalfWidth = kingGeometry(jumpHeight).size * 0.4;
    return game.player.x + kingHalfWidth > bounds.left
      && game.player.x - kingHalfWidth < bounds.right;
  }

  function trampolineSize() {
    return game.height * 0.1;
  }

  function trampolineRect(trampoline) {
    const size = trampolineSize();
    return {
      x: trampoline.x,
      y: groundY() - size + 8 * game.scale,
      width: size,
      height: size,
      size
    };
  }

  function trampolineBounds(trampoline) {
    const mask = trampolineImage.alphaMask;
    const bounds = mask?.bounds;
    const left = bounds && bounds.right > bounds.left ? bounds.left / mask.width : 2 / 256;
    const right = bounds && bounds.right > bounds.left ? bounds.right / mask.width : 255 / 256;
    const top = bounds && bounds.bottom > bounds.top ? bounds.top / mask.height : 7 / 256;
    const bottom = bounds && bounds.bottom > bounds.top ? bounds.bottom / mask.height : 1;
    const rect = trampolineRect(trampoline);

    return {
      left: rect.x + rect.size * left,
      right: rect.x + rect.size * right,
      top: rect.y + rect.size * top,
      bottom: rect.y + rect.size * bottom
    };
  }

  function trampolinePlatformHeight() {
    const mask = trampolineImage.alphaMask;
    const top = mask?.bounds && mask.bounds.bottom > mask.bounds.top
      ? mask.bounds.top / mask.height
      : 7 / 256;
    return trampolineSize() * (1 - top) - 8 * game.scale;
  }

  function springTargetHeight(boosted = hasJumpBoost()) {
    const powerUpMultiplier = boosted ? 1.15 : 1;
    return Math.min(
      game.height * (powerUpMultiplier > 1 ? 0.61 : 0.585),
      obstacleSize() * 3.5 * powerUpMultiplier
    );
  }

  function trampolineSafetyGap() {
    const mask = trampolineImage.alphaMask;
    const visibleWidth = mask
      ? trampolineSize() * (mask.bounds.right - mask.bounds.left) / mask.width
      : trampolineSize();
    const king = kingGeometry();
    const clearanceHeight = obstacleSize()
      - king.size / 2
      + king.size * kingHitboxHeightScale / 2
      + 12 * game.scale;
    const targetHeight = springTargetHeight(false);
    const platformHeight = trampolinePlatformHeight();
    const gravityValue = gravity();
    const launchVelocity = Math.sqrt(2 * gravityValue * Math.max(1, targetHeight - platformHeight));
    const heightToClear = Math.max(0, Math.min(clearanceHeight, targetHeight) - platformHeight);
    const verticalTime = (
      launchVelocity - Math.sqrt(Math.max(0, launchVelocity ** 2 - 2 * gravityValue * heightToClear))
    ) / gravityValue;
    const kingHalfWidth = king.size * kingHitboxWidthScale / 2;
    const minimumGap = game.speed * (0.06 + verticalTime + 0.025) + kingHalfWidth - visibleWidth / 2;

    return Math.max(32 * game.scale, minimumGap) + 24 * game.scale + randomBetween(0, 16 * game.scale);
  }

  function floatingPlatformSize() {
    return game.height * 0.3;
  }

  function floatingPlatformSurfaceHeight() {
    return game.height * 0.48;
  }

  function floatingPlatformRect(platform) {
    const size = floatingPlatformSize();
    const mask = floatingPlatformImage.alphaMask;
    const top = mask?.bounds && mask.bounds.bottom > mask.bounds.top
      ? mask.bounds.top / mask.height
      : 135 / 512;
    return {
      x: platform.x,
      y: groundY() - platform.platformHeight - top * size,
      width: size,
      height: size
    };
  }

  function floatingPlatformSurfaceY(platform) {
    const rect = floatingPlatformRect(platform);
    const mask = floatingPlatformImage.alphaMask;
    const hasOpaqueBounds = mask?.bounds && mask.bounds.bottom > mask.bounds.top;
    const fallbackTop = hasOpaqueBounds ? mask.bounds.top : 135;
    const sampleX = Math.floor((mask?.width ?? 512) * 0.5);
    let surfaceTop = fallbackTop;

    if (mask) {
      for (let y = 0; y < mask.height; y += 1) {
        if (mask.alpha[y * mask.width + sampleX] > 128) {
          surfaceTop = y;
          break;
        }
      }
    }

    return rect.y + rect.height * surfaceTop / (mask?.height ?? 512);
  }

  function springLandingTime(targetHeight) {
    const initialHeight = trampolinePlatformHeight() - 4 * game.scale;
    const peakHeight = springTargetHeight();
    const gravityValue = gravity();
    const launchVelocity = Math.sqrt(2 * gravityValue * (peakHeight - initialHeight));
    return springLaunchDelay + launchVelocity / gravityValue
      + Math.sqrt(2 * Math.max(0, peakHeight - targetHeight) / gravityValue);
  }

  function createFloatingPlatform(trampoline) {
    const size = floatingPlatformSize();
    const platformHeight = floatingPlatformSurfaceHeight();
    const landingTime = springLandingTime(platformHeight);
    const image = Math.random() < 0.5 ? linkImage : zeldaImage;

    return {
      type: 'floating-platform',
      x: trampoline.x + trampolineSize() / 2 + game.speed * landingTime - size / 2,
      platformHeight,
      characterImage: image,
      characterName: image === linkImage ? 'Link' : 'Zelda',
      animationPhase: randomBetween(0, Math.PI * 2),
      rewarded: false
    };
  }

  function foodOverlapsMachine(foodX, obstacle) {
    const bounds = machineBounds(obstacle);
    const foodRadius = 29 * game.scale;
    const safetyGap = 36 * game.scale;
    return foodX + foodRadius + safetyGap > bounds.left
      && foodX - foodRadius - safetyGap < bounds.right;
  }

  function foodOverlapsTrampoline(foodX, trampoline) {
    const bounds = trampolineBounds(trampoline);
    const foodRadius = 29 * game.scale;
    const safetyGap = 36 * game.scale;
    return foodX + foodRadius + safetyGap > bounds.left
      && foodX - foodRadius - safetyGap < bounds.right;
  }

  function powerUpSpawnBlocked(powerUpX) {
    const powerUpRadius = 34 * game.scale;
    const safetyGap = 36 * game.scale;
    return game.entities.some((entity) => {
      if (entity.type === 'obstacle') {
        return powerUpOverlapsBounds(powerUpX, machineBounds(entity));
      }
      if (entity.type === 'trampoline') {
        return powerUpOverlapsBounds(powerUpX, trampolineBounds(entity));
      }
      if (entity.type === 'floating-platform') {
        return powerUpOverlapsBounds(powerUpX, floatingPlatformBounds(entity));
      }
      if (entity.type === 'food') {
        return Math.abs(powerUpX - entity.x) < powerUpRadius + 29 * game.scale + safetyGap;
      }
      return entity.type === 'power-up' && Math.abs(powerUpX - entity.x) < 150 * game.scale;
    });
  }

  function powerUpOverlapsBounds(powerUpX, bounds) {
    const powerUpRadius = 34 * game.scale;
    const safetyGap = 36 * game.scale;
    return powerUpX + powerUpRadius + safetyGap > bounds.left
      && powerUpX - powerUpRadius - safetyGap < bounds.right;
  }

  function addPowerUp() {
    game.entities.push({
      type: 'power-up',
      x: game.width + 60 * game.scale,
      height: randomBetween(100 * game.scale, 145 * game.scale),
      phase: randomBetween(0, Math.PI * 2)
    });
  }

  function foodOverlapsPowerUp(foodX, powerUpX) {
    return Math.abs(foodX - powerUpX) < (29 + 34 + 36) * game.scale;
  }

  function spawnObstacle() {
    const obstacle = {
      type: 'obstacle',
      x: game.width + 70 * game.scale,
      jumpedOver: false,
      counted: false
    };
    let trampoline = null;
    let floatingPlatform = null;
    if (
      game.machinesJumped >= 10
      && trampolineImage.complete
      && trampolineImage.naturalWidth > 0
      && Math.random() < 0.24
    ) {
      const bounds = machineBounds(obstacle);
      const size = trampolineSize();
      const mask = trampolineImage.alphaMask;
      const visibleRight = mask ? mask.bounds.right / mask.width : 255 / 256;
      const gap = trampolineSafetyGap();
      trampoline = {
        type: 'trampoline',
        x: bounds.left - gap - size * visibleRight,
        state: 'idle',
        animationTime: 0
      };
      if (
        floatingPlatformImage.complete
        && floatingPlatformImage.naturalWidth > 0
        && Math.random() < 0.3
      ) {
        floatingPlatform = createFloatingPlatform(trampoline);
      }
    }

    const food = game.entities.find((entity) => entity.type === 'food');
    const powerUp = game.entities.find((entity) => entity.type === 'power-up');
    if (
      food
      && (
        foodOverlapsMachine(food.x, obstacle)
        || (trampoline && foodOverlapsTrampoline(food.x, trampoline))
        || (floatingPlatform && foodOverlapsPowerUp(food.x, floatingPlatform.x))
      )
    ) return false;
    if (
      powerUp
      && (
        powerUpOverlapsBounds(powerUp.x, machineBounds(obstacle))
        || (trampoline && powerUpOverlapsBounds(powerUp.x, trampolineBounds(trampoline)))
      )
    ) return false;

    game.entities.push(obstacle);
    if (trampoline) game.entities.push(trampoline);
    if (floatingPlatform) game.entities.push(floatingPlatform);
    return true;
  }

  function resize() {
    const oldWidth = game.width;
    const bounds = canvas.getBoundingClientRect();
    game.width = bounds.width;
    game.height = bounds.height;
    game.scale = game.height / 1080;
    game.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(game.width * game.pixelRatio);
    canvas.height = Math.round(game.height * game.pixelRatio);
    ctx.setTransform(game.pixelRatio, 0, 0, game.pixelRatio, 0, 0);
    game.player.x = game.width * 0.18;

    if (oldWidth > 0) {
      const ratio = game.width / oldWidth;
      game.entities.forEach((entity) => {
        entity.x *= ratio;
      });
    } else {
      game.obstacleIn = randomBetween(1.2, 1.8);
      game.foodIn = randomBetween(2.3, 2.8);
    }
  }

  function startJump() {
    const player = game.player;
    if (
      !game.started
      || game.over
      || game.paused
      || (player.jumpHeight > 0 && !player.onPlatform && !player.onObstacle)
      || player.springLaunchDelay > 0
    ) return;
    player.onPlatform = null;
    player.onObstacle = null;
    const jumpPeak = obstacleSize() * 1.7;
    const gobletBoosted = game.powerUpTime > 0;
    const boostedPeak = hasJumpBoost()
      ? Math.min(
        jumpPeak * (gobletBoosted ? 1.8 : 1.3),
        game.height * (gobletBoosted ? 0.62 : 0.55)
      )
      : jumpPeak;
    const gravityValue = gravity();
    player.velocity = -Math.sqrt(2 * gravityValue * boostedPeak);
    player.jumpTime = 0;
    player.jumpDuration = 2 * -player.velocity / gravityValue;
    playClip(jumpVoice);
    playJumpSound();
  }

  function addFood() {
    game.entities.push({
      type: 'food',
      x: game.width + 60 * game.scale,
      height: randomBetween(45 * game.scale, 105 * game.scale),
      image: foodImages[Math.floor(Math.random() * foodImages.length)],
      phase: randomBetween(0, Math.PI * 2),
      announced: false
    });
  }

  function playClip(clip) {
    clip.pause();
    clip.currentTime = 0;
    clip.play().catch((error) => {
      console.error(`Unable to play game audio: ${clip.src}`, error);
    });
  }

  function stopVoiceLines(except = null) {
    voiceLines.forEach((clip) => {
      if (clip === except) return;
      clip.pause();
      clip.currentTime = 0;
    });
  }

  function getAudioContext() {
    if (!audioContext) {
      const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextConstructor) {
        console.error('Web Audio API is unavailable; game sound effects are disabled.');
        return null;
      }
      audioContext = new AudioContextConstructor();
    }

    if (audioContext.state === 'suspended') {
      audioContext.resume().catch((error) => {
        console.error('Unable to resume the game audio context.', error);
      });
    }
    return audioContext;
  }

  function playJumpSound() {
    const sound = getAudioContext();
    if (!sound) return;

    const now = sound.currentTime;
    const oscillator = sound.createOscillator();
    const volume = sound.createGain();
    oscillator.type = 'sawtooth';
    oscillator.frequency.setValueAtTime(420, now);
    oscillator.frequency.exponentialRampToValueAtTime(145, now + 0.16);
    volume.gain.setValueAtTime(0.0001, now);
    volume.gain.exponentialRampToValueAtTime(0.09, now + 0.012);
    volume.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    oscillator.connect(volume);
    volume.connect(sound.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.2);
  }

  function playImpactVoice() {
    impactVoice.preservesPitch = true;
    impactVoice.mozPreservesPitch = true;
    impactVoice.webkitPreservesPitch = true;
    impactVoice.playbackRate = 0.72;

    const sound = getAudioContext();
    if (sound && !impactVoiceSource) {
      impactVoiceSource = sound.createMediaElementSource(impactVoice);
      const dry = sound.createGain();
      const delay = sound.createDelay(0.5);
      const wet = sound.createGain();
      const feedback = sound.createGain();

      dry.gain.value = 1;
      delay.delayTime.value = 0.14;
      wet.gain.value = 0.22;
      feedback.gain.value = 0.16;

      impactVoiceSource.connect(dry);
      dry.connect(sound.destination);
      impactVoiceSource.connect(delay);
      delay.connect(wet);
      wet.connect(sound.destination);
      delay.connect(feedback);
      feedback.connect(delay);
    }

    impactVoice.pause();
    impactVoice.currentTime = 0;
    impactVoice.play().catch((error) => {
      console.error(`Unable to play game audio: ${impactVoice.src}`, error);
    });
  }

  function playThwompSound() {
    const sound = getAudioContext();
    if (!sound) return;

    const now = sound.currentTime;
    const thud = sound.createOscillator();
    const thudVolume = sound.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(145, now);
    thud.frequency.exponentialRampToValueAtTime(38, now + 0.24);
    thudVolume.gain.setValueAtTime(0.0001, now);
    thudVolume.gain.exponentialRampToValueAtTime(0.28, now + 0.012);
    thudVolume.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);
    thud.connect(thudVolume);
    thudVolume.connect(sound.destination);
    thud.start(now);
    thud.stop(now + 0.31);

    const wobble = sound.createOscillator();
    const wobbleVolume = sound.createGain();
    wobble.type = 'sine';
    wobble.frequency.setValueAtTime(92, now);
    wobble.frequency.exponentialRampToValueAtTime(48, now + 0.22);
    wobbleVolume.gain.setValueAtTime(0.0001, now);
    wobbleVolume.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    wobbleVolume.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    wobble.connect(wobbleVolume);
    wobbleVolume.connect(sound.destination);
    wobble.start(now);
    wobble.stop(now + 0.25);
  }

  function playCollectionJingle() {
    const sound = getAudioContext();
    if (!sound) return;

    const notes = [660, 880, 1100];
    notes.forEach((frequency, index) => {
      const startAt = sound.currentTime + index * 0.085;
      const oscillator = sound.createOscillator();
      const volume = sound.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, startAt);
      volume.gain.setValueAtTime(0.0001, startAt);
      volume.gain.exponentialRampToValueAtTime(0.11, startAt + 0.015);
      volume.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.19);
      oscillator.connect(volume);
      volume.connect(sound.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + 0.2);
    });
  }

  function startMusic() {
    backgroundMusic.currentTime = 0;
    backgroundMusic.play().catch((error) => {
      console.error(`Unable to play game audio: ${backgroundMusic.src}`, error);
    });
  }

  function stopMusic() {
    backgroundMusic.pause();
    backgroundMusic.currentTime = 0;
  }

  function startGame() {
    game.started = true;
    game.over = false;
    game.paused = false;
    game.menuIdleTime = 0;
    gameRoot.classList.add('is-running');
    gameRoot.classList.remove('is-paused', 'is-shop-open');
    mainMenu.hidden = true;
    shopMenu.hidden = true;
    pauseMenu.hidden = true;
    gameOverPanel.hidden = true;
    stopVoiceLines();
    playClip(startVoice);
    getAudioContext();
    startMusic();
  }

  function endGame() {
    if (game.over) return;
    game.over = true;
    game.paused = false;
    gameRoot.classList.remove('is-paused');
    pauseMenu.hidden = true;
    stopMusic();
    stopVoiceLines(impactVoice);
    playClip(collisionVoice);
    finalDinnerCount.textContent = String(game.dinner);
    gameOverPanel.hidden = false;
    restartButton.focus();
  }

  function beginDeathAnimation() {
    const player = game.player;
    const king = kingGeometry();
    game.deathAnimation = {
      time: 0,
      velocityY: -180 * game.scale,
      velocityX: randomBetween(-130, 90) * game.scale,
      angle: king.angle,
      spin: randomBetween(5, 9) * (Math.random() < 0.5 ? -1 : 1)
    };
    player.onPlatform = null;
    player.onObstacle = null;
    player.velocity = 0;
    player.springLaunchDelay = 0;
    stopMusic();
    stopVoiceLines();
    playImpactVoice();
    if (Math.random() < 0.65) playThwompSound();
  }

  function updateDeathAnimation(delta) {
    const death = game.deathAnimation;
    const player = game.player;
    death.time += delta;
    death.velocityY += gravity() * delta;
    player.jumpHeight -= death.velocityY * delta;
    player.x += death.velocityX * delta;
    death.angle += death.spin * delta;

    const king = kingGeometry();
    const rotatedHalfHeight = king.size * (
      Math.abs(Math.sin(king.angle) * king.scaleX)
      + Math.abs(Math.cos(king.angle) * king.scaleY)
    ) / 2;
    if (king.centerY - rotatedHalfHeight >= game.height + 8 * game.scale) endGame();
  }

  function update(delta) {
    if (!game.started || game.over || game.paused) return;
    if (game.deathAnimation) {
      updateDeathAnimation(delta);
      return;
    }

    const player = game.player;
    game.elapsed += delta;
    game.speed = Math.min(
      1450,
      330 + game.elapsed * 0.8 + game.machinesJumped * 7 + Math.pow(game.machinesJumped, 1.25) * 2
    ) * game.scale;
    const distance = game.speed * delta;
    game.groundOffset = (game.groundOffset + distance) % (420 * game.scale);
    game.backgroundOffset += distance;
    player.runPhase += delta * (game.speed / (34 * game.scale));
    game.powerUpTime = Math.max(0, game.powerUpTime - delta);
    game.pinkInvincibilityTime = Math.max(0, game.pinkInvincibilityTime - delta);
    game.jumpBoostTime = Math.max(0, game.jumpBoostTime - delta);

    let previousJumpHeight = player.jumpHeight;
    let descending = false;
    if (player.onPlatform) {
      player.jumpHeight = player.onPlatform.platformHeight - 4 * game.scale;
      player.velocity = 0;
    } else if (player.onObstacle) {
      const bounds = machineBounds(player.onObstacle);
      if (kingOverlapsMachine(player.onObstacle, bounds)) {
        player.jumpHeight = machineTopHeight(bounds);
        player.velocity = 0;
      } else {
        player.onObstacle = null;
      }
    } else if (player.springLaunchDelay > 0) {
      player.springLaunchDelay = Math.max(0, player.springLaunchDelay - delta);
      if (player.springLaunchDelay === 0) {
        const gravityValue = gravity();
        player.velocity = -Math.sqrt(
          2 * gravityValue * Math.max(1, player.springTargetHeight - player.jumpHeight)
        );
        player.jumpTime = 0;
        player.jumpDuration = 2 * -player.velocity / gravityValue;
        player.springTargetHeight = 0;
        playClip(jumpVoice);
        playJumpSound();
      }
    } else if (player.jumpHeight > 0 || player.velocity < 0) {
      previousJumpHeight = player.jumpHeight;
      player.jumpTime += delta;
      player.velocity += gravity() * delta;
      player.jumpHeight -= player.velocity * delta;
      descending = player.velocity > 0;
    }

    game.obstacleIn -= delta;
    if (game.obstacleIn <= 0) {
      game.obstacleIn = spawnObstacle() ? nextObstacleDelay() : 0.25;
    }

    if (game.machinesJumped >= 5 && !game.powerUpEligible) {
      game.powerUpEligible = true;
      game.powerUpIn = nextPowerUpDelay();
    }

    const powerUpIsVisible = game.entities.some((entity) => entity.type === 'power-up');
    if (game.powerUpEligible && game.powerUpTime === 0 && !powerUpIsVisible) {
      game.powerUpIn -= delta;
      if (game.powerUpIn <= 0) {
        const powerUpX = game.width + 60 * game.scale;
        if (powerUpSpawnBlocked(powerUpX)) {
          game.powerUpIn = 0.25;
        } else {
          addPowerUp();
        }
      }
    }

    const foodIsVisible = game.entities.some((entity) => entity.type === 'food');
    if (!foodIsVisible) {
      game.foodIn -= delta;
      if (game.foodIn <= 0) {
        const foodX = game.width + 60 * game.scale;
        const foodBlocked = game.entities.some((entity) =>
          (entity.type === 'obstacle' && foodOverlapsMachine(foodX, entity))
          || (entity.type === 'trampoline' && foodOverlapsTrampoline(foodX, entity))
          || (entity.type === 'power-up' && foodOverlapsPowerUp(foodX, entity.x))
        );
        if (foodBlocked) {
          game.foodIn = 0.25;
        } else {
          addFood();
          game.foodIn = nextFoodDelay();
        }
      }
    }

    for (let i = game.entities.length - 1; i >= 0; i -= 1) {
      const entity = game.entities[i];
      entity.x -= distance;

      if (entity.type === 'food') {
        const playerCenterY = groundY() - player.jumpHeight - 70 * game.scale;
        const distanceToFood = entity.x - player.x;
        if (!entity.announced && distanceToFood > 0 && distanceToFood < 300 * game.scale) {
          entity.announced = true;
          playClip(dinnerVoice);
        }
        if (
          Math.abs(entity.x - player.x) < 70 * game.scale
          && Math.abs(groundY() - entity.height - playerCenterY) < 105 * game.scale
        ) {
          game.entities.splice(i, 1);
          game.dinner += 1;
          shopProgress.dinnerBalance = Math.min(
            Number.MAX_SAFE_INTEGER,
            shopProgress.dinnerBalance + 1
          );
          updateHighScores();
          saveShopProgress();
          renderShopProgress();
          dinnerVoice.pause();
          dinnerVoice.currentTime = 0;
          playClip(collectionVoice);
          playCollectionJingle();
          continue;
        }
      } else if (entity.type === 'power-up') {
        const bob = Math.sin(game.elapsed * 4 + entity.phase) * 4 * game.scale;
        const powerUpY = groundY() - entity.height + bob;
        if (
          Math.abs(entity.x - player.x) < 70 * game.scale
          && Math.abs(powerUpY - kingGeometry().centerY) < 100 * game.scale
        ) {
          game.entities.splice(i, 1);
          game.powerUpTime = powerGobletDuration();
          game.powerUpIn = nextPowerUpDelay();
          continue;
        }
      } else if (entity.type === 'obstacle') {
        const bounds = machineBounds(entity);
        const playerHalfWidth = kingGeometry().size * kingHitboxWidthScale / 2;
        const overlapsMachine = kingOverlapsMachine(entity, bounds);
        const topHeight = machineTopHeight(bounds);
        if (
          !player.onObstacle
          && descending
          && previousJumpHeight >= topHeight
          && player.jumpHeight <= topHeight
          && overlapsMachine
        ) {
          player.onObstacle = entity;
          player.jumpHeight = topHeight;
          player.velocity = 0;
          player.jumpTime = 0;
          player.jumpDuration = 0;
          entity.jumpedOver = true;
        }

        if (player.onObstacle === entity) {
          if (isInvincible()) {
            countMachineAsJumped(entity);
            breakMachine(entity);
            player.onObstacle = null;
            game.entities.splice(i, 1);
            continue;
          }

          if (overlapsMachine) {
            player.jumpHeight = topHeight;
            player.velocity = 0;
          } else {
            player.onObstacle = null;
          }
        }

        if (
          !entity.jumpedOver
          && player.jumpHeight >= obstacleSize()
          && overlapsMachine
        ) {
          entity.jumpedOver = true;
        }

        if (player.onObstacle !== entity && hasAlphaCollision(entity)) {
          if (isInvincible()) {
            countMachineAsJumped(entity);
            breakMachine(entity);
            game.entities.splice(i, 1);
            continue;
          }
          beginDeathAnimation();
          return;
        }

        if (
          entity.jumpedOver
          && !entity.counted
          && bounds.right < player.x - playerHalfWidth
        ) {
          countMachineAsJumped(entity);
        }
      } else if (entity.type === 'trampoline') {
        if (entity.state === 'compressing') {
          entity.animationTime += delta;
          if (entity.animationTime >= springLaunchDelay) {
            entity.state = 'releasing';
            entity.animationTime = 0;
          }
        } else if (entity.state === 'releasing') {
          entity.animationTime += delta;
          if (entity.animationTime >= 0.12) {
            entity.state = 'idle';
            entity.animationTime = 0;
          }
        }

        const bounds = trampolineBounds(entity);
        const kingHalfWidth = kingGeometry().size * kingHitboxWidthScale / 2;
        const runningIntoSpring = player.jumpHeight <= 8 * game.scale
          && !player.onPlatform
          && player.x + kingHalfWidth > bounds.left
          && player.x - kingHalfWidth < bounds.right;
        if (runningIntoSpring && player.springLaunchDelay === 0 && entity.state === 'idle') {
          triggerSpring(entity, trampolinePlatformHeight() - 4 * game.scale);
        }
      } else if (entity.type === 'machine-fragment') {
        entity.x += entity.velocityX * game.scale * delta;
        entity.y += entity.velocityY * game.scale * delta;
        entity.velocityY += 1100 * game.scale * delta;
        entity.rotation += entity.spin * delta;
        entity.life += delta;
      } else if (entity.type === 'floating-platform') {
        const platformHeight = entity.platformHeight;
        if (
          !player.onPlatform
          && descending
          && previousJumpHeight > platformHeight
          && player.jumpHeight <= platformHeight
        ) {
          const landingHeight = platformHeight - 4 * game.scale;
          if (kingOverlapsPlatform(entity, landingHeight)) {
            player.onPlatform = entity;
            player.onObstacle = null;
            player.jumpHeight = landingHeight;
            player.velocity = 0;
            player.jumpTime = 0;
            player.jumpDuration = 0;
          }
        }

        if (player.onPlatform === entity) {
          player.jumpHeight = platformHeight - 4 * game.scale;
          player.velocity = 0;
          if (!kingOverlapsPlatform(entity, player.jumpHeight)) {
            player.onPlatform = null;
          } else if (!entity.rewarded) {
            grantPlatformReward(entity);
          }
        }

        if (entity.rewarded) {
          entity.rewardAnimationTime = Math.min(1, entity.rewardAnimationTime + delta);
        }
      }

      if (entity.type === 'machine-fragment' && entity.life >= entity.duration) {
        game.entities.splice(i, 1);
      } else if (
        entity.x < (entity.type === 'floating-platform' ? -floatingPlatformSize() : -240 * game.scale)
      ) {
        if (entity.type === 'power-up') game.powerUpIn = nextPowerUpDelay();
        if (player.onPlatform === entity) player.onPlatform = null;
        if (player.onObstacle === entity) player.onObstacle = null;
        game.entities.splice(i, 1);
      }
    }

    if (!player.onPlatform && player.springLaunchDelay === 0 && player.jumpHeight <= 0) {
      player.jumpHeight = 0;
      player.velocity = 0;
      player.jumpTime = 0;
      player.jumpDuration = 0;
    }
  }

  function groundY() {
    return game.height * 0.79;
  }

  function obstacleSize() {
    return Math.min(210 * game.scale, game.height * 0.3);
  }

  function kingGeometry(jumpHeight = game.player.jumpHeight) {
    const player = game.player;
    const size = Math.min(178 * game.scale, Math.max(100 * game.scale, game.height * 0.23));
    const menuIdle = !game.started && !game.over;
    const idleMotion = Math.sin(game.menuIdleTime * 2.2);
    const bob = jumpHeight > 0 || game.deathAnimation
      ? 0
      : menuIdle
        ? idleMotion * 4 * game.scale
        : Math.sin(player.runPhase * 2) * 4 * game.scale;
    const runTilt = Math.sin(player.runPhase) * 0.045;
    const progress = player.jumpDuration > 0
      ? Math.min(1, player.jumpTime / player.jumpDuration)
      : 0;
    const easedProgress = progress * progress * (3 - 2 * progress);
    const angle = game.deathAnimation
      ? game.deathAnimation.angle
      : menuIdle
        ? Math.sin(game.menuIdleTime * 1.4) * 0.035
        : runTilt + Math.PI * 2 * easedProgress;
    const squash = jumpHeight > 0
      ? 0
      : menuIdle
        ? idleMotion * 0.018
        : Math.sin(player.runPhase * 2) * 0.025;

    return {
      centerX: player.x,
      centerY: groundY() - jumpHeight - size / 2 + bob,
      size,
      angle,
      scaleX: 1 + squash,
      scaleY: 1 - squash
    };
  }

  function hasKingAlphaOverlap(targetImage, targetRect, jumpHeight) {
    const kingMask = kingImage.alphaMask;
    const targetMask = targetImage.alphaMask;
    if (!kingMask || !targetMask) return false;

    const king = kingGeometry(jumpHeight);
    const cos = Math.cos(king.angle);
    const sin = Math.sin(king.angle);
    const halfWidth = king.size * (
      Math.abs(cos * king.scaleX) + Math.abs(sin * king.scaleY)
    ) / 2;
    const halfHeight = king.size * (
      Math.abs(sin * king.scaleX) + Math.abs(cos * king.scaleY)
    ) / 2;
    const left = Math.max(targetRect.x, king.centerX - halfWidth);
    const right = Math.min(targetRect.x + targetRect.width, king.centerX + halfWidth);
    const top = Math.max(targetRect.y, king.centerY - halfHeight);
    const bottom = Math.min(targetRect.y + targetRect.height, king.centerY + halfHeight);
    if (left >= right || top >= bottom) return false;

    let overlapPixels = 0;
    for (let y = top + 0.5; y < bottom; y += 1) {
      for (let x = left + 0.5; x < right; x += 1) {
        const dx = x - king.centerX;
        const dy = y - king.centerY;
        const localX = (cos * dx + sin * dy) / king.scaleX;
        const localY = (-sin * dx + cos * dy) / king.scaleY;
        const kingPixelX = Math.floor((localX / king.size + 0.5) * kingMask.width);
        const kingPixelY = Math.floor((localY / king.size + 0.5) * kingMask.height);
        const targetPixelX = Math.floor(((x - targetRect.x) / targetRect.width) * targetMask.width);
        const targetPixelY = Math.floor(((y - targetRect.y) / targetRect.height) * targetMask.height);
        if (
          kingPixelX >= 0
          && kingPixelX < kingMask.width
          && kingPixelY >= 0
          && kingPixelY < kingMask.height
          && targetPixelX >= 0
          && targetPixelX < targetMask.width
          && targetPixelY >= 0
          && targetPixelY < targetMask.height
          && kingMask.alpha[kingPixelY * kingMask.width + kingPixelX] > 128
          && targetMask.alpha[targetPixelY * targetMask.width + targetPixelX] > 128
        ) {
          overlapPixels += 1;
          if (overlapPixels >= 8 * game.scale ** 2) return true;
        }
      }
    }

    return false;
  }

  function triggerSpring(trampoline, landingHeight) {
    const player = game.player;
    player.onPlatform = null;
    player.onObstacle = null;
    player.jumpHeight = landingHeight;
    player.velocity = 0;
    player.jumpTime = 0;
    player.jumpDuration = 0;
    player.springLaunchDelay = springLaunchDelay;
    player.springTargetHeight = springTargetHeight();
    trampoline.state = 'compressing';
    trampoline.animationTime = 0;
  }

  function hasAlphaCollision(obstacle) {
    const kingMask = kingImage.alphaMask;
    const machineMask = machineImage.alphaMask;
    if (!kingMask || !machineMask) return false;

    const king = kingGeometry();
    const hitboxWidth = king.size * kingHitboxWidthScale;
    const hitboxHeight = king.size * kingHitboxHeightScale;
    const size = obstacleSize();
    const machineX = obstacle.x;
    const machineY = groundY() - size + 8 * game.scale;
    const cos = Math.cos(king.angle);
    const sin = Math.sin(king.angle);
    const halfWidth = (
      hitboxWidth * Math.abs(cos * king.scaleX) + hitboxHeight * Math.abs(sin * king.scaleY)
    ) / 2;
    const halfHeight = (
      hitboxWidth * Math.abs(sin * king.scaleX) + hitboxHeight * Math.abs(cos * king.scaleY)
    ) / 2;
    const left = Math.max(machineX, king.centerX - halfWidth);
    const right = Math.min(machineX + size, king.centerX + halfWidth);
    const top = Math.max(machineY, king.centerY - halfHeight);
    const bottom = Math.min(machineY + size, king.centerY + halfHeight);

    if (left >= right || top >= bottom) return false;

    let overlapPixels = 0;
    for (let y = top + 0.5; y < bottom; y += 1) {
      for (let x = left + 0.5; x < right; x += 1) {
        const dx = x - king.centerX;
        const dy = y - king.centerY;
        const localX = (cos * dx + sin * dy) / king.scaleX;
        const localY = (-sin * dx + cos * dy) / king.scaleY;
        const kingPixelX = Math.floor((localX / hitboxWidth + 0.5) * kingMask.width);
        const kingPixelY = Math.floor((localY / hitboxHeight + 0.5) * kingMask.height);
        const machinePixelX = Math.floor(((x - machineX) / size) * machineMask.width);
        const machinePixelY = Math.floor(((y - machineY) / size) * machineMask.height);
        const kingAlpha = kingMask.alpha[kingPixelY * kingMask.width + kingPixelX];
        const machineAlpha = machineMask.alpha[machinePixelY * machineMask.width + machinePixelX];

        if (kingAlpha > 128 && machineAlpha > 128) {
          overlapPixels += 1;
          if (overlapPixels >= minimumCollisionOverlap * game.scale ** 2) return true;
        }
      }
    }

    return false;
  }

  function breakMachine(obstacle) {
    playClip(machineBreakSound);
    const columns = 3;
    const rows = 3;
    const size = obstacleSize();
    const sourceWidth = machineImage.naturalWidth;
    const sourceHeight = machineImage.naturalHeight;

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        game.entities.push({
          type: 'machine-fragment',
          x: obstacle.x + (column + 0.5) * size / columns,
          y: groundY() - size + 8 * game.scale + (row + 0.5) * size / rows,
          width: size / columns,
          height: size / rows,
          sourceX: column * sourceWidth / columns,
          sourceY: row * sourceHeight / rows,
          sourceWidth: sourceWidth / columns,
          sourceHeight: sourceHeight / rows,
          velocityX: randomBetween(-260, 260),
          velocityY: randomBetween(-420, -150),
          rotation: randomBetween(-Math.PI, Math.PI),
          spin: randomBetween(-8, 8),
          life: 0,
          duration: randomBetween(0.65, 0.95)
        });
      }
    }
  }

  function drawGround() {
    const floor = groundY();
    const tileWidth = 420 * game.scale;
    const tileHeight = game.height - floor;

    ctx.fillStyle = '#527b2b';
    ctx.fillRect(0, floor, game.width, tileHeight);
    if (grassImage.complete && grassImage.naturalWidth > 0) {
      const offset = game.groundOffset % tileWidth;
      for (let x = -offset; x < game.width; x += tileWidth) {
        ctx.drawImage(grassImage, x, floor, tileWidth, tileHeight);
      }
    }
    ctx.fillStyle = '#b1d963';
    ctx.fillRect(0, floor, game.width, 5 * game.scale);
    ctx.fillStyle = '#3e5e25';
    ctx.fillRect(0, floor + tileHeight - 8 * game.scale, game.width, 8 * game.scale);
  }

  function drawBackground() {
    if (!blissImage.complete || blissImage.naturalWidth === 0) return;

    const coverScale = Math.max(
      game.width / blissImage.naturalWidth,
      game.height / blissImage.naturalHeight
    );
    const tileWidth = blissImage.naturalWidth * coverScale;
    const tileHeight = blissImage.naturalHeight * coverScale;
    const tileDrawWidth = tileWidth + 1 / game.pixelRatio;
    const top = (game.height - tileHeight) / 2;
    const offset = game.backgroundOffset % (tileWidth * 2);
    const firstTileIndex = Math.floor(offset / tileWidth);
    const startX = -(offset % tileWidth);

    for (let x = startX, index = firstTileIndex; x < game.width; x += tileWidth, index += 1) {
      ctx.save();
      if (index % 2 !== 0) {
        ctx.translate(x + tileDrawWidth, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(blissImage, 0, top, tileDrawWidth, tileHeight);
      } else {
        ctx.drawImage(blissImage, x, top, tileDrawWidth, tileHeight);
      }
      ctx.restore();
    }
  }

  function drawFood(entity) {
    const size = 58 * game.scale;
    const bob = Math.sin(game.elapsed * 4 + entity.phase) * 4 * game.scale;
    const x = entity.x;
    const y = groundY() - entity.height + bob;

    ctx.save();
    ctx.shadowColor = '#fff5a8';
    ctx.shadowBlur = 12 * game.scale;
    if (entity.image.complete && entity.image.naturalWidth > 0) {
      ctx.drawImage(entity.image, x - size / 2, y - size / 2, size, size);
    }
    ctx.restore();
  }

  function drawObstacle(entity) {
    const size = obstacleSize();
    const x = entity.x;
    const y = groundY() - size + 8 * game.scale;

    if (machineImage.complete && machineImage.naturalWidth > 0) {
      ctx.drawImage(machineImage, x, y, size, size);
    }
  }

  function drawTrampoline(entity) {
    if (!trampolineImage.complete || trampolineImage.naturalWidth === 0) return;

    const size = trampolineSize();
    let scaleY = 1;
    if (entity.state === 'compressing') {
      scaleY = 1 - 0.3 * Math.min(1, entity.animationTime / 0.06);
    } else if (entity.state === 'releasing') {
      scaleY = 0.7 + 0.3 * Math.min(1, entity.animationTime / 0.12);
    }

    ctx.save();
    ctx.translate(entity.x + size / 2, groundY() + 8 * game.scale);
    ctx.scale(1, scaleY);
    ctx.drawImage(trampolineImage, -size / 2, -size, size, size);
    ctx.restore();
  }

  function drawPowerUp(entity) {
    if (!powerGobletImage.complete || powerGobletImage.naturalWidth === 0) return;

    const size = 58 * game.scale;
    const bob = Math.sin(game.elapsed * 4 + entity.phase) * 4 * game.scale;
    ctx.save();
    ctx.shadowColor = '#ffd52e';
    ctx.shadowBlur = 18 * game.scale;
    ctx.drawImage(
      powerGobletImage,
      entity.x - size / 2,
      groundY() - entity.height + bob - size / 2,
      size,
      size
    );
    ctx.restore();
  }

  function drawFloatingPlatform(entity) {
    if (!floatingPlatformImage.complete || floatingPlatformImage.naturalWidth === 0) return;

    const rect = floatingPlatformRect(entity);
    ctx.drawImage(floatingPlatformImage, rect.x, rect.y, rect.width, rect.height);

    if (!entity.characterImage.complete || entity.characterImage.naturalWidth === 0) return;
    const time = game.elapsed + entity.animationPhase;
    const characterSize = game.height * 0.17;
    const isLink = entity.characterImage === linkImage;
    const rewardProgress = entity.rewarded
      ? Math.min(1, entity.rewardAnimationTime / 0.85)
      : 0;
    const rewardMotion = entity.rewarded && rewardProgress < 1;
    const idleMotion = rewardMotion ? 0 : Math.sin(time * (isLink ? 2.1 : 2.7));
    const characterX = entity.x + floatingPlatformSize() * 0.5;
    const surfaceY = floatingPlatformSurfaceY(entity);
    const horizontalFacing = characterX < game.player.x ? -1 : 1;
    let scaleX = 1 - idleMotion * (isLink ? 0.007 : 0.011);
    let scaleY = 1 + idleMotion * (isLink ? 0.018 : 0.028);
    let offsetY = 0;
    let angle = 0;

    if (rewardMotion && isLink) {
      const hop = Math.sin(Math.PI * rewardProgress);
      offsetY = -hop * 28 * game.scale;
      scaleX *= 1 - hop * 0.08;
      scaleY *= 1 + hop * 0.14;
      angle = Math.sin(rewardProgress * Math.PI * 2) * 0.13;
    } else if (rewardMotion) {
      const magicPulse = Math.sin(Math.PI * rewardProgress);
      offsetY = -magicPulse * 12 * game.scale;
      scaleX *= 1 + magicPulse * 0.1;
      scaleY *= 1 + magicPulse * 0.1;
      angle = Math.sin(rewardProgress * Math.PI * 2) * 0.18;
    }

    ctx.save();
    ctx.translate(characterX, surfaceY + offsetY);
    ctx.rotate(angle);
    ctx.scale(scaleX * horizontalFacing, scaleY);
    if (rewardMotion && !isLink) {
      ctx.shadowColor = '#ff4fc8';
      ctx.shadowBlur = (10 + Math.sin(Math.PI * rewardProgress) * 18) * game.scale;
    }
    ctx.drawImage(
      entity.characterImage,
      -characterSize / 2,
      -characterSize,
      characterSize,
      characterSize
    );
    ctx.restore();
  }

  function drawMachineFragment(entity) {
    const progress = entity.life / entity.duration;
    ctx.save();
    ctx.globalAlpha = 1 - progress;
    ctx.translate(entity.x, entity.y);
    ctx.rotate(entity.rotation);
    ctx.drawImage(
      machineImage,
      entity.sourceX,
      entity.sourceY,
      entity.sourceWidth,
      entity.sourceHeight,
      -entity.width / 2,
      -entity.height / 2,
      entity.width,
      entity.height
    );
    ctx.restore();
  }

  function drawKingSprite(size) {
    const pinkActive = game.pinkInvincibilityTime > 0;
    const greenActive = game.jumpBoostTime > 0;
    const goldActive = game.powerUpTime > 0;
    if (!pinkActive && !greenActive && !goldActive) {
      ctx.drawImage(kingImage, -size / 2, -size / 2, size, size);
      return;
    }

    const effectSize = Math.ceil(size);
    if (kingEffectCanvas.width !== effectSize || kingEffectCanvas.height !== effectSize) {
      kingEffectCanvas.width = effectSize;
      kingEffectCanvas.height = effectSize;
    }

    const flash = (Math.sin(game.elapsed * 13) + 1) / 2;
    kingEffectContext.clearRect(0, 0, effectSize, effectSize);
    kingEffectContext.drawImage(kingImage, 0, 0, effectSize, effectSize);
    kingEffectContext.globalCompositeOperation = 'source-atop';
    kingEffectContext.globalAlpha = 0.5 + flash * 0.3;
    const gradientShift = (pinkActive || greenActive)
      ? (game.elapsed * effectSize * 0.7) % (effectSize * 1.5)
      : 0;
    const gradient = kingEffectContext.createLinearGradient(
      -gradientShift,
      0,
      effectSize - gradientShift,
      effectSize
    );
    if (pinkActive) {
      gradient.addColorStop(0, '#ff4fc8');
      gradient.addColorStop(0.3, '#ff1493');
      gradient.addColorStop(0.65, '#ff69b4');
      gradient.addColorStop(1, '#f00082');
    } else if (greenActive) {
      gradient.addColorStop(0, '#d7ff70');
      gradient.addColorStop(0.35, '#57ef48');
      gradient.addColorStop(0.7, '#09a93f');
      gradient.addColorStop(1, '#b8ff65');
    } else {
      gradient.addColorStop(0, '#fff8a8');
      gradient.addColorStop(0.48, '#ffb900');
      gradient.addColorStop(1, '#fff3a0');
    }
    kingEffectContext.fillStyle = gradient;
    kingEffectContext.fillRect(0, 0, effectSize, effectSize);
    kingEffectContext.globalAlpha = 1;
    kingEffectContext.globalCompositeOperation = 'source-over';

    ctx.shadowColor = pinkActive
      ? (flash > 0.5 ? '#ff67ca' : '#ed008c')
      : greenActive
        ? (flash > 0.5 ? '#a4ff42' : '#16a839')
        : (flash > 0.5 ? '#fff178' : '#e39b00');
    ctx.shadowBlur = (12 + flash * 18) * game.scale;
    ctx.drawImage(kingEffectCanvas, -size / 2, -size / 2, size, size);
    ctx.shadowBlur = 0;
  }

  function drawKing() {
    if (!kingImage.complete || kingImage.naturalWidth === 0) return;

    const player = game.player;
    const king = kingGeometry();
    const size = king.size;

    if (!game.deathAnimation) {
      ctx.save();
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = '#14250e';
      ctx.beginPath();
      ctx.ellipse(
        player.x,
        groundY() + 2 * game.scale,
        size * (0.32 - Math.min(player.jumpHeight / (800 * game.scale), 0.16)),
        9 * game.scale,
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }

    if (
      !game.deathAnimation
      && !player.onPlatform
      && player.jumpHeight === 0
      && Math.sin(player.runPhase * 2) > 0.72
    ) {
      ctx.save();
      ctx.globalAlpha = 0.26;
      ctx.fillStyle = '#f5f0cf';
      ctx.beginPath();
      ctx.ellipse(player.x - size * 0.48, groundY() - 9 * game.scale, 11 * game.scale, 5 * game.scale, -0.2, 0, Math.PI * 2);
      ctx.ellipse(player.x - size * 0.62, groundY() - 16 * game.scale, 7 * game.scale, 4 * game.scale, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(king.centerX, king.centerY);
    ctx.rotate(king.angle);
    ctx.scale(king.scaleX, king.scaleY);
    drawKingSprite(size);
    ctx.restore();
  }

  function draw() {
    ctx.clearRect(0, 0, game.width, game.height);
    drawBackground();
    drawGround();

    for (const entity of game.entities) {
      if (entity.type === 'food') drawFood(entity);
      else if (entity.type === 'obstacle') drawObstacle(entity);
      else if (entity.type === 'trampoline') drawTrampoline(entity);
      else if (entity.type === 'power-up') drawPowerUp(entity);
      else if (entity.type === 'floating-platform') drawFloatingPlatform(entity);
      else if (entity.type === 'machine-fragment') drawMachineFragment(entity);
    }

    drawKing();
  }

  function frame(timestamp) {
    const delta = Math.min((timestamp - game.lastFrame) / 1000 || 0, 0.04);
    game.lastFrame = timestamp;
    if (!game.started && !game.over) game.menuIdleTime += delta;
    update(delta);
    draw();
    requestAnimationFrame(frame);
  }

  function resetGame() {
    game.entities = [];
    game.dinner = 0;
    game.machinesJumped = 0;
    game.elapsed = 0;
    game.menuIdleTime = 0;
    game.speed = 330;
    game.groundOffset = 0;
    game.backgroundOffset = 0;
    game.powerUpIn = 0;
    game.powerUpEligible = false;
    game.powerUpTime = 0;
    game.pinkInvincibilityTime = 0;
    game.jumpBoostTime = 0;
    game.deathAnimation = null;
    game.player.x = game.width * 0.18;
    game.player.jumpHeight = 0;
    game.player.velocity = 0;
    game.player.jumpTime = 0;
    game.player.jumpDuration = 0;
    game.player.runPhase = 0;
    game.player.springLaunchDelay = 0;
    game.player.springTargetHeight = 0;
    game.player.onPlatform = null;
    game.player.onObstacle = null;
    game.obstacleIn = randomBetween(1.2, 1.8);
    game.foodIn = randomBetween(2.3, 2.8);
    game.started = false;
    game.over = false;
    game.paused = false;
    pausedVoiceLines = [];
    gameRoot.classList.remove('is-paused');
    pauseMenu.hidden = true;
    renderShopProgress();
    machineCount.textContent = '0';
  }

  function restart() {
    resetGame();
    startGame();
  }

  function returnToMenu() {
    stopMusic();
    stopVoiceLines();
    resetGame();
    gameRoot.classList.remove('is-running', 'is-paused', 'is-shop-open');
    mainMenu.hidden = false;
    shopMenu.hidden = true;
    gameOverPanel.hidden = true;
    startButton.focus();
  }

  function openShop() {
    mainMenu.hidden = true;
    shopMenu.hidden = false;
    gameRoot.classList.add('is-shop-open');
    renderShopProgress();
    gobletUpgradeButton.focus();
  }

  function closeShop() {
    shopMenu.hidden = true;
    mainMenu.hidden = false;
    gameRoot.classList.remove('is-shop-open');
    openShopButton.focus();
  }

  function pauseGame() {
    if (!game.started || game.over || game.paused) return;
    game.paused = true;
    gameRoot.classList.add('is-paused');
    pauseMenu.hidden = false;
    pausedVoiceLines = voiceLines.filter((clip) => !clip.paused && !clip.ended);
    pausedVoiceLines.forEach((clip) => clip.pause());
    backgroundMusic.pause();
    if (audioContext?.state === 'running') {
      audioContext.suspend().catch((error) => {
        console.error('Unable to pause the game audio context.', error);
      });
    }
    resumeButton.focus();
  }

  function resumeGame() {
    if (!game.paused) return;
    game.paused = false;
    gameRoot.classList.remove('is-paused');
    pauseMenu.hidden = true;
    if (audioContext?.state === 'suspended') {
      audioContext.resume().catch((error) => {
        console.error('Unable to resume the game audio context.', error);
      });
    }
    backgroundMusic.play().catch((error) => {
      console.error(`Unable to resume game audio: ${backgroundMusic.src}`, error);
    });
    pausedVoiceLines.forEach((clip) => {
      clip.play().catch((error) => {
        console.error(`Unable to resume game audio: ${clip.src}`, error);
      });
    });
    pausedVoiceLines = [];
  }

  function resetProgress() {
    const confirmed = window.confirm(
      'Reset high scores and all Morshu upgrades? Your saved Dinner balance will be kept.'
    );
    if (!confirmed) return;

    highScores = { machinesJumped: 0, dinner: 0 };
    shopProgress.powerGobletLevel = 0;
    shopProgress.dinnerFrequencyLevel = 0;
    renderHighScores();
    renderShopProgress();
    highScoreStatus.hidden = true;
    shopStatus.hidden = true;

    let saved = true;
    try {
      window.localStorage.setItem(highScoresStorageKey, JSON.stringify(highScores));
      highScoreStatus.textContent = '';
    } catch (error) {
      reportProgressStorageError(error);
      saved = false;
    }
    if (!saveShopProgress()) saved = false;
    if (saved) {
      highScoreStatus.textContent = 'High scores and Morshu upgrades reset. Saved Dinner was kept.';
      highScoreStatus.hidden = false;
    }
  }

  window.addEventListener('resize', resize);
  window.addEventListener('keydown', (event) => {
    if (event.code === 'Escape' && game.started && !game.over) {
      event.preventDefault();
      if (!event.repeat) {
        if (game.paused) resumeGame();
        else pauseGame();
      }
      return;
    }

    if (event.code === 'Space') {
      if (!game.started && !game.over) return;
      event.preventDefault();
      if (!event.repeat) {
        if (game.over) restart();
        else startJump();
      }
      return;
    }

    if (event.code === 'ArrowUp' && game.started && !game.over) {
      event.preventDefault();
      startJump();
    }
  });
  startButton.addEventListener('click', startGame);
  resetProgressButton.addEventListener('click', resetProgress);
  openShopButton.addEventListener('click', openShop);
  closeShopButton.addEventListener('click', closeShop);
  gobletUpgradeButton.addEventListener('click', () => purchaseUpgrade('goblet'));
  foodFrequencyUpgradeButton.addEventListener('click', () => purchaseUpgrade('frequency'));
  restartButton.addEventListener('click', restart);
  mainMenuButton.addEventListener('click', returnToMenu);
  resumeButton.addEventListener('click', resumeGame);
  pauseMainMenuButton.addEventListener('click', returnToMenu);

  loadHighScores();
  loadShopProgress();
  renderHighScores();
  renderShopProgress();
  resize();
  requestAnimationFrame(frame);
})();