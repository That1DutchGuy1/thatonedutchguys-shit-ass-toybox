(() => {
    const canvas = document.querySelector('#game-canvas');
    const ctx = canvas.getContext('2d');
    const overlay = document.querySelector('#screen-overlay');
    const overlayKicker = document.querySelector('#overlay-kicker');
    const overlayTitle = document.querySelector('#overlay-title');
    const overlayCopy = document.querySelector('#overlay-copy');
    const overlayCard = document.querySelector('.overlay-card');
    const startButton = document.querySelector('#start-button');
    const mainMenuButton = document.querySelector('#main-menu-button');
    const resetProgressButton = document.querySelector('#reset-progress-button');
    const shopButton = document.querySelector('#shop-button');
    const shopBackButton = document.querySelector('#shop-back-button');
    const loreButton = document.querySelector('#lore-button');
    const loreBackButton = document.querySelector('#lore-back-button');
    const buyBubbleButton = document.querySelector('#buy-bubble-button');
    const buyLauncherButton = document.querySelector('#buy-launcher-button');
    const buySpeedButton = document.querySelector('#buy-speed-button');
    const buyMagnetButton = document.querySelector('#buy-magnet-button');
    const menuActions = document.querySelector('#menu-actions');
    const shopPanel = document.querySelector('#shop-panel');
    const lorePanel = document.querySelector('#lore-panel');
    const loreContent = document.querySelector('#lore-content');
    const keyHint = document.querySelector('#key-hint');
    const starScore = document.querySelector('#star-score');
    const starBankScore = document.querySelector('#star-bank-score');
    const shopStarBank = document.querySelector('#shop-star-bank');
    const bubbleStageDisplay = document.querySelector('#bubble-upgrade-stage');
    const bubbleUpgradeDescription = document.querySelector('#bubble-upgrade-description');
    const bubbleShopImage = document.querySelector('.upgrade-icon');
    const shopMessage = document.querySelector('#shop-message');
    const launcherStageDisplay = document.querySelector('#launcher-upgrade-stage');
    const launcherUpgradeDescription = document.querySelector('#launcher-upgrade-description');
    const launcherShopImage = document.querySelector('#launcher-upgrade-card .upgrade-icon');
    const launcherShopMessage = document.querySelector('#launcher-shop-message');
    const speedStageDisplay = document.querySelector('#speed-upgrade-stage');
    const speedUpgradeDescription = document.querySelector('#speed-upgrade-description');
    const speedShopMessage = document.querySelector('#speed-shop-message');
    const magnetStageDisplay = document.querySelector('#magnet-upgrade-stage');
    const magnetUpgradeDescription = document.querySelector('#magnet-upgrade-description');
    const magnetShopImage = document.querySelector('#magnet-upgrade-card .upgrade-icon');
    const magnetShopMessage = document.querySelector('#magnet-shop-message');
    const launcherEquipped = document.querySelector('#launcher-equipped');
    const launcherAmmoDisplay = document.querySelector('#launcher-ammo');
    const magnetEquipped = document.querySelector('#magnet-equipped');
    const distanceScore = document.querySelector('#distance-score');
    const runTimeScore = document.querySelector('#run-time-score');
    const highScoreDisplay = document.querySelector('#high-score');
    const themeAudio = document.querySelector('#theme-audio');
    const hitAudio = document.querySelector('#hit-audio');
    const launcherLaunchAudio = document.querySelector('#launcher-launch-audio');
    const explosionAudio = document.querySelector('#explosion-audio');
    const toast = document.querySelector('#game-toast');
    const militaryDialogue = document.querySelector('#space-military-dialogue');
    const militaryDialogueText = document.querySelector('#space-military-dialogue-text');
    const militaryDialogueAnnouncement = document.querySelector('#space-military-dialogue-announcement');
    const militaryDialogueProfileImage = document.querySelector('#space-military-dialogue-profile-image');
    const playerSprite = document.querySelector('#player-sprite');
    const shieldSprite = document.querySelector('#shield-sprite');
    const shieldRainbow = document.querySelector('#shield-rainbow');
    const shieldFlash = document.querySelector('#shield-flash');
    const bubbleShopRainbow = document.querySelector('#bubble-shop-rainbow');

    let WIDTH = window.innerWidth;
    let HEIGHT = window.innerHeight;
    let pixelRatio = 1;
    const PLAYER_IMAGE_WIDTH = 350;
    const PLAYER_IMAGE_HEIGHT = 160;
    const PLAYER_VERTICAL_SPEED = 390;
    const PLAYER_IMAGE_LEFT = -108;
    const PLAYER_RAINBOW_TRAIL_END_X = PLAYER_IMAGE_LEFT + PLAYER_IMAGE_WIDTH * 0.68;
    const SPEED_SPARKLE_SPAWN_INTERVAL = 0.08;
    const SPEED_SPARKLE_COLORS = ['#fff6a6', '#ff9fe3', '#91efff', '#b8ffbd'];
    const SHIELD_SIZE = 122;
    const SHIELD_HIT_RADIUS = SHIELD_SIZE * 0.48;
    const SHIELD_CENTER_X = PLAYER_IMAGE_LEFT + Math.ceil(1220 / 1750 * PLAYER_IMAGE_WIDTH) + 34;
    const PLAYER_MASK_LEFT = Math.ceil(1220 / 1750 * PLAYER_IMAGE_WIDTH);
    const PLAYER_ALPHA_THRESHOLD = 128;
    const BUBBLE_STAGE_COSTS = [100, 150, 200, 250, 1000];
    const BUBBLE_STAGE_COLORS = ['BLUE', 'GREEN', 'ORANGE', 'RED', 'RAINBOW'];
    const BUBBLE_STAGE_HITS = [1, 2, 3, 4, 12];
    const LAUNCHER_STAGE_COSTS = [250, 500];
    const LAUNCHER_STAGE_AMMO = [0, 2, 4];
    const SPEED_UPGRADE_COSTS = [50, 125, 250, 375];
    const SPEED_UPGRADE_BONUSES = [0, 0.15, 0.25, 0.35];
    const SPEED_UPGRADE_MAX_STAGE = SPEED_UPGRADE_COSTS.length - 1;
    const MAGNET_UPGRADE_COSTS = [60, 120, 180, 300];
    const MAGNET_ACTIVE_DURATIONS = [15, 30, 45, 60];
    const MAGNET_PULL_RADII = [125, 190, 260, 340];
    const MAGNET_UPGRADE_MAX_STAGE = MAGNET_UPGRADE_COSTS.length - 1;
    const LAUNCHER_CENTER_X = SHIELD_CENTER_X + 28;
    const LAUNCHER_PICKUP_SIZE = 76;
    const POP_TART_WIDTH = 44;
    const POP_TART_HEIGHT = 33;
    const POP_TART_HIT_RADIUS = 17;
    const POP_TART_SPEED = 520;
    const LAUNCHER_RESPAWN_MIN_DISTANCE = 1200;
    const LAUNCHER_RESPAWN_DISTANCE_RANGE = 800;
    const MAGNET_PICKUP_DISTANCE = 500;
    const MAGNET_PICKUP_SIZE = 70;
    const MAGNET_TARGET_X = PLAYER_IMAGE_LEFT + PLAYER_IMAGE_WIDTH * 0.78;
    const MAGNET_PULL_SPEED = 460;
    const MAGNET_PICKUP_RESPAWN_MIN_DISTANCE = 650;
    const MAGNET_PICKUP_RESPAWN_DISTANCE_RANGE = 550;
    const MAGNET_STAGE_FILTERS = [
        'none',
        'sepia(.9) saturate(2.4) hue-rotate(350deg) brightness(.92)',
        'grayscale(1) brightness(1.45)',
        'sepia(1) saturate(3) hue-rotate(5deg) brightness(1.08)'
    ];
    const SAVED_PROGRESS_KEYS = [
        'nyan-space-high-distance',
        'nyan-space-shop-state',
        'nyan-space-total-stars',
        'nyan-space-bubble-stage'
    ];
    const BUBBLE_FILTERS = [
        'none',
        'none',
        'hue-rotate(-70deg) saturate(1.35)',
        'hue-rotate(-155deg) saturate(1.45)',
        'hue-rotate(-195deg) saturate(5) brightness(1.1) opacity(2.4)',
        'hue-rotate(-195deg) saturate(5) brightness(1.1) opacity(2.4)'
    ];
    const SPACE_MILITARY_WIDTH = 220;
    const SPACE_MILITARY_HEIGHT = 165;
    const SPACE_MILITARY_SLOW_WIDTH = 320;
    const SPACE_MILITARY_SLOW_HEIGHT = 240;
    const SPACE_MILITARY_FAST_SPAWN_CHANCE = 0.2;
    const SPACE_MILITARY_SLOW_SPAWN_CHANCE = 0.06;
    const MAX_LASER_ANGLE = 70 * Math.PI / 180;
    const DISTANCE_METERS_PER_SCROLL_PIXEL = 0.08;
    const SPEED_CAP_DISTANCE = 5000;
    const SCROLL_SPEED_PER_500M = 50;
    const MAX_SCROLL_SPEED = 250 + (SPEED_CAP_DISTANCE / 500) * SCROLL_SPEED_PER_500M;
    const MAX_LASER_SPEED = 620 + (MAX_SCROLL_SPEED - 250) * 1.2;
    const SPACE_MILITARY_SPEED_PER_500M = 60;
    const MILITARY_DIALOGUE_CHARACTERS_PER_SECOND = 48;
    const SPACE_MILITARY_FLEET_START_DISTANCE = 2000;
    const SPACE_MILITARY_FLEET_INTERVAL = 2000;
    const SPACE_MILITARY_FLEET_LENGTH = 1000;
    const SPACE_MILITARY_FLEET_CHANCE = 0.5;
    const SPACE_MILITARY_FLEET_SPAWN_INTERVAL_MIN = 0.9;
    const SPACE_MILITARY_FLEET_SPAWN_INTERVAL_RANGE = 0.6;
    const SPACE_MILITARY_FLEET_AIM_ERROR_MULTIPLIER = 1.2;
    const MILITARY_DIALOGUE_SIGHTING_LINES = [
        'Target acquired! Rainbow cat in visual range.',
        'Eyes on Nyan Cat. Taking the shot!',
        'Visual confirmed - engaging the feline.',
        'This is patrol lead. The cat is in our sights.',
        'Contact! Rainbow trail, bearing ahead!',
        'Patrol unit, visual on the rainbow trail. Intercepting.',
        'There! Nyan Cat, bearing one-seven-zero. Weapons ready.',
        'Target is in range. Keep that cat in our sights.',
        'Command, confirmed visual. Rainbow contact is inbound.',
        'Patrol lead to all units: rainbow trail sighted. Engage on my mark.',
        'Command, visual confirmed. Interceptor squad is moving to intercept.',
        'Pop-tart cat detected! Preparing to engage.',
    ];
    const MILITARY_DIALOGUE_FAST_SIGHTING_LINES = [
        'Fast interceptor inbound on the rainbow trail! Increase fire rate!',
        'Target acquired. Fast squad, open up!',
        'Rainbow contact in range. Interceptor weapons free!',
        'Fast patrol has a firing solution. Keep moving!',
        'Nyan Cat spotted. Interceptor, engage at speed!',
        'Fast interceptor on vector. Locking onto the rainbow now!',
        'Speed advantage confirmed. Fast team, pursue!',
        'Target is moving quickly. Fast interceptors, maintain visual!',
    ];
    const MILITARY_DIALOGUE_SLOW_SIGHTING_LINES = [
        'Heavy cruiser on station. Bringing weapons to bear.',
        'Command, the heavy unit has acquired the rainbow contact.',
        'Slow patrol has eyes on Nyan Cat. Charging the main guns.',
        'Heavy ship entering range. Prepare for a measured shot.',
        'Target confirmed. Cruiser is lining up its red beam.',
        'Cruiser weapons aligned. Stand by to fire.',
        'Heavy cruiser reports a clear shot at the target.',
        'Command, the cruiser is in position. Engaging the rainbow trail.',
    ];
    const SPACE_MILITARY_SHIP_TYPES = {
        regular: {
            width: SPACE_MILITARY_WIDTH,
            height: SPACE_MILITARY_HEIGHT,
            movementMultiplier: 1,
            firingIntervalMultiplier: 1,
            laserSpeedMultiplier: 1,
            laserFilter: 'hue-rotate(180deg)',
            designation: 'interceptor',
            profile: 'assets/misc/space-soldier-profile.png',
            dialogueClass: '',
            sightingLines: MILITARY_DIALOGUE_SIGHTING_LINES
        },
        fast: {
            width: SPACE_MILITARY_WIDTH,
            height: SPACE_MILITARY_HEIGHT,
            movementMultiplier: 1,
            firingIntervalMultiplier: 0.82,
            laserSpeedMultiplier: 1.08,
            laserFilter: 'hue-rotate(28deg)',
            designation: 'fast interceptor',
            profile: 'assets/misc/space-soldier-profile-fast.png',
            dialogueClass: 'is-fast',
            sightingLines: MILITARY_DIALOGUE_FAST_SIGHTING_LINES
        },
        slow: {
            width: SPACE_MILITARY_SLOW_WIDTH,
            height: SPACE_MILITARY_SLOW_HEIGHT,
            movementMultiplier: 0.68,
            firingIntervalMultiplier: 1.45,
            laserSpeedMultiplier: 0.72,
            laserFilter: 'none',
            designation: 'cruiser',
            profile: 'assets/misc/space-soldier-profile-slow.png',
            dialogueClass: 'is-slow',
            sightingLines: MILITARY_DIALOGUE_SLOW_SIGHTING_LINES
        }
    };
    const MILITARY_DIALOGUE_FLEET_LINES = [
        'Command to all patrol units: Nyan Cat has entered our sector. Form up and intercept.',
        "Fleet's deploying now! Interceptors, close ranks!",
        'Fleet operation is live. Keep Nyan Cat in your sights.',
        'All Space Military units, converge on the rainbow trail!',
        'Reinforcements are inbound. Cut off the cat before it escapes!',
        'Patrol fleet, move in! Rainbow contact is approaching.',
        'Command confirms fleet deployment. Weapons teams, prepare to engage.',
        'All interceptors, hold formation and pursue Nyan Cat!',
        'Command has approved the operation. Fleet, close the net around Nyan Cat.',
        'Multiple contacts ahead. Maintain formation and cut off the rainbow trail.',
        'Command, the fleet is in position. Interceptors, engage on my mark.',
    ];
    const MILITARY_DIALOGUE_SHOT_DOWN_LINES = [
        "Our {shipDesignation} is hit! Losing propulsion!",
        'Mayday! The {shipDesignation} is going down!',
        'Incoming pastry - eject, eject!',
        'That pop-tart was armed?!',
        "Control, our {shipDesignation} has been taken out by a cat!",
        'Engine failure! I am losing attitude control!',
        'Direct hit by pastry! Requesting emergency extraction!',
        'Comms are breaking up - ship is coming apart!',
        'One pop-tart took down an entire {shipDesignation}?!',
        'Brace! Our {shipDesignation} is breaking apart!',
        'The {shipDesignation} just took a pastry hit! We are losing systems!',
        'Command, the {shipDesignation} is going down! I repeat, we are going down!',
    ];
    const MILITARY_DIALOGUE_PLAYER_DEATH_LINES = [
        'Confirmed kill on Nyan Cat. Patrol, stand down.',
        'Rainbow contact neutralized. Sector secure.',
        'Target is down. Good work, patrol.',
        'Nyan Cat is no longer a threat. Return to formation.',
        'Target eliminated. Nyan Cat is confirmed down.',
        'Visual lost. Nyan Cat is confirmed down.',
        "That's the end of the rainbow trail. Sector is clear.",
        'Threat neutralized. All units, cease fire.',
        'Command, Nyan Cat is no longer moving. Confirmed.',
        'Target eliminated. Confirm the rainbow trail is extinguished.',
        'Command, no movement from Nyan Cat. Marking the sector clear.',
        'Patrol, Nyan Cat is down. Return to base.',
    ];
    const MILITARY_DIALOGUE_ASTEROID_DEATH_LINES = [
        'Asteroid impact confirmed. Nyan Cat is down.',
        'Asteroid collision confirmed. Nyan Cat did not survive.',
        'Impact report: the asteroid destroyed Nyan Cat.',
        'Debris confirms Nyan Cat was lost to the asteroid.',
        'Nyan Cat is down following an asteroid strike.',
        'Asteroid collision confirmed. Rainbow cat is no longer operational.',
        'Impact with space rock confirmed. Nyan Cat is lost.',
        'The asteroid strike ended the chase. No sign of survival.',
        'Command, Nyan Cat is down after an asteroid impact. Confirmed.',
    ];
    const LASER_WIDTH = 54;
    const LASER_HEIGHT = 12;
    const playerMaskCanvas = document.createElement('canvas');
    playerMaskCanvas.width = PLAYER_IMAGE_WIDTH;
    playerMaskCanvas.height = PLAYER_IMAGE_HEIGHT;
    const playerMaskContext = playerMaskCanvas.getContext('2d', { willReadFrequently: true });
    const spaceMilitaryMaskCanvas = document.createElement('canvas');
    spaceMilitaryMaskCanvas.width = SPACE_MILITARY_WIDTH;
    spaceMilitaryMaskCanvas.height = SPACE_MILITARY_HEIGHT;
    const spaceMilitaryMaskContext = spaceMilitaryMaskCanvas.getContext('2d', { willReadFrequently: true });
    const laserSpriteCanvas = document.createElement('canvas');
    laserSpriteCanvas.width = LASER_WIDTH;
    laserSpriteCanvas.height = LASER_HEIGHT;
    const laserSpriteContext = laserSpriteCanvas.getContext('2d', { willReadFrequently: true });
    const laserGradient = laserSpriteContext.createLinearGradient(0, 0, 0, LASER_HEIGHT);
    laserGradient.addColorStop(0, 'rgba(255, 35, 65, 0)');
    laserGradient.addColorStop(0.2, 'rgba(255, 35, 65, 0.4)');
    laserGradient.addColorStop(0.4, 'rgba(255, 75, 90, 0.95)');
    laserGradient.addColorStop(0.6, 'rgba(255, 75, 90, 0.95)');
    laserGradient.addColorStop(0.8, 'rgba(255, 35, 65, 0.4)');
    laserGradient.addColorStop(1, 'rgba(255, 35, 65, 0)');
    laserSpriteContext.fillStyle = laserGradient;
    laserSpriteContext.fillRect(0, 0, LASER_WIDTH, LASER_HEIGHT);
    laserSpriteContext.fillStyle = 'rgba(255, 240, 240, 0.95)';
    laserSpriteContext.fillRect(0, 5, LASER_WIDTH, 2);
    const laserPixels = laserSpriteContext.getImageData(0, 0, LASER_WIDTH, LASER_HEIGHT).data;
    const laserHitPoints = [];

    for (let y = 0; y < LASER_HEIGHT; y++) {
        for (let x = 0; x < LASER_WIDTH; x++) {
            if (laserPixels[(y * LASER_WIDTH + x) * 4 + 3] >= PLAYER_ALPHA_THRESHOLD) {
                laserHitPoints.push({ x: x + 0.5, y: y + 0.5 });
            }
        }
    }

    function updateLauncherVisual() {
        const visible = launcherAmmo > 0 && (state === 'playing' || state === 'paused');
        launcherEquipped.hidden = !visible;
        if (!visible) return;

        launcherEquipped.style.left = `${LAUNCHER_CENTER_X}px`;
        launcherEquipped.style.top = `${playerY + Math.sin(elapsed * 5) * 4}px`;
        launcherAmmoDisplay.textContent = String(launcherAmmo);
    }

    function updateMagnetVisual() {
        const visible = magnetActiveTimer > 0 && magnetStage >= 0
            && (state === 'playing' || state === 'paused');
        magnetEquipped.hidden = !visible;
        if (!visible) return;

        magnetEquipped.style.left = `${MAGNET_TARGET_X}px`;
        magnetEquipped.style.top = `${playerY + Math.sin(elapsed * 5) * 4}px`;
        magnetEquipped.style.filter = MAGNET_STAGE_FILTERS[magnetStage];
    }

    const asteroidImage = new Image();
    const starImage = new Image();
    const backgroundImage = new Image();
    const spaceMilitaryImages = {
        regular: new Image(),
        fast: new Image(),
        slow: new Image()
    };
    const launcherImage = new Image();
    const popTartImage = new Image();
    const magnetImage = new Image();
    asteroidImage.src = 'assets/obstacles/asteroid.png';
    starImage.src = 'assets/collectables/star.png';
    backgroundImage.src = 'assets/background/milky-way.png';
    spaceMilitaryImages.regular.src = 'assets/obstacles/regular-spaceship.png';
    spaceMilitaryImages.fast.src = 'assets/obstacles/fast-shooting-spaceship.png';
    spaceMilitaryImages.slow.src = 'assets/obstacles/big-slow-spaceship.png';
    launcherImage.src = 'assets/items/pop-tart-launcher.png';
    popTartImage.src = 'assets/items/pop-tart.png';
    magnetImage.src = 'assets/items/star-magnet.png';

    const keys = new Set();
    let state = 'ready';
    let playerY = HEIGHT * 0.5;
    let elapsed = 0;
    let speedSparkleSpawnTimer = 0;
    let distance = 0;
    let stars = 0;
    let backgroundOffset = 0;
    let obstacleTimer = 1.2;
    let starTimer = 0.8;
    let spaceMilitarySpawnTimer = 0;
    let nextSpaceMilitaryFleetDistance = SPACE_MILITARY_FLEET_START_DISTANCE;
    let spaceMilitaryFleetEndDistance = 0;
    let lastFrame = 0;
    let toastTimer = 0;
    let obstacles = [];
    let collectibles = [];
    let spaceMilitaryShips = [];
    let lasers = [];
    let popTarts = [];
    let droppedLaunchers = [];
    let droppedMagnets = [];
    let launcherPickup = null;
    let launcherNextPickupDistance = 1500;
    let launcherAmmo = 0;
    let magnetPickup = null;
    let magnetNextPickupDistance = MAGNET_PICKUP_DISTANCE;
    let magnetActiveTimer = 0;
    let particles = [];
    let playerHitPoints = [];
    let playerHitBitmap = new Uint8Array(PLAYER_IMAGE_WIDTH * PLAYER_IMAGE_HEIGHT);
    let previousPlayerAlpha = null;
    let playerMaskUnavailable = false;
    const spaceMilitaryHitBitmaps = {
        regular: new Uint8Array(SPACE_MILITARY_WIDTH * SPACE_MILITARY_HEIGHT),
        fast: new Uint8Array(SPACE_MILITARY_WIDTH * SPACE_MILITARY_HEIGHT),
        slow: new Uint8Array(SPACE_MILITARY_WIDTH * SPACE_MILITARY_HEIGHT)
    };
    const spaceMilitaryMaskReady = { regular: false, fast: false, slow: false };
    let bubbleStage = 0;
    let launcherStage = 0;
    let speedUpgradeStage = -1;
    let magnetStage = -1;
    let shieldHitsRemaining = 0;
    let soundContext = null;
    let highScore = 0;
    let starBank = 0;
    let shopOpen = false;
    let loreOpen = false;
    let militaryDialogueCooldown = 0;
    let hasShownFirstSpaceMilitarySighting = false;
    let militaryDialogueTimer = 0;
    let militaryDialogueProgress = 0;
    let militaryDialogueMessage = '';
    let lastMilitaryDialogueKind = '';
    let lastMilitaryDialogueMessage = '';
    let shopStorageFailed = false;

    try {
        const savedHighScore = Number(localStorage.getItem('nyan-space-high-distance'));
        const savedShopState = JSON.parse(localStorage.getItem('nyan-space-shop-state') || 'null');
        highScore = Number.isFinite(savedHighScore) ? Math.max(0, Math.floor(savedHighScore)) : 0;
        if (savedShopState && Number.isFinite(savedShopState.starBank) && Number.isFinite(savedShopState.bubbleStage)) {
            starBank = Math.max(0, Math.floor(savedShopState.starBank));
            bubbleStage = Math.min(BUBBLE_STAGE_COSTS.length, Math.max(0, Math.floor(savedShopState.bubbleStage)));
            launcherStage = Number.isFinite(savedShopState.launcherStage)
                ? Math.min(LAUNCHER_STAGE_COSTS.length, Math.max(0, Math.floor(savedShopState.launcherStage)))
                : 0;
            speedUpgradeStage = Number.isFinite(savedShopState.speedUpgradeStage)
                ? Math.min(SPEED_UPGRADE_MAX_STAGE, Math.max(-1, Math.floor(savedShopState.speedUpgradeStage)))
                : -1;
            magnetStage = Number.isFinite(savedShopState.magnetStage)
                ? Math.min(MAGNET_UPGRADE_MAX_STAGE, Math.max(-1, Math.floor(savedShopState.magnetStage)))
                : -1;
        } else {
            const savedStars = Number(localStorage.getItem('nyan-space-total-stars'));
            const savedStage = Number(localStorage.getItem('nyan-space-bubble-stage'));
            starBank = Number.isFinite(savedStars) ? Math.max(0, Math.floor(savedStars)) : 0;
            bubbleStage = Number.isFinite(savedStage)
                ? Math.min(BUBBLE_STAGE_COSTS.length, Math.max(0, Math.floor(savedStage)))
                : 0;
        }
    } catch (error) {
        console.warn('Could not load saved game progress:', error);
    }

    highScoreDisplay.textContent = String(highScore).padStart(3, '0');
    starBankScore.textContent = String(starBank).padStart(3, '0');
    shopStarBank.textContent = String(starBank).padStart(3, '0');

    function resizeCanvas() {
        WIDTH = window.innerWidth;
        HEIGHT = window.innerHeight;
        pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(WIDTH * pixelRatio);
        canvas.height = Math.round(HEIGHT * pixelRatio);
        ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
        playerY = Math.max(50, Math.min(HEIGHT - 50, playerY));
    }

    function showToast(message) {
        toast.textContent = message;
        toast.classList.add('is-visible');
        toastTimer = 1.25;
    }

    function updateRunTimeDisplay() {
        const totalSeconds = Math.floor(elapsed);
        const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
        const seconds = String(totalSeconds % 60).padStart(2, '0');
        const formattedTime = `${minutes}:${seconds}`;
        if (runTimeScore.textContent !== formattedTime) runTimeScore.textContent = formattedTime;
    }

    function updateShopUI() {
        const displayStage = Math.max(1, bubbleStage);

        shopStarBank.textContent = String(starBank).padStart(3, '0');
        bubbleShopImage.style.filter = BUBBLE_FILTERS[displayStage];
        bubbleShopRainbow.hidden = displayStage !== BUBBLE_STAGE_COSTS.length;
        if (bubbleStage === BUBBLE_STAGE_COSTS.length) {
            bubbleStageDisplay.textContent = `MAX STAGE ${bubbleStage} / ${BUBBLE_STAGE_COSTS.length}`;
            bubbleUpgradeDescription.textContent = 'Rainbow layer lasts 8 hits, then the red-to-blue sequence adds 4 more.';
            buyBubbleButton.textContent = 'MAX STAGE REACHED';
            buyBubbleButton.disabled = true;
            shopMessage.textContent = 'Your bubble refills at the start of each flight.';
        } else {
            if (bubbleStage === 0) {
                bubbleStageDisplay.textContent = `LOCKED · STAGE 0 / ${BUBBLE_STAGE_COSTS.length}`;
                bubbleUpgradeDescription.textContent = 'Unlock a blue bubble that absorbs 1 hit per flight.';
            } else {
                const ownedColor = BUBBLE_STAGE_COLORS[bubbleStage - 1];
                const ownedHits = BUBBLE_STAGE_HITS[bubbleStage - 1];
                bubbleStageDisplay.textContent = `OWNED · STAGE ${bubbleStage} / ${BUBBLE_STAGE_COSTS.length}`;
                bubbleUpgradeDescription.textContent = `${ownedColor} bubble absorbs ${ownedHits} ${ownedHits === 1 ? 'hit' : 'hits'} per flight.`;
            }

            const cost = BUBBLE_STAGE_COSTS[bubbleStage];
            const nextColor = BUBBLE_STAGE_COLORS[bubbleStage];
            const nextHits = BUBBLE_STAGE_HITS[bubbleStage];
            const nextBenefit = bubbleStage === 4
                ? '8 rainbow hits, then 4 more through the red-to-blue sequence'
                : `${nextHits} hit${nextHits === 1 ? '' : 's'} per flight`;
            buyBubbleButton.textContent = `${bubbleStage === 0 ? 'UNLOCK' : 'UPGRADE'} TO ${nextColor} · ${cost} STARS`;
            buyBubbleButton.disabled = starBank < cost || shopStorageFailed;
            shopMessage.textContent = shopStorageFailed
                ? 'Purchases are unavailable because progress cannot be saved.'
                : starBank < cost
                    ? `Collect ${cost - starBank} more stars for ${nextBenefit}.`
                    : `Next stage: ${nextColor.toLowerCase()} bubble · ${nextBenefit}.`;
        }

        launcherShopImage.style.filter = 'none';
        if (launcherStage >= LAUNCHER_STAGE_COSTS.length) {
            launcherStageDisplay.textContent = 'MAX STAGE 2 / 2';
            launcherUpgradeDescription.textContent = 'Launcher pickups appear after 1,500 m and carry 4 pop-tarts.';
            buyLauncherButton.textContent = 'MAX STAGE REACHED';
            buyLauncherButton.disabled = true;
            launcherShopMessage.textContent = 'Launcher pickups appear after 1,500 m, then rarely after each one is ditched.';
        } else {
            const ammo = LAUNCHER_STAGE_AMMO[launcherStage + 1];
            if (launcherStage === 0) {
                launcherStageDisplay.textContent = 'LOCKED · STAGE 0 / 2';
                launcherUpgradeDescription.textContent = 'Unlock launcher pickups after 1,500 m. Each launcher has 2 pop-tarts.';
            } else {
                launcherStageDisplay.textContent = 'OWNED · STAGE 1 / 2';
                launcherUpgradeDescription.textContent = 'Launcher pickups appear after 1,500 m and carry 2 pop-tarts.';
            }

            const cost = LAUNCHER_STAGE_COSTS[launcherStage];
            buyLauncherButton.textContent = `${launcherStage === 0 ? 'UNLOCK' : 'UPGRADE'} LAUNCHER · ${cost} STARS`;
            buyLauncherButton.disabled = starBank < cost || shopStorageFailed;
            launcherShopMessage.textContent = shopStorageFailed
                ? 'Purchases are unavailable because progress cannot be saved.'
                : starBank < cost
                    ? `Collect ${cost - starBank} more stars for ${ammo} shots per launcher.`
                    : `Next stage: ${ammo} pop-tarts per launcher.`;
        }

        const currentSpeedBonus = speedUpgradeStage < 0 ? 0 : SPEED_UPGRADE_BONUSES[speedUpgradeStage];
        if (speedUpgradeStage === SPEED_UPGRADE_MAX_STAGE) {
            speedStageDisplay.textContent = `MAX STAGE ${speedUpgradeStage} / ${SPEED_UPGRADE_MAX_STAGE}`;
            speedUpgradeDescription.textContent = 'Vertical movement speed is 35% above default and leaves a sparkle trail.';
            buySpeedButton.textContent = 'MAX STAGE REACHED';
            buySpeedButton.disabled = true;
            speedShopMessage.textContent = 'A sparkling rainbow trail follows Nyan Cat.';
        } else {
            if (speedUpgradeStage < 0) {
                speedStageDisplay.textContent = `LOCKED · STAGE 0 / ${SPEED_UPGRADE_MAX_STAGE}`;
                speedUpgradeDescription.textContent = 'Stage 0 unlocks the upgrade but has no speed bonus.';
            } else {
                speedStageDisplay.textContent = `OWNED · STAGE ${speedUpgradeStage} / ${SPEED_UPGRADE_MAX_STAGE}`;
                speedUpgradeDescription.textContent = speedUpgradeStage === 0
                    ? 'Stage 0 is unlocked; vertical speed is unchanged.'
                    : `Vertical movement speed is ${Math.round(currentSpeedBonus * 100)}% above default.`;
            }

            const nextStage = speedUpgradeStage + 1;
            const cost = SPEED_UPGRADE_COSTS[nextStage];
            const nextBonus = SPEED_UPGRADE_BONUSES[nextStage];
            const nextBenefit = nextStage === 0
                ? 'Stage 0 unlocks the upgrade without a speed bonus'
                : `+${Math.round((nextBonus - currentSpeedBonus) * 100)}% of default speed (${Math.round(nextBonus * 100)}% total)`;
            buySpeedButton.textContent = speedUpgradeStage < 0
                ? `UNLOCK SPEED · ${cost} STARS`
                : `UPGRADE TO STAGE ${nextStage} · ${cost} STARS`;
            buySpeedButton.disabled = starBank < cost || shopStorageFailed;
            speedShopMessage.textContent = shopStorageFailed
                ? 'Purchases are unavailable because progress cannot be saved.'
                : starBank < cost
                    ? `Collect ${cost - starBank} more stars for ${nextBenefit}.`
                    : `Next stage: ${nextBenefit}.`;
        }

        magnetShopImage.style.filter = magnetStage < 0
            ? MAGNET_STAGE_FILTERS[0]
            : MAGNET_STAGE_FILTERS[magnetStage];
        if (magnetStage === MAGNET_UPGRADE_MAX_STAGE) {
            magnetStageDisplay.textContent = `MAX STAGE ${magnetStage} / ${MAGNET_UPGRADE_MAX_STAGE}`;
            magnetUpgradeDescription.textContent = `Gold magnet pulls stars within ${MAGNET_PULL_RADII[magnetStage]} px for ${MAGNET_ACTIVE_DURATIONS[magnetStage]} seconds.`;
            buyMagnetButton.textContent = 'MAX STAGE REACHED';
            buyMagnetButton.disabled = true;
            magnetShopMessage.textContent = 'Magnet pickups appear from 500 m onward.';
        } else {
            const nextStage = magnetStage + 1;
            const nextCost = MAGNET_UPGRADE_COSTS[nextStage];
            const nextDuration = MAGNET_ACTIVE_DURATIONS[nextStage];
            const nextRadius = MAGNET_PULL_RADII[nextStage];
            if (magnetStage < 0) {
                magnetStageDisplay.textContent = `LOCKED · STAGE 0 / ${MAGNET_UPGRADE_MAX_STAGE}`;
                magnetUpgradeDescription.textContent = `Unlock magnet pickups from 500 m. Stage 0 lasts ${nextDuration} seconds.`;
            } else {
                const stageColor = ['base', 'bronze', 'silver', 'gold'][magnetStage];
                magnetStageDisplay.textContent = `OWNED · STAGE ${magnetStage} / ${MAGNET_UPGRADE_MAX_STAGE}`;
                magnetUpgradeDescription.textContent = `${stageColor[0].toUpperCase()}${stageColor.slice(1)} magnet pulls stars within ${MAGNET_PULL_RADII[magnetStage]} px for ${MAGNET_ACTIVE_DURATIONS[magnetStage]} seconds.`;
            }

            buyMagnetButton.textContent = magnetStage < 0
                ? `UNLOCK MAGNET · ${nextCost} STARS`
                : `UPGRADE TO STAGE ${nextStage} · ${nextCost} STARS`;
            buyMagnetButton.disabled = starBank < nextCost || shopStorageFailed;
            magnetShopMessage.textContent = shopStorageFailed
                ? 'Purchases are unavailable because progress cannot be saved.'
                : starBank < nextCost
                    ? `Collect ${nextCost - starBank} more stars for ${nextRadius} px of pull for ${nextDuration} seconds.`
                    : `Next stage: ${nextRadius} px pull radius for ${nextDuration} seconds.`;
        }
    }

    function saveShopState(
        nextStarBank = starBank,
        nextBubbleStage = bubbleStage,
        nextLauncherStage = launcherStage,
        nextSpeedUpgradeStage = speedUpgradeStage,
        nextMagnetStage = magnetStage
    ) {
        if (shopStorageFailed) return false;
        try {
            localStorage.setItem('nyan-space-shop-state', JSON.stringify({
                starBank: nextStarBank,
                bubbleStage: nextBubbleStage,
                launcherStage: nextLauncherStage,
                speedUpgradeStage: nextSpeedUpgradeStage,
                magnetStage: nextMagnetStage
            }));
            return true;
        } catch (error) {
            shopStorageFailed = true;
            console.warn('Could not save shop progress:', error);
            showToast('Shop progress could not be saved in this browser.');
            updateShopUI();
            return false;
        }
    }

    function purchaseBubbleStage() {
        if (bubbleStage >= BUBBLE_STAGE_COSTS.length) return;
        const cost = BUBBLE_STAGE_COSTS[bubbleStage];
        if (starBank < cost) return;

        const nextStarBank = starBank - cost;
        const nextBubbleStage = bubbleStage + 1;
        if (!saveShopState(nextStarBank, nextBubbleStage)) return;

        starBank = nextStarBank;
        bubbleStage = nextBubbleStage;
        starBankScore.textContent = String(starBank).padStart(3, '0');
        updateShopUI();
        shopMessage.textContent = `${BUBBLE_STAGE_COLORS[bubbleStage - 1]} bubble unlocked! It refills each flight.`;
    }

    function purchaseLauncherStage() {
        if (launcherStage >= LAUNCHER_STAGE_COSTS.length) return;
        const cost = LAUNCHER_STAGE_COSTS[launcherStage];
        if (starBank < cost) return;

        const nextStarBank = starBank - cost;
        const nextLauncherStage = launcherStage + 1;
        if (!saveShopState(nextStarBank, bubbleStage, nextLauncherStage)) return;

        starBank = nextStarBank;
        launcherStage = nextLauncherStage;
        starBankScore.textContent = String(starBank).padStart(3, '0');
        updateShopUI();
        launcherShopMessage.textContent = `Pop-Tart Launcher ${launcherStage === 1 ? 'unlocked' : 'upgraded'}!`;
    }

    function purchaseSpeedUpgrade() {
        if (speedUpgradeStage >= SPEED_UPGRADE_MAX_STAGE) return;

        const nextSpeedUpgradeStage = speedUpgradeStage + 1;
        const cost = SPEED_UPGRADE_COSTS[nextSpeedUpgradeStage];
        if (starBank < cost) return;

        const nextStarBank = starBank - cost;
        if (!saveShopState(nextStarBank, bubbleStage, launcherStage, nextSpeedUpgradeStage)) return;

        const previousBonus = speedUpgradeStage < 0 ? 0 : SPEED_UPGRADE_BONUSES[speedUpgradeStage];
        speedUpgradeStage = nextSpeedUpgradeStage;
        starBank = nextStarBank;
        starBankScore.textContent = String(starBank).padStart(3, '0');
        updateShopUI();
        speedShopMessage.textContent = speedUpgradeStage === 0
            ? 'Stage 0 unlocked. It has no effect yet.'
            : `Vertical speed increased by ${Math.round((SPEED_UPGRADE_BONUSES[speedUpgradeStage] - previousBonus) * 100)}% of default (${Math.round(SPEED_UPGRADE_BONUSES[speedUpgradeStage] * 100)}% total).`;
    }

    function purchaseMagnetUpgrade() {
        if (magnetStage >= MAGNET_UPGRADE_MAX_STAGE) return;

        const nextMagnetStage = magnetStage + 1;
        const cost = MAGNET_UPGRADE_COSTS[nextMagnetStage];
        if (starBank < cost) return;

        const nextStarBank = starBank - cost;
        if (!saveShopState(nextStarBank, bubbleStage, launcherStage, speedUpgradeStage, nextMagnetStage)) return;

        magnetStage = nextMagnetStage;
        starBank = nextStarBank;
        starBankScore.textContent = String(starBank).padStart(3, '0');
        updateShopUI();
        magnetShopMessage.textContent = magnetStage === 0
            ? 'Star Magnet unlocked! Find a pickup from 500 m onward.'
            : `Star Magnet upgraded to ${['', 'bronze', 'silver', 'gold'][magnetStage]}.`;
    }

    function hideMilitaryDialogue() {
        militaryDialogue.hidden = true;
        militaryDialogue.classList.remove('is-visible', 'is-typing');
        militaryDialogueText.textContent = '';
        militaryDialogueTimer = 0;
        militaryDialogueProgress = 0;
        militaryDialogueMessage = '';
    }

    function showMilitaryDialogue(kind, shipType = 'regular') {
        const isDeath = kind === 'playerKilled' || kind === 'asteroidDeath';
        if (state !== 'playing' && !(state === 'over' && isDeath)) return;

        const shipDefinition = SPACE_MILITARY_SHIP_TYPES[shipType] || SPACE_MILITARY_SHIP_TYPES.regular;
        const isShotDown = kind === 'shotDown';
        const isFleet = kind === 'fleet';
        if (kind === 'sighting' && spaceMilitaryFleetEndDistance > 0) return;
        const isFirstSighting = kind === 'sighting' && !hasShownFirstSpaceMilitarySighting;
        if (kind === 'sighting' && !isFirstSighting
            && (militaryDialogueCooldown > 0 || Math.random() > 0.58)) return;
        if (isShotDown && lastMilitaryDialogueKind === 'shotDown' && militaryDialogueCooldown > 0) return;

        let lines;
        if (kind === 'sighting') lines = shipDefinition.sightingLines;
        else if (isFleet) lines = MILITARY_DIALOGUE_FLEET_LINES;
        else if (isShotDown) lines = MILITARY_DIALOGUE_SHOT_DOWN_LINES;
        else if (kind === 'playerKilled') lines = MILITARY_DIALOGUE_PLAYER_DEATH_LINES;
        else if (kind === 'asteroidDeath') lines = MILITARY_DIALOGUE_ASTEROID_DEATH_LINES;
        else return;

        const selectedLineIndex = Math.floor(Math.random() * lines.length);
        let message = lines[selectedLineIndex].replaceAll('{shipDesignation}', shipDefinition.designation);
        if (message === lastMilitaryDialogueMessage) {
            message = lines[(selectedLineIndex + 1) % lines.length]
                .replaceAll('{shipDesignation}', shipDefinition.designation);
        }

        lastMilitaryDialogueMessage = message;
        lastMilitaryDialogueKind = kind;
        if (isFirstSighting) hasShownFirstSpaceMilitarySighting = true;
        militaryDialogueMessage = message;
        militaryDialogueProgress = 0;
        militaryDialogueTimer = message.length / MILITARY_DIALOGUE_CHARACTERS_PER_SECOND + 1.8;
        militaryDialogueCooldown = isShotDown ? 4 + Math.random() * 2 : isDeath ? 0 : 10 + Math.random() * 5;
        militaryDialogueProfileImage.src = shipDefinition.profile;
        militaryDialogue.classList.toggle('is-fast', shipDefinition.dialogueClass === 'is-fast');
        militaryDialogue.classList.toggle('is-slow', shipDefinition.dialogueClass === 'is-slow');
        militaryDialogueText.textContent = '';
        militaryDialogueAnnouncement.textContent = message;
        militaryDialogue.hidden = false;
        militaryDialogue.classList.add('is-visible', 'is-typing');
    }

    function updateMilitaryDialogue(delta) {
        militaryDialogueCooldown = Math.max(0, militaryDialogueCooldown - delta);
        if (militaryDialogueTimer <= 0) return;

        militaryDialogueTimer -= delta;
        militaryDialogueProgress = Math.min(
            militaryDialogueMessage.length,
            militaryDialogueProgress + MILITARY_DIALOGUE_CHARACTERS_PER_SECOND * delta
        );
        militaryDialogueText.textContent = militaryDialogueMessage.slice(0, Math.floor(militaryDialogueProgress));
        if (militaryDialogueProgress >= militaryDialogueMessage.length) {
            militaryDialogue.classList.remove('is-typing');
        }
        if (militaryDialogueTimer <= 0) hideMilitaryDialogue();
    }

    function showOverlay(mode) {
        hideMilitaryDialogue();
        if (mode === 'lore') {
            shopOpen = false;
            loreOpen = true;
            resetProgressButton.hidden = true;
            menuActions.hidden = true;
            shopPanel.hidden = true;
            lorePanel.hidden = false;
            keyHint.hidden = true;
            overlayCard.classList.remove('is-shop');
            overlayCard.classList.add('is-lore');
            overlayCopy.hidden = true;
            overlayKicker.textContent = 'THE COSMIC ARCHIVES';
            overlayTitle.textContent = 'GALACTIC LORE';
            loadLore();
            overlay.classList.remove('is-hidden');
            return;
        }

        if (mode === 'shop') {
            shopOpen = true;
            loreOpen = false;
            resetProgressButton.hidden = true;
            menuActions.hidden = true;
            shopPanel.hidden = false;
            lorePanel.hidden = true;
            keyHint.hidden = true;
            overlayCard.classList.remove('is-lore');
            overlayCard.classList.add('is-shop');
            overlayCopy.hidden = false;
            overlayKicker.textContent = 'STAR POWER EXCHANGE';
            overlayTitle.textContent = 'UPGRADE SHOP';
            overlayCopy.textContent = 'Spend saved stars to upgrade your bubble, launcher, vertical speed, and star magnet.';
            updateShopUI();
            overlay.classList.remove('is-hidden');
            return;
        }

        shopOpen = false;
        loreOpen = false;
        resetProgressButton.hidden = mode !== 'ready';
        menuActions.hidden = false;
        shopButton.hidden = mode !== 'ready' && mode !== 'over';
        loreButton.hidden = mode !== 'ready';
        mainMenuButton.hidden = mode !== 'over';
        shopPanel.hidden = true;
        lorePanel.hidden = true;
        keyHint.hidden = false;
        overlayCard.classList.remove('is-lore');
        overlayCard.classList.remove('is-shop');
        overlayCopy.hidden = false;
        const content = {
            ready: ['READY, POP-TART CAT?', "NYAN NYAN NYAN!", 'Fly through the galaxy, scoop up stars, and steer clear of those asteroids! Oh, and watch out for the Space Military! You\'re wanted for committing space war crimes!', 'START ADVENTURE'],
            paused: ['NYAN PAUSED', 'TAKE A POP-TART BREAK', 'Your cosmic cruise is on hold! Pick up where you left off when you are ready!', 'RESUME FLIGHT'],
            over: ['NYAN COMPLETE', 'NICE NYANNING!', `You travelled ${Math.floor(distance)} m and collected ${stars} ${stars === 1 ? 'star' : 'stars'}. Ready for more of that annoying song?`, 'FLY AGAIN']
        }[mode];
        [overlayKicker.textContent, overlayTitle.textContent, overlayCopy.textContent, startButton.firstChild.textContent] = content;
        overlay.classList.remove('is-hidden');
    }

    function beginGame() {
        state = 'playing';
        hideMilitaryDialogue();
        militaryDialogueCooldown = 0;
        hasShownFirstSpaceMilitarySighting = false;
        resetProgressButton.hidden = true;
        playerSprite.src = 'assets/nyan-cat/nyan-cat.gif';
        if (!playerMaskUnavailable) {
            previousPlayerAlpha = null;
            playerHitPoints = [];
            playerHitBitmap.fill(0);
        }
        hitAudio.pause();
        hitAudio.currentTime = 0;
        shieldHitsRemaining = bubbleStage > 0 ? BUBBLE_STAGE_HITS[bubbleStage - 1] : 0;
        shieldFlash.classList.remove('is-flashing');
        shieldFlash.hidden = true;
        updateShieldVisual();
        playerY = HEIGHT * 0.5;
        elapsed = 0;
        updateRunTimeDisplay();
        speedSparkleSpawnTimer = 0;
        distance = 0;
        stars = 0;
        obstacleTimer = 1.25;
        starTimer = 0.6;
        spaceMilitarySpawnTimer = 0;
        nextSpaceMilitaryFleetDistance = SPACE_MILITARY_FLEET_START_DISTANCE;
        spaceMilitaryFleetEndDistance = 0;
        obstacles = [];
        collectibles = [];
        spaceMilitaryShips = [];
        lasers = [];
        popTarts = [];
        droppedLaunchers = [];
        droppedMagnets = [];
        launcherPickup = null;
        launcherNextPickupDistance = 1500;
        launcherAmmo = 0;
        magnetPickup = null;
        magnetNextPickupDistance = MAGNET_PICKUP_DISTANCE;
        magnetActiveTimer = 0;
        particles = [];
        keys.clear();
        starScore.textContent = '000';
        distanceScore.textContent = '0';
        updateLauncherVisual();
        updateMagnetVisual();
        overlay.classList.add('is-hidden');
        startMusic();
        lastFrame = performance.now();
    }

    async function startMusic() {
        if (!themeAudio.paused) return;
        try {
            await themeAudio.play();
        } catch (error) {
            console.warn('Could not start the Nyan Cat theme:', error);
            showToast('Music could not start. Try starting the adventure again.');
        }
    }

    function initializeSpaceMilitaryHitboxes() {
        for (const [type, image] of Object.entries(spaceMilitaryImages)) {
            if (spaceMilitaryMaskReady[type] || !image.complete || !image.naturalWidth) continue;

            const hitBitmap = spaceMilitaryHitBitmaps[type];
            let data;
            try {
                spaceMilitaryMaskContext.clearRect(0, 0, SPACE_MILITARY_WIDTH, SPACE_MILITARY_HEIGHT);
                spaceMilitaryMaskContext.drawImage(image, 0, 0, SPACE_MILITARY_WIDTH, SPACE_MILITARY_HEIGHT);
                data = spaceMilitaryMaskContext.getImageData(0, 0, SPACE_MILITARY_WIDTH, SPACE_MILITARY_HEIGHT).data;
            } catch (error) {
                console.error(`Could not read the Space Military ${type} ship alpha mask:`, error);
                showToast('Ship pixel hitbox unavailable; using its visible outline.');
                hitBitmap.fill(0);
                for (let y = 43; y <= 122; y++) {
                    for (let x = 0; x < SPACE_MILITARY_WIDTH; x++) {
                        hitBitmap[y * SPACE_MILITARY_WIDTH + x] = 1;
                    }
                }
                spaceMilitaryMaskReady[type] = true;
                continue;
            }

            hitBitmap.fill(0);
            for (let y = 0; y < SPACE_MILITARY_HEIGHT; y++) {
                for (let x = 0; x < SPACE_MILITARY_WIDTH; x++) {
                    if (data[(y * SPACE_MILITARY_WIDTH + x) * 4 + 3] >= PLAYER_ALPHA_THRESHOLD) {
                        hitBitmap[y * SPACE_MILITARY_WIDTH + x] = 1;
                    }
                }
            }
            spaceMilitaryMaskReady[type] = true;
        }
    }

    function playLaserSound() {
        const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextConstructor) {
            console.warn('Web Audio is unavailable; Space Military laser sound cannot play.');
            return;
        }

        try {
            if (!soundContext) soundContext = new AudioContextConstructor();
            if (soundContext.state === 'suspended') {
                soundContext.resume().catch(error => console.warn('Could not resume laser audio:', error));
            }
            const now = soundContext.currentTime;
            const oscillator = soundContext.createOscillator();
            const gain = soundContext.createGain();
            oscillator.type = 'sawtooth';
            oscillator.frequency.setValueAtTime(960, now);
            oscillator.frequency.exponentialRampToValueAtTime(180, now + 0.16);
            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.exponentialRampToValueAtTime(0.13, now + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
            oscillator.connect(gain);
            gain.connect(soundContext.destination);
            oscillator.start(now);
            oscillator.stop(now + 0.2);
        } catch (error) {
            console.warn('Could not play the Space Military laser sound:', error);
            showToast('Space Military laser sound could not be played.');
        }
    }

    function playSoundEffect(audio, label) {
        audio.currentTime = 0;
        audio.play().catch(error => console.warn(`Could not play ${label}:`, error));
    }

    function finishGame(cause) {
        state = 'over';
        keys.clear();
        themeAudio.pause();
        themeAudio.currentTime = 0;
        playerSprite.src = 'assets/nyan-cat/nyan-cat-hit.png';
        hitAudio.currentTime = 0;
        hitAudio.play().catch(error => {
            console.warn('Could not play the Nyan Cat hit sound:', error);
            showToast('Hit sound could not be played.');
        });
        const runDistance = Math.floor(distance);
        if (runDistance > highScore) {
            highScore = runDistance;
            highScoreDisplay.textContent = String(highScore).padStart(3, '0');
            try {
                localStorage.setItem('nyan-space-high-distance', String(highScore));
            } catch (error) {
                console.warn('Could not save the high score:', error);
                showToast('High score could not be saved in this browser.');
            }
        }
        showOverlay('over');
        if (cause === 'asteroid') showMilitaryDialogue('asteroidDeath');
        else if (cause === 'spaceMilitaryShip' || cause === 'laser') showMilitaryDialogue('playerKilled');
    }

    function returnToMainMenu() {
        state = 'ready';
        hitAudio.pause();
        hitAudio.currentTime = 0;
        playerSprite.src = 'assets/nyan-cat/nyan-cat.gif';
        playerY = HEIGHT * 0.5;
        elapsed = 0;
        updateRunTimeDisplay();
        drawPlayer();
        showOverlay('ready');
    }

    async function loadLore() {
        loreContent.textContent = 'Loading lore...';
        loreContent.setAttribute('aria-busy', 'true');
        try {
            if (!window.marked || typeof window.marked.parse !== 'function') {
                throw new Error('Marked did not load.');
            }

            const response = await fetch('lore.md', { cache: 'no-store' });
            if (!response.ok) throw new Error(`Lore request failed with status ${response.status}.`);
            const markdown = await response.text();
            loreContent.innerHTML = markdown.trim()
                ? window.marked.parse(markdown)
                : '<p>No lore yet. Add your story to lore.md.</p>';
        } catch (error) {
            console.error('Could not load or render lore.md:', error);
            loreContent.textContent = 'Could not load lore.md. Make sure the game is served over HTTP and try again.';
        } finally {
            loreContent.removeAttribute('aria-busy');
        }
    }

    function resetSavedProgress() {
        if (!window.confirm('Reset your high score, saved stars, and all upgrades? This cannot be undone.')) return;

        try {
            for (const key of SAVED_PROGRESS_KEYS) localStorage.removeItem(key);
        } catch (error) {
            console.error('Could not reset saved game progress:', error);
            showToast('Progress reset failed. Some saved data may remain.');
            return;
        }

        highScore = 0;
        starBank = 0;
        bubbleStage = 0;
        launcherStage = 0;
        speedUpgradeStage = -1;
        magnetStage = -1;
        stars = 0;
        distance = 0;
        droppedMagnets = [];
        magnetPickup = null;
        magnetNextPickupDistance = MAGNET_PICKUP_DISTANCE;
        magnetActiveTimer = 0;
        shopStorageFailed = false;
        highScoreDisplay.textContent = '000';
        starBankScore.textContent = '000';
        shopStarBank.textContent = '000';
        starScore.textContent = '000';
        distanceScore.textContent = '0';
        updateShopUI();
        updateLauncherVisual();
        updateMagnetVisual();
        showToast('ALL SAVED PROGRESS RESET');
    }

    function squareSpritesOverlap(first, second) {
        const requiredDistance = (first.size + second.size) * Math.SQRT1_2;
        const deltaX = first.x - second.x;
        const deltaY = first.y - second.y;
        return deltaX * deltaX + deltaY * deltaY < requiredDistance * requiredDistance;
    }

    function makeObstacle() {
        const size = 58 + Math.random() * 36;
        const x = WIDTH + size;
        for (let attempt = 0; attempt < 12; attempt++) {
            const candidate = { x, y: 58 + Math.random() * (HEIGHT - 116), size };
            if (collectibles.some(star => squareSpritesOverlap(candidate, star))) continue;

            obstacles.push({
                ...candidate,
                rotation: Math.random() * Math.PI * 2,
                spin: (Math.random() - 0.5) * 1.2
            });
            return;
        }
    }

    function makeStar() {
        const y = 52 + Math.random() * (HEIGHT - 104);
        const count = 1 + Math.floor(Math.random() * 5);
        for (let i = 0; i < count; i++) {
            const candidate = {
                x: WIDTH + 35 + i * 49,
                y: y + (i % 2 ? 19 : 0),
                size: 31,
                phase: Math.random() * 6
            };
            if (!obstacles.some(asteroid => squareSpritesOverlap(candidate, asteroid))) {
                collectibles.push(candidate);
            }
        }
    }

    function makeLauncherPickup() {
        const margin = Math.min(90, HEIGHT * 0.25);
        launcherPickup = {
            x: WIDTH + LAUNCHER_PICKUP_SIZE,
            y: margin + Math.random() * Math.max(1, HEIGHT - margin * 2),
            size: LAUNCHER_PICKUP_SIZE,
            phase: Math.random() * Math.PI * 2
        };
    }

    function makeMagnetPickup() {
        const margin = Math.min(90, HEIGHT * 0.25);
        const x = WIDTH + MAGNET_PICKUP_SIZE;
        for (let attempt = 0; attempt < 12; attempt++) {
            const candidate = {
                x,
                y: margin + Math.random() * Math.max(1, HEIGHT - margin * 2),
                size: MAGNET_PICKUP_SIZE,
                phase: Math.random() * Math.PI * 2
            };
            if (obstacles.some(asteroid => squareSpritesOverlap(candidate, asteroid))) continue;
            magnetPickup = candidate;
            return;
        }

        magnetNextPickupDistance = distance + 100;
    }

    function dropLauncher(message = 'OUT OF AMMO! LAUNCHER DITCHED') {
        droppedLaunchers.push({
            x: LAUNCHER_CENTER_X,
            y: playerY + Math.sin(elapsed * 5) * 4,
            size: LAUNCHER_PICKUP_SIZE,
            rotation: 0,
            spin: 1.8
        });
        launcherAmmo = 0;
        launcherNextPickupDistance = distance
            + LAUNCHER_RESPAWN_MIN_DISTANCE
            + Math.random() * LAUNCHER_RESPAWN_DISTANCE_RANGE;
        updateLauncherVisual();
        showToast(message);
    }

    function dropStarMagnet() {
        if (magnetActiveTimer <= 0) return false;

        droppedMagnets.push({
            x: MAGNET_TARGET_X,
            y: playerY + Math.sin(elapsed * 5) * 4,
            size: MAGNET_PICKUP_SIZE,
            rotation: 0,
            spin: 2.2,
            stage: magnetStage
        });
        magnetActiveTimer = 0;
        updateMagnetVisual();
        return true;
    }

    function firePopTart() {
        if (state !== 'playing' || launcherAmmo <= 0) return;

        popTarts.push({
            x: LAUNCHER_CENTER_X + 57,
            y: playerY + Math.sin(elapsed * 5) * 4,
            angle: 0,
            speed: POP_TART_SPEED
        });
        launcherAmmo--;
        playSoundEffect(launcherLaunchAudio, 'Pop-Tart Launcher sound');
        updateLauncherVisual();
        if (launcherAmmo === 0) dropLauncher();
        else showToast(`POP-TART FIRED · ${launcherAmmo} LEFT`);
    }

    function updateLauncherItems(delta, speed) {
        if (launcherStage > 0 && launcherAmmo === 0 && !launcherPickup
            && distance >= launcherNextPickupDistance) makeLauncherPickup();

        if (launcherPickup) {
            launcherPickup.x -= speed * delta;
            launcherPickup.phase += delta;
            if (playerOverlapsCircle(launcherPickup.x, launcherPickup.y, launcherPickup.size * 0.35)) {
                launcherPickup = null;
                const ditchedMagnet = dropStarMagnet();
                launcherAmmo = LAUNCHER_STAGE_AMMO[launcherStage];
                updateLauncherVisual();
                showToast(ditchedMagnet
                    ? `STAR MAGNET DITCHED · POP-TART LAUNCHER · ${launcherAmmo} SHOTS`
                    : `POP-TART LAUNCHER! SPACE TO FIRE · ${launcherAmmo} SHOTS`);
            } else if (launcherPickup.x + launcherPickup.size / 2 < 0) {
                launcherPickup = null;
                launcherNextPickupDistance = distance
                    + LAUNCHER_RESPAWN_MIN_DISTANCE
                    + Math.random() * LAUNCHER_RESPAWN_DISTANCE_RANGE;
            }
        }

        droppedLaunchers.forEach(item => {
            item.x -= (speed + 45) * delta;
            item.y += 95 * delta;
            item.rotation += item.spin * delta;
        });
        droppedLaunchers = droppedLaunchers.filter(item =>
            item.x + item.size / 2 > 0 && item.y - item.size / 2 < HEIGHT
        );
        droppedMagnets.forEach(item => {
            item.x -= (speed + 45) * delta;
            item.y += 95 * delta;
            item.rotation += item.spin * delta;
        });
        droppedMagnets = droppedMagnets.filter(item =>
            item.x + item.size / 2 > 0 && item.y - item.size / 2 < HEIGHT
        );
    }

    function updateStarMagnet(delta, speed) {
        if (magnetStage < 0) return;

        if (magnetActiveTimer <= 0 && !magnetPickup && distance >= magnetNextPickupDistance) {
            makeMagnetPickup();
        }

        if (magnetPickup) {
            magnetPickup.x -= speed * delta;
            magnetPickup.phase += delta;
            if (playerOverlapsCircle(magnetPickup.x, magnetPickup.y, magnetPickup.size * 0.35)) {
                magnetPickup = null;
                const ditchedLauncher = launcherAmmo > 0;
                if (ditchedLauncher) {
                    dropLauncher('POP-TART LAUNCHER DITCHED FOR STAR MAGNET');
                }
                magnetActiveTimer = MAGNET_ACTIVE_DURATIONS[magnetStage];
                magnetNextPickupDistance = distance
                    + MAGNET_PICKUP_RESPAWN_MIN_DISTANCE
                    + Math.random() * MAGNET_PICKUP_RESPAWN_DISTANCE_RANGE;
                updateMagnetVisual();
                showToast(ditchedLauncher
                    ? `STAR MAGNET ACTIVE · ${magnetActiveTimer} SECONDS · LAUNCHER DITCHED`
                    : `STAR MAGNET ACTIVE · ${magnetActiveTimer} SECONDS`);
            } else if (magnetPickup.x + magnetPickup.size / 2 < 0) {
                magnetPickup = null;
                magnetNextPickupDistance = distance
                    + MAGNET_PICKUP_RESPAWN_MIN_DISTANCE
                    + Math.random() * MAGNET_PICKUP_RESPAWN_DISTANCE_RANGE;
            }
        }

        if (magnetActiveTimer <= 0) return;

        magnetActiveTimer = Math.max(0, magnetActiveTimer - delta);
        if (magnetActiveTimer === 0) updateMagnetVisual();
        const magnetY = playerY + Math.sin(elapsed * 5) * 4;
        const pullRadius = MAGNET_PULL_RADII[magnetStage];
        for (const star of collectibles) {
            const dx = MAGNET_TARGET_X - star.x;
            const dy = magnetY - star.y;
            const starDistance = Math.hypot(dx, dy);
            if (starDistance === 0 || starDistance > pullRadius) continue;

            const pullSpeed = dx > 0
                ? speed + MAGNET_PULL_SPEED
                : MAGNET_PULL_SPEED;
            const pullDistance = Math.min(starDistance, pullSpeed * delta);
            star.x += dx / starDistance * pullDistance;
            star.y += dy / starDistance * pullDistance;
        }
    }

    function makeSpaceMilitaryShip(isFleet = false) {
        initializeSpaceMilitaryHitboxes();
        const typeRoll = Math.random();
        let type = typeRoll < SPACE_MILITARY_FAST_SPAWN_CHANCE
            ? 'fast'
            : typeRoll < SPACE_MILITARY_FAST_SPAWN_CHANCE + SPACE_MILITARY_SLOW_SPAWN_CHANCE
                ? 'slow'
                : 'regular';
        if (isFleet && type === 'fast') type = 'regular';

        if (!spaceMilitaryMaskReady[type]) {
            const fallbackTypes = isFleet ? ['regular', 'slow'] : ['regular', 'fast', 'slow'];
            type = fallbackTypes.find(availableType => spaceMilitaryMaskReady[availableType]);
        }
        if (!type) return;

        const shipType = SPACE_MILITARY_SHIP_TYPES[type];
        const verticalMargin = Math.min(HEIGHT / 2, shipType.height / 2 + 20);
        spaceMilitaryShips.push({
            type,
            x: WIDTH + shipType.width / 2,
            y: verticalMargin + Math.random() * Math.max(1, HEIGHT - verticalMargin * 2),
            targetY: playerY,
            targetTimer: 1.5 + Math.random() * 2,
            shootTimer: (0.25 + Math.random() * 0.5) * shipType.firingIntervalMultiplier,
            baseSpeed: 220 + Math.random() * 90,
            hasSightedNyan: false
        });
    }

    function updateSpaceMilitaryFleet() {
        const distanceToRightEdge = WIDTH * DISTANCE_METERS_PER_SCROLL_PIXEL;

        if (spaceMilitaryFleetEndDistance > 0) {
            if (distance < spaceMilitaryFleetEndDistance - distanceToRightEdge) return;

            spaceMilitaryFleetEndDistance = 0;
            obstacleTimer = 0;
            spaceMilitarySpawnTimer = 6 + Math.random() * 3;
            return;
        }

        if (distance < nextSpaceMilitaryFleetDistance - distanceToRightEdge) return;

        const fleetStartDistance = nextSpaceMilitaryFleetDistance;
        nextSpaceMilitaryFleetDistance += SPACE_MILITARY_FLEET_INTERVAL;
        if (Math.random() >= SPACE_MILITARY_FLEET_CHANCE) return;

        spaceMilitaryFleetEndDistance = fleetStartDistance + SPACE_MILITARY_FLEET_LENGTH;
        obstacles = obstacles.filter(obstacle => obstacle.x - obstacle.size / 2 < WIDTH);
        obstacleTimer = 0;
        spaceMilitarySpawnTimer = 0;
        showMilitaryDialogue('fleet');
    }

    function getPlayerVerticalSpeed() {
        const bonus = speedUpgradeStage < 0 ? 0 : SPEED_UPGRADE_BONUSES[speedUpgradeStage];
        return PLAYER_VERTICAL_SPEED * (1 + bonus);
    }

    function fireLaser(spaceMilitaryShip, scrollSpeed) {
        const shipType = SPACE_MILITARY_SHIP_TYPES[spaceMilitaryShip.type];
        const originX = spaceMilitaryShip.x - shipType.width * 0.45;
        const originY = spaceMilitaryShip.y;
        const targetX = PLAYER_IMAGE_LEFT + PLAYER_MASK_LEFT + 34;
        const aimErrorMultiplier = spaceMilitaryFleetEndDistance > 0
            ? SPACE_MILITARY_FLEET_AIM_ERROR_MULTIPLIER
            : 1;
        const aimError = (Math.random() - 0.5) * 260 * aimErrorMultiplier;
        const playerDirection = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
        const currentTargetY = playerY + Math.sin(elapsed * 5) * 4;
        const velocity = Math.min(
            MAX_LASER_SPEED,
            (620 + Math.max(0, scrollSpeed - 250) * 1.2) * shipType.laserSpeedMultiplier
        );
        const estimatedFlightTime = Math.hypot(targetX - originX, currentTargetY - originY) / velocity;
        const predictedTargetY = currentTargetY + playerDirection * getPlayerVerticalSpeed() * estimatedFlightTime * 0.35;
        const targetY = Math.max(55, Math.min(HEIGHT - 55, predictedTargetY + aimError));
        const dx = targetX - originX;
        const dy = targetY - originY;
        if (dx >= 0) return false;

        const relativeAngle = Math.atan2(dy, -dx);
        const firingAngle = Math.max(-MAX_LASER_ANGLE, Math.min(MAX_LASER_ANGLE, relativeAngle));
        const directionX = -Math.cos(firingAngle);
        const directionY = Math.sin(firingAngle);

        lasers.push({
            type: spaceMilitaryShip.type,
            x: originX - directionX * LASER_WIDTH / 2,
            y: originY - directionY * LASER_WIDTH / 2,
            vx: directionX * velocity,
            vy: directionY * velocity,
            angle: Math.atan2(directionY, directionX)
        });
        playLaserSound();
        return true;
    }

    function updateSpaceMilitaryShips(delta, speed) {
        const spaceMilitarySpeedRamp = Math.max(0, Math.min(distance, SPEED_CAP_DISTANCE) - 1000) / 500;

        for (const spaceMilitaryShip of spaceMilitaryShips) {
            const shipType = SPACE_MILITARY_SHIP_TYPES[spaceMilitaryShip.type];
            const obstacleThreat = obstacles.find(obstacle =>
                Math.abs(obstacle.x - spaceMilitaryShip.x) < 190
                && Math.abs(obstacle.y - spaceMilitaryShip.y) < obstacle.size * 0.45 + 70
            );
            const shipIndex = spaceMilitaryShips.indexOf(spaceMilitaryShip);
            let shipThreat = null;
            let closestShipHorizontalDistance = Infinity;

            for (let otherIndex = 0; otherIndex < spaceMilitaryShips.length; otherIndex++) {
                if (otherIndex === shipIndex) continue;

                const otherShip = spaceMilitaryShips[otherIndex];
                const otherShipType = SPACE_MILITARY_SHIP_TYPES[otherShip.type];
                const horizontalClearance = (shipType.width + otherShipType.width) / 2 + 20;
                const verticalClearance = (shipType.height + otherShipType.height) / 2 + 20;
                const horizontalDistance = Math.abs(otherShip.x - spaceMilitaryShip.x);

                if (horizontalDistance >= horizontalClearance
                    || Math.abs(otherShip.y - spaceMilitaryShip.y) >= verticalClearance
                    || horizontalDistance >= closestShipHorizontalDistance) continue;

                shipThreat = otherShip;
                closestShipHorizontalDistance = horizontalDistance;
            }

            if (shipThreat) {
                let direction = Math.sign(spaceMilitaryShip.y - shipThreat.y)
                    || (shipIndex < spaceMilitaryShips.indexOf(shipThreat) ? -1 : 1);
                const verticalClearance = (shipType.height
                    + SPACE_MILITARY_SHIP_TYPES[shipThreat.type].height) / 2 + 20;
                const targetY = shipThreat.y + direction * verticalClearance;
                if (targetY < 55 || targetY > HEIGHT - 55) direction *= -1;
                spaceMilitaryShip.targetY = Math.max(
                    55,
                    Math.min(HEIGHT - 55, shipThreat.y + direction * verticalClearance)
                );
            } else if (obstacleThreat) {
                const direction = spaceMilitaryShip.y === obstacleThreat.y
                    ? (spaceMilitaryShip.y < HEIGHT / 2 ? -1 : 1)
                    : Math.sign(spaceMilitaryShip.y - obstacleThreat.y);
                spaceMilitaryShip.targetY = Math.max(55, Math.min(HEIGHT - 55, spaceMilitaryShip.y + direction * 105));
            } else {
                spaceMilitaryShip.targetTimer -= delta;
                if (spaceMilitaryShip.targetTimer <= 0) {
                    spaceMilitaryShip.targetY = 70 + Math.random() * Math.max(1, HEIGHT - 140);
                    spaceMilitaryShip.targetTimer = 1.8 + Math.random() * 2.2;
                }
            }

            const verticalStep = Math.sign(spaceMilitaryShip.targetY - spaceMilitaryShip.y)
                * Math.min(Math.abs(spaceMilitaryShip.targetY - spaceMilitaryShip.y), 155 * shipType.movementMultiplier * delta);
            spaceMilitaryShip.y += verticalStep;
            const spaceMilitarySpeed = (spaceMilitaryShip.baseSpeed
                + spaceMilitarySpeedRamp * SPACE_MILITARY_SPEED_PER_500M) * shipType.movementMultiplier;
            spaceMilitaryShip.x -= spaceMilitarySpeed * delta;
            spaceMilitaryShip.shootTimer -= delta;
            if (spaceMilitaryShip.shootTimer <= 0) {
                const fired = fireLaser(spaceMilitaryShip, speed);
                if (fired && !spaceMilitaryShip.hasSightedNyan) {
                    spaceMilitaryShip.hasSightedNyan = true;
                    showMilitaryDialogue('sighting', spaceMilitaryShip.type);
                }
                const firingIntervalScale = Math.min(1, 650 / spaceMilitarySpeed);
                spaceMilitaryShip.shootTimer = Math.max(
                    1.1,
                    (2.4 + Math.random() * 2.4) * firingIntervalScale * shipType.firingIntervalMultiplier
                );
            }
        }
        spaceMilitaryShips = spaceMilitaryShips.filter(spaceMilitaryShip =>
            spaceMilitaryShip.x + SPACE_MILITARY_SHIP_TYPES[spaceMilitaryShip.type].width / 2 > 0
        );

        lasers.forEach(laser => {
            laser.x += laser.vx * delta;
            laser.y += laser.vy * delta;
        });
        lasers = lasers.filter(laser =>
            laser.x > -LASER_WIDTH && laser.x < WIDTH + LASER_WIDTH
            && laser.y > -LASER_HEIGHT && laser.y < HEIGHT + LASER_HEIGHT
        );
    }

    function addSparkle(x, y) {
        for (let i = 0; i < 10; i++) {
            particles.push({
                x, y,
                vx: (Math.random() - 0.5) * 170,
                vy: (Math.random() - 0.5) * 170,
                life: 0.45 + Math.random() * 0.4,
                color: ['#ff4dcc', '#ffe65b', '#64e8ff', '#7bff99'][i % 4]
            });
        }
    }

    function addSpeedUpgradeSparkle() {
        const life = 0.45 + Math.random() * 0.35;
        const trailEdgeOffset = Math.random() < 0.5
            ? -12 - Math.random() * 8
            : 29 + Math.random() * 12;
        particles.push({
            kind: 'speed-sparkle',
            x: Math.random() * PLAYER_RAINBOW_TRAIL_END_X,
            y: playerY + Math.sin(elapsed * 5) * 4 + trailEdgeOffset,
            vx: -35 - Math.random() * 45,
            vy: (Math.random() - 0.5) * 30,
            size: 2.5 + Math.random() * 3.5,
            rotation: Math.random() * Math.PI,
            spin: (Math.random() - 0.5) * 5,
            life,
            maxLife: life,
            color: SPEED_SPARKLE_COLORS[Math.floor(Math.random() * SPEED_SPARKLE_COLORS.length)]
        });
    }

    function drawBackground() {
        if (backgroundImage.complete && backgroundImage.naturalWidth) {
            const tileStep = WIDTH - 1;
            const scroll = backgroundOffset % (tileStep * 2);
            const tileIndex = Math.floor(scroll / tileStep);
            const firstX = tileIndex * tileStep - scroll;

            function drawTile(x, mirrored) {
                ctx.save();
                if (mirrored) {
                    ctx.translate(x + WIDTH, 0);
                    ctx.scale(-1, 1);
                    ctx.drawImage(backgroundImage, 0, 0, WIDTH, HEIGHT);
                } else {
                    ctx.drawImage(backgroundImage, x, 0, WIDTH, HEIGHT);
                }
                ctx.restore();
            }

            drawTile(firstX, tileIndex % 2 === 1);
            drawTile(firstX + tileStep, tileIndex % 2 === 0);
        } else {
            ctx.fillStyle = '#090c29';
            ctx.fillRect(0, 0, WIDTH, HEIGHT);
        }
        ctx.fillStyle = 'rgba(7, 9, 35, .28)';
        ctx.fillRect(0, 0, WIDTH, HEIGHT);
    }

    function drawPlayer() {
        const bob = Math.sin(elapsed * 5) * 4;
        playerSprite.style.top = `${playerY + bob}px`;
        updateShieldVisual();
        updateLauncherVisual();
        updateMagnetVisual();
    }

    function refreshPlayerHitbox() {
        if (!playerSprite.complete || !playerSprite.naturalWidth) {
            playerHitPoints = [];
            playerHitBitmap.fill(0);
            return;
        }

        if (playerMaskUnavailable) return;

        let data;
        try {
            playerMaskContext.clearRect(0, 0, PLAYER_IMAGE_WIDTH, PLAYER_IMAGE_HEIGHT);
            playerMaskContext.drawImage(playerSprite, 0, 0, PLAYER_IMAGE_WIDTH, PLAYER_IMAGE_HEIGHT);
            data = playerMaskContext.getImageData(PLAYER_MASK_LEFT, 0, PLAYER_IMAGE_WIDTH - PLAYER_MASK_LEFT, PLAYER_IMAGE_HEIGHT).data;
        } catch (error) {
            console.error('Could not read the Nyan Cat GIF alpha mask:', error);
            showToast('Pixel hitbox unavailable; using a cat-body outline.');
            playerMaskUnavailable = true;
            playerHitPoints = [];
            playerHitBitmap.fill(0);
            for (let y = 51; y <= 107; y++) {
                for (let x = PLAYER_MASK_LEFT; x <= 317; x++) {
                    playerHitPoints.push({ x: x + 0.5, y: y + 0.5 });
                    playerHitBitmap[y * PLAYER_IMAGE_WIDTH + x] = 1;
                }
            }
            return;
        }

        const maskWidth = PLAYER_IMAGE_WIDTH - PLAYER_MASK_LEFT;
        const pixelCount = maskWidth * PLAYER_IMAGE_HEIGHT;
        let alphaChanged = previousPlayerAlpha === null;

        for (let pixel = 0; !alphaChanged && pixel < pixelCount; pixel++) {
            if (previousPlayerAlpha[pixel] !== data[pixel * 4 + 3]) alphaChanged = true;
        }
        if (!alphaChanged) return;

        const points = [];
        previousPlayerAlpha = new Uint8ClampedArray(pixelCount);
        playerHitBitmap.fill(0);

        for (let y = 0; y < PLAYER_IMAGE_HEIGHT; y++) {
            for (let x = 0; x < maskWidth; x++) {
                const pixel = y * maskWidth + x;
                const alpha = data[pixel * 4 + 3];
                previousPlayerAlpha[pixel] = alpha;
                if (alpha >= PLAYER_ALPHA_THRESHOLD) {
                    points.push({ x: x + PLAYER_MASK_LEFT + 0.5, y: y + 0.5 });
                    playerHitBitmap[y * PLAYER_IMAGE_WIDTH + x + PLAYER_MASK_LEFT] = 1;
                }
            }
        }
        playerHitPoints = points;
    }

    function updateShieldVisual() {
        const visible = shieldHitsRemaining > 0 && (state === 'playing' || state === 'paused');
        shieldSprite.hidden = !visible;
        shieldRainbow.hidden = !visible || shieldHitsRemaining <= 4;
        if (shieldHitsRemaining > 0) shieldSprite.style.filter = BUBBLE_FILTERS[Math.min(shieldHitsRemaining, 4)];

        const top = playerY + Math.sin(elapsed * 5) * 4;
        for (const sprite of [shieldSprite, shieldRainbow, shieldFlash]) {
            sprite.style.left = `${SHIELD_CENTER_X}px`;
            sprite.style.top = `${top}px`;
        }
    }

    function flashShield() {
        shieldFlash.hidden = false;
        shieldFlash.classList.remove('is-flashing');
        void shieldFlash.offsetWidth;
        shieldFlash.classList.add('is-flashing');
    }

    function absorbShieldHit() {
        if (shieldHitsRemaining <= 0) return false;

        shieldHitsRemaining--;
        updateShieldVisual();
        flashShield();
        showToast(shieldHitsRemaining > 0
            ? `BUBBLE HIT! ${shieldHitsRemaining} ${shieldHitsRemaining === 1 ? 'HIT' : 'HITS'} LEFT`
            : 'BUBBLE BROKEN!');
        return true;
    }

    function shieldCoversPoint(x, y, shieldCenterY) {
        return (x - SHIELD_CENTER_X) ** 2 + (y - shieldCenterY) ** 2 <= SHIELD_HIT_RADIUS ** 2;
    }

    function shieldOverlapsCircle(x, y, radius) {
        const shieldCenterY = playerY + Math.sin(elapsed * 5) * 4;
        const combinedRadius = SHIELD_HIT_RADIUS + radius;
        return (x - SHIELD_CENTER_X) ** 2 + (y - shieldCenterY) ** 2 <= combinedRadius ** 2;
    }

    function shieldOverlapsLaser(laser) {
        const shieldCenterY = playerY + Math.sin(elapsed * 5) * 4;
        const cos = Math.cos(laser.angle);
        const sin = Math.sin(laser.angle);

        return laserHitPoints.some(point => {
            const localX = point.x - LASER_WIDTH / 2;
            const localY = point.y - LASER_HEIGHT / 2;
            const x = laser.x + localX * cos - localY * sin;
            const y = laser.y + localX * sin + localY * cos;
            return shieldCoversPoint(x, y, shieldCenterY);
        });
    }

    function playerOverlapsCircle(x, y, radius) {
        const playerTop = playerY + Math.sin(elapsed * 5) * 4 - PLAYER_IMAGE_HEIGHT / 2;
        const radiusSquared = radius * radius;

        return playerHitPoints.some(point => {
            const dx = PLAYER_IMAGE_LEFT + point.x - x;
            const dy = playerTop + point.y - y;
            return dx * dx + dy * dy <= radiusSquared;
        });
    }

    function playerCoversPoint(x, y, playerTop) {
        const playerX = Math.floor(x - PLAYER_IMAGE_LEFT);
        const playerY = Math.floor(y - playerTop);
        return playerX >= 0 && playerX < PLAYER_IMAGE_WIDTH
            && playerY >= 0 && playerY < PLAYER_IMAGE_HEIGHT
            && playerHitBitmap[playerY * PLAYER_IMAGE_WIDTH + playerX] === 1;
    }

    function playerOverlapsSpaceMilitaryShip(spaceMilitaryShip) {
        const shipType = SPACE_MILITARY_SHIP_TYPES[spaceMilitaryShip.type];
        const hitBitmap = spaceMilitaryHitBitmaps[spaceMilitaryShip.type];
        const playerTop = playerY + Math.sin(elapsed * 5) * 4 - PLAYER_IMAGE_HEIGHT / 2;
        const spaceMilitaryShipLeft = spaceMilitaryShip.x - shipType.width / 2;
        const spaceMilitaryShipTop = spaceMilitaryShip.y - shipType.height / 2;

        return playerHitPoints.some(point => {
            const spaceMilitaryShipX = Math.floor(
                (PLAYER_IMAGE_LEFT + point.x - spaceMilitaryShipLeft) / shipType.width * SPACE_MILITARY_WIDTH
            );
            const spaceMilitaryShipY = Math.floor(
                (playerTop + point.y - spaceMilitaryShipTop) / shipType.height * SPACE_MILITARY_HEIGHT
            );
            return spaceMilitaryShipX >= 0 && spaceMilitaryShipX < SPACE_MILITARY_WIDTH
                && spaceMilitaryShipY >= 0 && spaceMilitaryShipY < SPACE_MILITARY_HEIGHT
                && hitBitmap[spaceMilitaryShipY * SPACE_MILITARY_WIDTH + spaceMilitaryShipX] === 1;
        });
    }

    function popTartOverlapsSpaceMilitaryShip(popTart, spaceMilitaryShip) {
        const shipType = SPACE_MILITARY_SHIP_TYPES[spaceMilitaryShip.type];
        const hitBitmap = spaceMilitaryHitBitmaps[spaceMilitaryShip.type];
        const spaceMilitaryShipLeft = spaceMilitaryShip.x - shipType.width / 2;
        const spaceMilitaryShipTop = spaceMilitaryShip.y - shipType.height / 2;
        const maskScaleX = SPACE_MILITARY_WIDTH / shipType.width;
        const maskScaleY = SPACE_MILITARY_HEIGHT / shipType.height;
        const minX = Math.max(0, Math.floor((popTart.x - POP_TART_HIT_RADIUS - spaceMilitaryShipLeft) * maskScaleX));
        const maxX = Math.min(SPACE_MILITARY_WIDTH - 1, Math.ceil((popTart.x + POP_TART_HIT_RADIUS - spaceMilitaryShipLeft) * maskScaleX));
        const minY = Math.max(0, Math.floor((popTart.y - POP_TART_HIT_RADIUS - spaceMilitaryShipTop) * maskScaleY));
        const maxY = Math.min(SPACE_MILITARY_HEIGHT - 1, Math.ceil((popTart.y + POP_TART_HIT_RADIUS - spaceMilitaryShipTop) * maskScaleY));
        const radiusSquared = POP_TART_HIT_RADIUS ** 2;

        for (let y = minY; y <= maxY; y++) {
            for (let x = minX; x <= maxX; x++) {
                if (hitBitmap[y * SPACE_MILITARY_WIDTH + x] !== 1) continue;
                const dx = spaceMilitaryShipLeft + (x + 0.5) / maskScaleX - popTart.x;
                const dy = spaceMilitaryShipTop + (y + 0.5) / maskScaleY - popTart.y;
                if (dx * dx + dy * dy <= radiusSquared) return true;
            }
        }
        return false;
    }

    function updatePopTarts(delta) {
        for (let index = 0; index < popTarts.length; index++) {
            const popTart = popTarts[index];
            let target = null;
            let closestDistance = Infinity;
            for (const spaceMilitaryShip of spaceMilitaryShips) {
                if (spaceMilitaryShip.x <= popTart.x) continue;
                const targetDistance = Math.hypot(spaceMilitaryShip.x - popTart.x, spaceMilitaryShip.y - popTart.y);
                if (targetDistance < closestDistance) {
                    closestDistance = targetDistance;
                    target = spaceMilitaryShip;
                }
            }

            if (target) {
                const desiredAngle = Math.atan2(target.y - popTart.y, target.x - popTart.x);
                const angleDifference = Math.atan2(
                    Math.sin(desiredAngle - popTart.angle),
                    Math.cos(desiredAngle - popTart.angle)
                );
                const maxTurn = 2.8 * delta;
                popTart.angle += Math.max(-maxTurn, Math.min(maxTurn, angleDifference));
            }

            popTart.x += Math.cos(popTart.angle) * popTart.speed * delta;
            popTart.y += Math.sin(popTart.angle) * popTart.speed * delta;

            const asteroidIndex = obstacles.findIndex(asteroid => {
                const combinedRadius = asteroid.size * 0.34 + POP_TART_HIT_RADIUS;
                return (popTart.x - asteroid.x) ** 2 + (popTart.y - asteroid.y) ** 2
                    <= combinedRadius ** 2;
            });
            if (asteroidIndex !== -1) {
                const [asteroid] = obstacles.splice(asteroidIndex, 1);
                breakAsteroid(asteroid);
                popTarts.splice(index, 1);
                index--;
                playSoundEffect(explosionAudio, 'Pop-Tart explosion');
                continue;
            }

            const spaceMilitaryShipIndex = spaceMilitaryShips.findIndex(spaceMilitaryShip => popTartOverlapsSpaceMilitaryShip(popTart, spaceMilitaryShip));
            if (spaceMilitaryShipIndex !== -1) {
                const [spaceMilitaryShip] = spaceMilitaryShips.splice(spaceMilitaryShipIndex, 1);
                explodeSpaceMilitaryShip(spaceMilitaryShip);
                popTarts.splice(index, 1);
                index--;
                playSoundEffect(explosionAudio, 'Pop-Tart explosion');
                continue;
            }

            if (popTart.x - POP_TART_WIDTH > WIDTH || popTart.y < -POP_TART_HEIGHT
                || popTart.y > HEIGHT + POP_TART_HEIGHT) {
                popTarts.splice(index, 1);
                index--;
            }
        }
    }

    function playerOverlapsLaser(laser) {
        const playerTop = playerY + Math.sin(elapsed * 5) * 4 - PLAYER_IMAGE_HEIGHT / 2;
        const cos = Math.cos(laser.angle);
        const sin = Math.sin(laser.angle);

        return laserHitPoints.some(point => {
            const localX = point.x - LASER_WIDTH / 2;
            const localY = point.y - LASER_HEIGHT / 2;
            const x = laser.x + localX * cos - localY * sin;
            const y = laser.y + localX * sin + localY * cos;
            return playerCoversPoint(x, y, playerTop);
        });
    }

    function laserOverlapsAsteroid(laser, asteroid) {
        const cos = Math.cos(laser.angle);
        const sin = Math.sin(laser.angle);
        const radius = asteroid.size * 0.34;
        const radiusSquared = radius * radius;

        return laserHitPoints.some(point => {
            const localX = point.x - LASER_WIDTH / 2;
            const localY = point.y - LASER_HEIGHT / 2;
            const x = laser.x + localX * cos - localY * sin;
            const y = laser.y + localX * sin + localY * cos;
            return (x - asteroid.x) ** 2 + (y - asteroid.y) ** 2 <= radiusSquared;
        });
    }

    function breakAsteroid(asteroid) {
        const shardColors = ['#d3c4b4', '#a69a8e', '#80766e', '#625d58', '#e0d1bf'];
        const shardCount = 11;

        for (let index = 0; index < shardCount; index++) {
            const angle = (index / shardCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
            const speed = 65 + Math.random() * 145;
            const life = 0.55 + Math.random() * 0.5;
            particles.push({
                kind: 'debris',
                x: asteroid.x,
                y: asteroid.y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                rotation: Math.random() * Math.PI,
                spin: (Math.random() - 0.5) * 9,
                size: 5 + Math.random() * Math.max(5, asteroid.size * 0.16),
                life,
                maxLife: life,
                color: shardColors[index % shardColors.length]
            });
        }
    }

    function explodeSpaceMilitaryShip(spaceMilitaryShip) {
        showMilitaryDialogue('shotDown', spaceMilitaryShip.type);
        const shipType = SPACE_MILITARY_SHIP_TYPES[spaceMilitaryShip.type];
        const shipImage = spaceMilitaryImages[spaceMilitaryShip.type];
        const cloudPuffs = 8;
        for (let index = 0; index < cloudPuffs; index++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 25 + Math.random() * 105;
            const life = 0.42 + Math.random() * 0.3;
            particles.push({
                kind: 'explosion-cloud',
                x: spaceMilitaryShip.x + Math.cos(angle) * (8 + Math.random() * 24),
                y: spaceMilitaryShip.y + Math.sin(angle) * (8 + Math.random() * 20),
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 30 + Math.random() * 34,
                life,
                maxLife: life
            });
        }
        particles.push({
            kind: 'explosion-cloud',
            core: true,
            x: spaceMilitaryShip.x,
            y: spaceMilitaryShip.y,
            vx: 0,
            vy: 0,
            size: 54,
            life: 0.2,
            maxLife: 0.2
        });

        const columns = 4;
        const rows = 3;
        const fragmentWidth = shipType.width / columns;
        const fragmentHeight = shipType.height / rows;
        const sourceFragmentWidth = shipImage.naturalWidth / columns;
        const sourceFragmentHeight = shipImage.naturalHeight / rows;
        const spaceMilitaryShipLeft = spaceMilitaryShip.x - shipType.width / 2;
        const spaceMilitaryShipTop = spaceMilitaryShip.y - shipType.height / 2;

        for (let row = 0; row < rows; row++) {
            for (let column = 0; column < columns; column++) {
                const sourceX = column * sourceFragmentWidth;
                const sourceY = row * sourceFragmentHeight;
                const triangles = (row + column) % 2 === 0
                    ? [[[0, 0], [fragmentWidth, 0], [fragmentWidth, fragmentHeight]],
                        [[0, 0], [fragmentWidth, fragmentHeight], [0, fragmentHeight]]]
                    : [[[0, 0], [fragmentWidth, 0], [0, fragmentHeight]],
                        [[fragmentWidth, 0], [fragmentWidth, fragmentHeight], [0, fragmentHeight]]];

                for (const triangle of triangles) {
                    const shardCanvas = document.createElement('canvas');
                    shardCanvas.width = fragmentWidth;
                    shardCanvas.height = fragmentHeight;
                    const shardContext = shardCanvas.getContext('2d');
                    if (!shardContext) {
                        console.error('Could not create a Space Military explosion fragment.');
                        continue;
                    }

                    shardContext.beginPath();
                    shardContext.moveTo(triangle[0][0], triangle[0][1]);
                    shardContext.lineTo(triangle[1][0], triangle[1][1]);
                    shardContext.lineTo(triangle[2][0], triangle[2][1]);
                    shardContext.closePath();
                    shardContext.clip();
                    shardContext.drawImage(
                        shipImage,
                        sourceX,
                        sourceY,
                        sourceFragmentWidth,
                        sourceFragmentHeight,
                        0,
                        0,
                        fragmentWidth,
                        fragmentHeight
                    );

                    const centerX = spaceMilitaryShipLeft + column * fragmentWidth + fragmentWidth / 2;
                    const centerY = spaceMilitaryShipTop + row * fragmentHeight + fragmentHeight / 2;
                    const angle = Math.atan2(centerY - spaceMilitaryShip.y, centerX - spaceMilitaryShip.x)
                        + (Math.random() - 0.5) * 0.8;
                    const speed = 90 + Math.random() * 220;
                    const life = 0.65 + Math.random() * 0.45;
                    particles.push({
                        kind: 'space-military-shard',
                        image: shardCanvas,
                        x: centerX,
                        y: centerY,
                        vx: Math.cos(angle) * speed - 70,
                        vy: Math.sin(angle) * speed,
                        rotation: (Math.random() - 0.5) * 0.3,
                        spin: (Math.random() - 0.5) * 11,
                        width: fragmentWidth,
                        height: fragmentHeight,
                        life,
                        maxLife: life
                    });
                }
            }
        }
    }

    function drawSpaceMilitaryShips() {
        spaceMilitaryShips.forEach(spaceMilitaryShip => {
            const shipType = SPACE_MILITARY_SHIP_TYPES[spaceMilitaryShip.type];
            ctx.drawImage(
                spaceMilitaryImages[spaceMilitaryShip.type],
                spaceMilitaryShip.x - shipType.width / 2,
                spaceMilitaryShip.y - shipType.height / 2,
                shipType.width,
                shipType.height
            );
        });
        lasers.forEach(laser => {
            ctx.save();
            ctx.translate(laser.x, laser.y);
            ctx.rotate(laser.angle);
            ctx.filter = SPACE_MILITARY_SHIP_TYPES[laser.type].laserFilter;
            ctx.drawImage(laserSpriteCanvas, -LASER_WIDTH / 2, -LASER_HEIGHT / 2);
            ctx.restore();
        });
    }

    function drawLauncherObjects() {
        if (magnetPickup && magnetImage.complete && magnetImage.naturalWidth) {
            const pulse = 1 + Math.sin(elapsed * 5 + magnetPickup.phase) * 0.07;
            ctx.save();
            ctx.translate(magnetPickup.x, magnetPickup.y);
            ctx.scale(pulse, pulse);
            ctx.shadowColor = '#8ff7ff';
            ctx.shadowBlur = 20;
            ctx.drawImage(
                magnetImage,
                -magnetPickup.size / 2,
                -magnetPickup.size / 2,
                magnetPickup.size,
                magnetPickup.size
            );
            ctx.restore();
        }

        if (launcherPickup) {
            const pulse = 1 + Math.sin(elapsed * 5 + launcherPickup.phase) * 0.07;
            ctx.save();
            ctx.translate(launcherPickup.x, launcherPickup.y);
            ctx.scale(pulse, pulse);
            ctx.shadowColor = '#ff70d4';
            ctx.shadowBlur = 20;
            if (launcherImage.complete && launcherImage.naturalWidth) {
                ctx.drawImage(
                    launcherImage,
                    -launcherPickup.size / 2,
                    -launcherPickup.size / 2,
                    launcherPickup.size,
                    launcherPickup.size
                );
            }
            ctx.restore();
        }

        droppedLaunchers.forEach(item => {
            if (!launcherImage.complete || !launcherImage.naturalWidth) return;
            ctx.save();
            ctx.translate(item.x, item.y);
            ctx.rotate(item.rotation);
            ctx.drawImage(launcherImage, -item.size / 2, -item.size / 2, item.size, item.size);
            ctx.restore();
        });

        droppedMagnets.forEach(item => {
            if (!magnetImage.complete || !magnetImage.naturalWidth) return;
            ctx.save();
            ctx.translate(item.x, item.y);
            ctx.rotate(item.rotation);
            ctx.filter = MAGNET_STAGE_FILTERS[item.stage];
            ctx.drawImage(magnetImage, -item.size / 2, -item.size / 2, item.size, item.size);
            ctx.restore();
        });

        popTarts.forEach(popTart => {
            if (!popTartImage.complete || !popTartImage.naturalWidth) return;
            ctx.save();
            ctx.translate(popTart.x, popTart.y);
            ctx.rotate(popTart.angle);
            ctx.drawImage(popTartImage, -POP_TART_WIDTH / 2, -POP_TART_HEIGHT / 2, POP_TART_WIDTH, POP_TART_HEIGHT);
            ctx.restore();
        });
    }

    function drawObjects() {
        obstacles.forEach(item => {
            ctx.save();
            ctx.translate(item.x, item.y);
            ctx.rotate(item.rotation);
            if (asteroidImage.complete && asteroidImage.naturalWidth) {
                ctx.drawImage(asteroidImage, -item.size / 2, -item.size / 2, item.size, item.size);
            } else {
                ctx.fillStyle = '#aaa';
                ctx.beginPath();
                ctx.arc(0, 0, item.size / 2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        });

        collectibles.forEach(item => {
            const pulse = 1 + Math.sin(elapsed * 5 + item.phase) * 0.08;
            ctx.save();
            ctx.translate(item.x, item.y);
            ctx.scale(pulse, pulse);
            ctx.shadowColor = '#ffe66d';
            ctx.shadowBlur = 17;
            if (starImage.complete && starImage.naturalWidth) {
                ctx.drawImage(starImage, -item.size / 2, -item.size / 2, item.size, item.size);
            } else {
                ctx.fillStyle = '#ffe66d';
                ctx.font = '32px sans-serif';
                ctx.fillText('★', -14, 11);
            }
            ctx.restore();
        });
    }

    function drawParticles() {
        particles.forEach(particle => {
            if (particle.kind === 'explosion-cloud') {
                const progress = 1 - particle.life / particle.maxLife;
                const radius = particle.size * (particle.core ? 0.25 + progress : 0.35 + progress * 0.9);
                ctx.save();
                ctx.globalAlpha = particle.life / particle.maxLife;
                ctx.globalCompositeOperation = 'lighter';
                ctx.translate(particle.x, particle.y);
                ctx.scale(1.15, 0.9);
                const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
                if (particle.core) {
                    gradient.addColorStop(0, 'rgba(255, 255, 235, .98)');
                    gradient.addColorStop(0.35, 'rgba(255, 220, 95, .9)');
                    gradient.addColorStop(1, 'rgba(255, 95, 25, 0)');
                } else {
                    gradient.addColorStop(0, 'rgba(255, 249, 183, .95)');
                    gradient.addColorStop(0.3, 'rgba(255, 174, 48, .82)');
                    gradient.addColorStop(0.68, 'rgba(244, 69, 32, .55)');
                    gradient.addColorStop(1, 'rgba(127, 20, 54, 0)');
                }
                ctx.fillStyle = gradient;
                ctx.beginPath();
                ctx.arc(0, 0, radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                return;
            }

            if (particle.kind === 'space-military-shard') {
                ctx.save();
                ctx.globalAlpha = particle.life / particle.maxLife;
                ctx.translate(particle.x, particle.y);
                ctx.rotate(particle.rotation);
                ctx.drawImage(
                    particle.image,
                    -particle.width / 2,
                    -particle.height / 2,
                    particle.width,
                    particle.height
                );
                ctx.restore();
                return;
            }

            if (particle.kind === 'speed-sparkle') {
                const lifeRatio = particle.life / particle.maxLife;
                const size = particle.size * (0.55 + lifeRatio * 0.45);
                ctx.save();
                ctx.globalAlpha = Math.min(1, lifeRatio * 1.6);
                ctx.globalCompositeOperation = 'lighter';
                ctx.translate(particle.x, particle.y);
                ctx.rotate(particle.rotation);
                ctx.shadowColor = particle.color;
                ctx.shadowBlur = size * 2;
                ctx.fillStyle = particle.color;
                ctx.beginPath();
                ctx.moveTo(-size, 0);
                ctx.lineTo(-size * 0.28, -size * 0.28);
                ctx.lineTo(0, -size);
                ctx.lineTo(size * 0.28, -size * 0.28);
                ctx.lineTo(size, 0);
                ctx.lineTo(size * 0.28, size * 0.28);
                ctx.lineTo(0, size);
                ctx.lineTo(-size * 0.28, size * 0.28);
                ctx.closePath();
                ctx.fill();
                ctx.restore();
                return;
            }

            if (particle.kind === 'debris') {
                ctx.save();
                ctx.globalAlpha = particle.life / particle.maxLife;
                ctx.translate(particle.x, particle.y);
                ctx.rotate(particle.rotation);
                ctx.fillStyle = particle.color;
                ctx.strokeStyle = 'rgba(238, 222, 203, .55)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(-particle.size * 0.55, -particle.size * 0.35);
                ctx.lineTo(particle.size * 0.55, -particle.size * 0.2);
                ctx.lineTo(particle.size * 0.1, particle.size * 0.55);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();
                ctx.restore();
                return;
            }

            ctx.globalAlpha = Math.min(1, particle.life * 2);
            ctx.fillStyle = particle.color;
            ctx.fillRect(particle.x, particle.y, 4, 4);
        });
        ctx.globalAlpha = 1;
    }

    function update(delta) {
        elapsed += delta;
        updateRunTimeDisplay();
        updateMilitaryDialogue(delta);
        const speed = 250 + (Math.min(distance, SPEED_CAP_DISTANCE) / 500) * SCROLL_SPEED_PER_500M;
        backgroundOffset += speed * delta * 0.12;
        distance += speed * delta * DISTANCE_METERS_PER_SCROLL_PIXEL;
        distanceScore.textContent = String(Math.floor(distance));
        updateSpaceMilitaryFleet();
        const fleetActive = spaceMilitaryFleetEndDistance > 0;

        const direction = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
        playerY = Math.max(50, Math.min(HEIGHT - 50, playerY + direction * getPlayerVerticalSpeed() * delta));

        if (speedUpgradeStage === SPEED_UPGRADE_MAX_STAGE) {
            speedSparkleSpawnTimer -= delta;
            if (speedSparkleSpawnTimer <= 0) {
                addSpeedUpgradeSparkle();
                speedSparkleSpawnTimer = SPEED_SPARKLE_SPAWN_INTERVAL;
            }
        } else {
            speedSparkleSpawnTimer = 0;
        }

        if (!fleetActive) {
            obstacleTimer -= delta;
            if (obstacleTimer <= 0) {
                makeObstacle();
                obstacleTimer = Math.max(0.82, 1.65 - elapsed * 0.008) + Math.random() * 0.45;
            }
        }
        starTimer -= delta;
        if (starTimer <= 0) {
            makeStar();
            starTimer = 1.35 + Math.random() * 0.9;
        }

        obstacles.forEach(item => {
            item.x -= speed * delta;
            item.rotation += item.spin * delta;
        });
        collectibles.forEach(item => { item.x -= speed * delta; });
        obstacles = obstacles.filter(item => item.x + item.size > 0);
        collectibles = collectibles.filter(item => item.x + item.size > 0);
        updateStarMagnet(delta, speed);
        if (distance >= 1000) {
            initializeSpaceMilitaryHitboxes();
            if (Object.values(spaceMilitaryMaskReady).some(Boolean)) {
                spaceMilitarySpawnTimer -= delta;
                if (spaceMilitarySpawnTimer <= 0) {
                    makeSpaceMilitaryShip(fleetActive);
                    spaceMilitarySpawnTimer = fleetActive
                        ? SPACE_MILITARY_FLEET_SPAWN_INTERVAL_MIN + Math.random() * SPACE_MILITARY_FLEET_SPAWN_INTERVAL_RANGE
                        : 6 + Math.random() * 3;
                }
            }
        }
        updateSpaceMilitaryShips(delta, speed);
        refreshPlayerHitbox();

        lasers = lasers.filter(laser => {
            const asteroidIndex = obstacles.findIndex(asteroid => laserOverlapsAsteroid(laser, asteroid));
            if (asteroidIndex === -1) return true;

            const [asteroid] = obstacles.splice(asteroidIndex, 1);
            breakAsteroid(asteroid);
            return false;
        });
        updatePopTarts(delta);

        for (let index = 0; index < obstacles.length; index++) {
            const item = obstacles[index];
            const radius = item.size * 0.34;
            if (shieldHitsRemaining > 0 && shieldOverlapsCircle(item.x, item.y, radius)) {
                obstacles.splice(index, 1);
                index--;
                breakAsteroid(item);
                absorbShieldHit();
                continue;
            }
            if (playerOverlapsCircle(item.x, item.y, radius)) {
                finishGame('asteroid');
                return;
            }
        }

        for (const spaceMilitaryShip of spaceMilitaryShips) {
            if (playerOverlapsSpaceMilitaryShip(spaceMilitaryShip)) {
                finishGame('spaceMilitaryShip');
                return;
            }
        }

        for (let index = 0; index < lasers.length; index++) {
            const laser = lasers[index];
            if (shieldHitsRemaining > 0 && shieldOverlapsLaser(laser)) {
                lasers.splice(index, 1);
                index--;
                absorbShieldHit();
                continue;
            }
            if (playerOverlapsLaser(laser)) {
                finishGame('laser');
                return;
            }
        }

        collectibles = collectibles.filter(item => {
            if (playerOverlapsCircle(item.x, item.y, item.size * 0.35)) {
                stars++;
                starBank++;
                starScore.textContent = String(stars).padStart(3, '0');
                starBankScore.textContent = String(starBank).padStart(3, '0');
                saveShopState();
                if (shopOpen) updateShopUI();
                addSparkle(item.x, item.y);
                showToast('STAR POWER! +1');
                return false;
            }
            return true;
        });
        updateLauncherItems(delta, speed);
        particles.forEach(particle => {
            particle.x += particle.vx * delta;
            particle.y += particle.vy * delta;
            particle.life -= delta;
            if (particle.kind === 'debris') {
                particle.vy += 110 * delta;
                particle.rotation += particle.spin * delta;
            } else if (particle.kind === 'space-military-shard') {
                particle.vy += 185 * delta;
                particle.rotation += particle.spin * delta;
            } else if (particle.kind === 'speed-sparkle') {
                particle.rotation += particle.spin * delta;
            }
        });
        particles = particles.filter(particle => particle.life > 0);

        if (toastTimer > 0) {
            toastTimer -= delta;
            if (toastTimer <= 0) toast.classList.remove('is-visible');
        }
    }

    function draw() {
        drawBackground();
        if (state !== 'ready') {
            drawObjects();
            drawSpaceMilitaryShips();
            drawLauncherObjects();
            drawParticles();
            drawPlayer();
        } else {
            drawPlayer();
        }
    }

    function frame(timestamp) {
        const delta = Math.min((timestamp - (lastFrame || timestamp)) / 1000, 0.04);
        lastFrame = timestamp;
        if (state === 'playing') update(delta);
        else if (state === 'over' && militaryDialogueTimer > 0) updateMilitaryDialogue(delta);
        draw();
        requestAnimationFrame(frame);
    }

    startButton.addEventListener('click', () => {
        if (state === 'paused') {
            resumeGame();
        } else {
            beginGame();
        }
    });

    shopButton.addEventListener('click', () => showOverlay('shop'));
    shopBackButton.addEventListener('click', returnToMainMenu);
    loreButton.addEventListener('click', () => showOverlay('lore'));
    loreBackButton.addEventListener('click', returnToMainMenu);
    buyBubbleButton.addEventListener('click', purchaseBubbleStage);
    buyLauncherButton.addEventListener('click', purchaseLauncherStage);
    buySpeedButton.addEventListener('click', purchaseSpeedUpgrade);
    buyMagnetButton.addEventListener('click', purchaseMagnetUpgrade);
    mainMenuButton.addEventListener('click', returnToMainMenu);
    resetProgressButton.addEventListener('click', resetSavedProgress);
    shieldFlash.addEventListener('animationend', () => {
        shieldFlash.classList.remove('is-flashing');
        shieldFlash.hidden = true;
    });

    function pauseGame() {
        state = 'paused';
        keys.clear();
        themeAudio.pause();
        showOverlay('paused');
    }

    function resumeGame() {
        state = 'playing';
        overlay.classList.add('is-hidden');
        lastFrame = performance.now();
        startMusic();
    }

    window.addEventListener('keydown', event => {
        const isSpacebar = event.code === 'Space' || event.key === ' ';
        if (['ArrowUp', 'ArrowDown', 'Escape'].includes(event.key) || isSpacebar) {
            event.preventDefault();
        }
        if (event.key === 'Escape') {
            if (state === 'playing') {
                pauseGame();
            } else if (state === 'paused') {
                resumeGame();
            } else if (state === 'ready' && (shopOpen || loreOpen)) {
                showOverlay('ready');
            }
            return;
        }
        if (isSpacebar && !event.repeat) {
            if (state === 'playing') firePopTart();
            else if ((state === 'ready' && !shopOpen && !loreOpen) || state === 'over') beginGame();
        }
        if (state === 'playing' && ['ArrowUp', 'ArrowDown'].includes(event.key)) keys.add(event.key);
    });

    window.addEventListener('keyup', event => keys.delete(event.key));
    window.addEventListener('blur', () => keys.clear());
    window.addEventListener('resize', resizeCanvas);
    window.addEventListener('storage', event => {
        if (event.key === 'nyan-space-high-distance') {
            const value = Number(event.newValue || 0);
            highScore = Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
            highScoreDisplay.textContent = String(highScore).padStart(3, '0');
        } else if (event.key === 'nyan-space-shop-state') {
            try {
                const saved = JSON.parse(event.newValue || 'null');
                starBank = saved && Number.isFinite(saved.starBank) ? Math.max(0, Math.floor(saved.starBank)) : 0;
                bubbleStage = saved && Number.isFinite(saved.bubbleStage)
                    ? Math.min(BUBBLE_STAGE_COSTS.length, Math.max(0, Math.floor(saved.bubbleStage)))
                    : 0;
                launcherStage = saved && Number.isFinite(saved.launcherStage)
                    ? Math.min(LAUNCHER_STAGE_COSTS.length, Math.max(0, Math.floor(saved.launcherStage)))
                    : 0;
                speedUpgradeStage = saved && Number.isFinite(saved.speedUpgradeStage)
                    ? Math.min(SPEED_UPGRADE_MAX_STAGE, Math.max(-1, Math.floor(saved.speedUpgradeStage)))
                    : -1;
                magnetStage = saved && Number.isFinite(saved.magnetStage)
                    ? Math.min(MAGNET_UPGRADE_MAX_STAGE, Math.max(-1, Math.floor(saved.magnetStage)))
                    : -1;
                starBankScore.textContent = String(starBank).padStart(3, '0');
                if (shopOpen) updateShopUI();
            } catch (error) {
                console.warn('Could not read shop progress from another tab:', error);
            }
        }
    });

    showOverlay('ready');
    resizeCanvas();
    requestAnimationFrame(frame);
})();