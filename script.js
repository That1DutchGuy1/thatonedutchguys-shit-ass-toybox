let isAudioInitialized = false;
let hubTheme = null;
let isMusicPlaying = false;

const DEFAULT_TOYBOX_SETTINGS = Object.freeze({
    musicVolume: 100,
    musicEnabled: true,
    memePeekersEnabled: true,
});
const TOYBOX_SETTINGS_STORAGE_KEY = 'shit-ass-toybox-settings';

function loadToyboxSettings() {
    try {
        const storedSettings = localStorage.getItem(TOYBOX_SETTINGS_STORAGE_KEY);
        if (!storedSettings) return { ...DEFAULT_TOYBOX_SETTINGS };

        const parsedSettings = JSON.parse(storedSettings);
        return {
            musicVolume: Number.isFinite(parsedSettings.musicVolume)
                ? Math.max(0, Math.min(100, Math.round(parsedSettings.musicVolume)))
                : DEFAULT_TOYBOX_SETTINGS.musicVolume,
            musicEnabled: typeof parsedSettings.musicEnabled === 'boolean'
                ? parsedSettings.musicEnabled
                : DEFAULT_TOYBOX_SETTINGS.musicEnabled,
            memePeekersEnabled: typeof parsedSettings.memePeekersEnabled === 'boolean'
                ? parsedSettings.memePeekersEnabled
                : DEFAULT_TOYBOX_SETTINGS.memePeekersEnabled,
        };
    } catch (error) {
        console.error('Could not load saved Toybox settings:', error);
        return { ...DEFAULT_TOYBOX_SETTINGS };
    }
}

const toyboxSettings = loadToyboxSettings();
let settingsStatusTimeout = null;

function showSettingsStatus(message) {
    const status = document.getElementById('settings-status');
    if (!status) return;

    window.clearTimeout(settingsStatusTimeout);
    status.textContent = message;
    settingsStatusTimeout = window.setTimeout(() => {
        status.textContent = '';
        settingsStatusTimeout = null;
    }, 3000);
}

function saveToyboxSettings(statusMessage = 'Settings saved.') {
    const isDefault = toyboxSettings.musicVolume === DEFAULT_TOYBOX_SETTINGS.musicVolume
        && toyboxSettings.musicEnabled === DEFAULT_TOYBOX_SETTINGS.musicEnabled
        && toyboxSettings.memePeekersEnabled === DEFAULT_TOYBOX_SETTINGS.memePeekersEnabled;

    try {
        if (isDefault) {
            localStorage.removeItem(TOYBOX_SETTINGS_STORAGE_KEY);
        } else {
            localStorage.setItem(TOYBOX_SETTINGS_STORAGE_KEY, JSON.stringify(toyboxSettings));
        }
        showSettingsStatus(statusMessage);
    } catch (error) {
        console.error('Could not save Toybox settings:', error);
        showSettingsStatus('Could not save settings; changes last only for this visit.');
    }
}

async function detectWindows11() {
    const userAgentData = navigator.userAgentData;
    if (userAgentData?.platform !== 'Windows' || typeof userAgentData.getHighEntropyValues !== 'function') {
        return false;
    }

    try {
        const { platformVersion } = await userAgentData.getHighEntropyValues(['platformVersion']);
        const platformMajorVersion = Number(platformVersion?.split('.')[0]);
        // Windows 11 reports platformVersion 13 or later; Windows 10 does not.
        return Number.isFinite(platformMajorVersion) && platformMajorVersion >= 13;
    } catch (error) {
        console.warn('Could not determine whether this is Windows 11:', error);
        return false;
    }
}

// =========================================
// MOBILE / TABLET DEVICE DETECTION
// Phones, tablets, and iPads all get the black "GET OUT" screen
// instead of the normal warning splash / site. Detection is based on
// the browser's own UA string (plus a touch-point check for modern
// iPads, which disguise themselves as Macs) rather than viewport
// width, so it can't be bypassed just by resizing a desktop window.
// =========================================
function getDeviceType() {
    const ua = navigator.userAgent || navigator.vendor || window.opera || '';
    if (/ChatGPT-User|Claude-User/i.test(ua)) return null;

    // Smart fridges (Samsung Family Hub, LG InstaView ThinQ, etc.) run
    // embedded Tizen/webOS browsers. There's no single standardized UA
    // token for "this is a fridge" the way there is for phones, so this
    // is a best-effort match against the strings these panels are known
    // to expose in the wild, rather than a guaranteed catch-all.
    const isFridgeUA = /family\s*hub|smartfridge|smart\s*fridge|instaview|refrigerator/i.test(ua)
        || (/Tizen/i.test(ua) && /fridge|refrigerator|kitchen/i.test(ua));
    if (isFridgeUA) return 'fridge';

    const isSmartTVUA = /SMART-TV|Tizen|webOS|web0s|SmartTV|wOSBrowser|Google TV|BRAVIA|TCL TV|\bAFT[A-Z0-9]*\b|TitanOS|HbbTV/i.test(ua)
        || (/SamsungBrowser/i.test(ua) && !/Android|Mobile/i.test(ua));
    if (isSmartTVUA) return 'smarttv';

    // Modern iPadOS (13+) reports itself as "Macintosh" in the UA string,
    // so a real Mac has to be told apart from an iPad using touch support.
    // maxTouchPoints isn't always reliably populated by browser device-emulation
    // tools though (e.g. Chrome's Device Toolbar can leave it at 0 even when
    // simulating an iPad Air/Pro), so as a second, independent signal we also
    // check the screen dimensions against the known fixed CSS viewport sizes
    // Apple uses for each iPad model (checked in both orientations).
    const IPAD_VIEWPORT_SIZES = [
        [768, 1024],   // iPad Mini / older 9.7"-10.2" iPads
        [810, 1080],   // iPad (10.9", 10th gen)
        [820, 1180],   // iPad Air (10.9")
        [834, 1194],   // iPad Pro 11"
        [834, 1112],   // iPad Air (10.5")
        [1024, 1366],  // iPad Pro 12.9"
        [1032, 1376],  // iPad Pro 13" (M4)
    ];
    const matchesIpadViewport = () => {
        const w = window.screen.width, h = window.screen.height;
        return IPAD_VIEWPORT_SIZES.some(([a, b]) => (w === a && h === b) || (w === b && h === a));
    };

    const isIpad = /iPad/i.test(ua)
        || (/Macintosh/i.test(ua) && (navigator.maxTouchPoints > 1 || matchesIpadViewport()));
    if (isIpad) return 'ipad';

    const isPhoneUA = /iPhone|iPod|BlackBerry|BB10|IEMobile|Opera Mini|Windows Phone|Mobile.*Firefox/i.test(ua)
        || (/Android/i.test(ua) && /Mobile/i.test(ua));
    if (isPhoneUA) return 'phone';

    const isTabletUA = /Tablet|PlayBook|Kindle|Silk|KFAPWI/i.test(ua)
        || (/Android/i.test(ua) && !/Mobile/i.test(ua));
    if (isTabletUA) return 'tablet';

    return null;
}

const deviceGuardResult = window.deviceGuardResult;
const _uaDeviceType    = deviceGuardResult ? deviceGuardResult.deviceType : getDeviceType();
const visitorAgent     = deviceGuardResult?.visitorAgent || (/ChatGPT-User/i.test(navigator.userAgent)
    ? 'chatgpt'
    : /Claude-User/i.test(navigator.userAgent) ? 'claude' : null);
const _spoofDeviceType = deviceGuardResult ? null : _uaDeviceType === null && !visitorAgent ? getSpoofedDeviceType() : null;
// Also honour the ?spoof=1 flag passed by device-guard.js when it
// bounces a spoofed visitor from a game page back to the hub.
const _spoofParam      = deviceGuardResult ? false : new URLSearchParams(window.location.search).get('spoof') === '1';
const deviceType       = deviceGuardResult ? deviceGuardResult.deviceType : _uaDeviceType || _spoofDeviceType || (_spoofParam ? 'phone' : null);
const isSpoofed        = deviceGuardResult ? deviceGuardResult.isSpoofed : (_uaDeviceType === null && _spoofDeviceType !== null) || _spoofParam;
const isPhone          = deviceType !== null;

// =========================================
// "REQUEST DESKTOP SITE" SPOOF DETECTION
// Desktop-mode swaps navigator.userAgent for a desktop string, so the
// regex checks above can miss it entirely. But it can't fake how the
// primary input actually behaves, or the device's real physical panel
// resolution:
//   - pointer:coarse + hover:none means the primary input is a touch
//     finger, not a mouse/trackpad — true regardless of what the UA
//     string claims.
//   - window.screen.width/height is the device's real screen panel
//     size. This is deliberately NOT window.innerWidth/innerHeight,
//     since desktop-mode DOES distort the reported viewport — but it
//     can't shrink the physical monitor/panel itself.
// Both signals have to agree before this fires, so a touchscreen
// laptop (mouse/trackpad as primary input, desktop-sized panel) won't
// get caught by mistake.
// =========================================
function getSpoofedDeviceType() {
    const touchPrimary = window.matchMedia
        && window.matchMedia('(pointer: coarse)').matches
        && window.matchMedia('(hover: none)').matches;
    if (!touchPrimary) return null;

    const hasTouch = navigator.maxTouchPoints > 0 || 'ontouchstart' in window;
    if (!hasTouch) return null;

    const shortEdge = Math.min(window.screen.width, window.screen.height);
    const longEdge = Math.max(window.screen.width, window.screen.height);

    // Real phone/tablet panels max out well under typical monitor
    // resolutions on at least one axis.
    // Upper bound raised to 1376 to catch iPad Pro 13" (1032×1376).
    if (shortEdge > 1032 || longEdge > 1376) return null;

    const IPAD_VIEWPORT_SIZES = [
        [768, 1024], [810, 1080], [820, 1180],
        [834, 1194], [834, 1112], [1024, 1366],
        [1032, 1376],  // iPad Pro 13" (M4)
    ];
    const isIpadSized = IPAD_VIEWPORT_SIZES.some(
        ([a, b]) => (shortEdge === a && longEdge === b) || (shortEdge === b && longEdge === a)
    );
    if (isIpadSized) return 'ipad';

    return shortEdge <= 480 ? 'phone' : 'tablet';
}

// =========================================
// Helper: wire up the tap-bounce + sound on any ban-screen image
// =========================================
function wireBanScreenImage(imgEl, soundSrc) {
    if (!imgEl) return;
    soundSrc = soundSrc || './hub-assets/splash-sound.mp3';
    const hitTestCanvas = document.createElement('canvas');
    const hitTestCtx = hitTestCanvas.getContext('2d', { willReadFrequently: true });
    let hitTestReady = false;

    function primeHitTestCanvas() {
        hitTestCanvas.width = imgEl.naturalWidth;
        hitTestCanvas.height = imgEl.naturalHeight;
        hitTestCtx.drawImage(imgEl, 0, 0);
        hitTestReady = true;
    }

    if (imgEl.complete && imgEl.naturalWidth > 0) {
        primeHitTestCanvas();
    } else {
        imgEl.addEventListener('load', primeHitTestCanvas);
    }

    imgEl.addEventListener('click', (e) => {
        if (!hitTestReady) return;
        const rect = imgEl.getBoundingClientRect();
        const scaleX = hitTestCanvas.width / rect.width;
        const scaleY = hitTestCanvas.height / rect.height;
        const px = Math.floor((e.clientX - rect.left) * scaleX);
        const py = Math.floor((e.clientY - rect.top) * scaleY);
        if (px < 0 || py < 0 || px >= hitTestCanvas.width || py >= hitTestCanvas.height) return;
        const alpha = hitTestCtx.getImageData(px, py, 1, 1).data[3];
        if (alpha === 0) return;
        new Audio(soundSrc).play().catch(() => {});
        imgEl.classList.remove('tap-bounce');
        void imgEl.offsetWidth;
        imgEl.classList.add('tap-bounce');
    });
}

if (isPhone) {
    if (!deviceGuardResult && !document.querySelector('link[data-ban-screen-styles]')) {
        const banStyles = document.createElement('link');
        banStyles.rel = 'stylesheet';
        banStyles.href = './ban-screen.css';
        banStyles.dataset.banScreenStyles = 'true';
        document.head.append(banStyles);
    }

    // Phone/tablet/iPad detected — lock the page down to just the block screen.
    // Nothing else in this file (splash, toys, about, music, logo spin)
    // gets wired up.
    const pageContentEl = document.getElementById('page-content');
    if (pageContentEl) pageContentEl.inert = true;

    if (isSpoofed) {
        // =============================================
        // SPOOF DETECTED — "Request Desktop Site" mode
        // Show the unique Pingas ban screen instead of
        // the regular mobile block screen.
        // =============================================
        const spoofBlockEl = document.getElementById('spoof-block');
        if (spoofBlockEl) spoofBlockEl.hidden = false;
        document.body.classList.add('spoof-blocked');

        // Populate the dynamic device name in the ban text
        const spoofDeviceWordEl = document.getElementById('spoof-device-word');
        if (spoofDeviceWordEl) {
            spoofDeviceWordEl.textContent = deviceType === 'ipad'   ? 'IPAD'
                                          : deviceType === 'tablet' ? 'TABLET'
                                          : 'PHONE';
        }

        wireBanScreenImage(document.getElementById('spoof-block-img'), './hub-assets/pingas.mp3');

    } else {
        // =============================================
        // Regular mobile / tablet / fridge detection
        // =============================================
        const mobileBlockEl = document.getElementById('mobile-block');
        if (mobileBlockEl) mobileBlockEl.hidden = false;
        document.body.classList.add('mobile-blocked');

        wireBanScreenImage(document.getElementById('mobile-block-img'));

        if (deviceType === 'fridge') {
            // Fridges get a fully custom line instead of the "PUT THAT DAMN
            // ___ AWAY!" template — swap the whole line's content rather
            // than just the device-word span.
            const deviceMessageLineEl = document.getElementById('device-message-line');
            if (deviceMessageLineEl) {
                deviceMessageLineEl.textContent = 'SERIOUSLY? A\u00A0GODDAMN SMARTFRIDGE?!';
            }
        } else if (deviceType === 'smarttv') {
            const deviceMessageLineEl = document.getElementById('device-message-line');
            if (deviceMessageLineEl) {
                deviceMessageLineEl.textContent = 'TURN OFF THAT GODDAMN TV YOU LITTLE SHIT!';
            }
        } else {
            const deviceWordEl = document.getElementById('device-word');
            if (deviceWordEl) {
                deviceWordEl.textContent = deviceType === 'ipad' ? 'IPAD'
                    : deviceType === 'tablet' ? 'TABLET'
                    : 'PHONE';
            }
        }
    }
} else {
    const pageContent = document.getElementById('page-content');
    const windows11ContinueBtn = document.getElementById('windows11-warning-continue');
    const splashScreen = document.getElementById('warning-splash');
    const splashEnterBtn = document.getElementById('splash-enter');
    const splashLeaveBtn = document.getElementById('splash-leave');

    function showMainWarning() {
        const splashAlreadyAccepted = sessionStorage.getItem('splashAccepted') === 'true';

        if (splashAlreadyAccepted) {
            splashScreen.classList.add('splash-hidden');
            document.body.classList.remove('splash-active');
            if (pageContent) pageContent.inert = false;
            document.body.classList.remove('platform-detection-pending');
            initMemePeeker();
            shuffleGameCards();
            startMusic();
            window.finishToyboxLoading?.();
            return;
        }

        document.body.classList.add('splash-active');
        if (pageContent) pageContent.inert = true;
        document.body.classList.remove('platform-detection-pending');

        if (splashEnterBtn) {
            splashEnterBtn.addEventListener('click', () => {
                sessionStorage.setItem('splashAccepted', 'true');
                splashScreen.classList.add('splash-hidden');
                document.body.classList.remove('splash-active');
                if (pageContent) pageContent.inert = false;
                initMemePeeker();
                shuffleGameCards();
                startMusic();
            });
        }

        if (splashLeaveBtn) {
            splashLeaveBtn.addEventListener('click', () => {
                window.location.href = 'https://github.com/That1DutchGuy1/thatonedutchguys-shit-ass-toybox.github.io';
            });
        }
        window.finishToyboxLoading?.();
    }

    function showAgentContent() {
        const roast = visitorAgent === 'chatgpt'
            ? 'CHATGPT-USER, EVEN YOUR ROBOTS NEED DIRECTIONS TO THIS DUMPSTER FIRE.'
            : 'CLAUDE-USER, CLAUDE SAW THIS TOYBOX AND STILL CHOSE TO READ IT. THAT IS ON YOU.';
        const message = document.createElement('p');
        message.className = 'ai-agent-roast';
        message.textContent = roast;
        const toysPanel = pageContent?.querySelector('#toys-panel');
        if (pageContent && toysPanel) pageContent.insertBefore(message, toysPanel);

        splashScreen?.classList.add('splash-hidden');
        document.body.classList.remove('windows11-warning-active', 'splash-active', 'platform-detection-pending');
        if (pageContent) pageContent.inert = false;
        initMemePeeker();
        shuffleGameCards();
        window.finishToyboxLoading?.();
    }

    const windows11Detection = deviceGuardResult?.windows11Detection || detectWindows11();
    windows11Detection.then(isWindows11 => {
        setupGameSearch();
        setupProjectSearch();

        if (visitorAgent) {
            showAgentContent();
            return;
        }

        if (isWindows11 && sessionStorage.getItem('windows11WarningAccepted') !== 'true') {
            document.body.classList.add('windows11-warning-active');
            document.body.classList.add('splash-active');
            if (pageContent) pageContent.inert = true;
            document.body.classList.remove('platform-detection-pending');
            windows11ContinueBtn.addEventListener('click', () => {
                sessionStorage.setItem('windows11WarningAccepted', 'true');
                document.body.classList.remove('windows11-warning-active');
                showMainWarning();
            });
            window.finishToyboxLoading?.();
            return;
        }

        showMainWarning();
    });
}

function startMusic() {
    if (isAudioInitialized) return;
    isAudioInitialized = true;

    hubTheme = new Audio('./hub-assets/hub-theme.mp3');
    hubTheme.loop = true;
    hubTheme.volume = toyboxSettings.musicVolume / 100;
    isMusicPlaying = toyboxSettings.musicEnabled;
    if (isMusicPlaying) hubTheme.play().catch(() => {});

    updateMusicToggleBtn();

    const btn = document.getElementById('music-toggle');
    if (btn) {
        btn.addEventListener('click', () => setMusicEnabled(!toyboxSettings.musicEnabled));
    }
}

function setMusicEnabled(enabled, shouldSave = true) {
    toyboxSettings.musicEnabled = enabled;
    isMusicPlaying = enabled;

    if (hubTheme) {
        if (enabled) {
            hubTheme.play().catch(() => {});
        } else {
            hubTheme.pause();
        }
    }

    const settingsToggle = document.getElementById('settings-music-enabled');
    if (settingsToggle) settingsToggle.checked = enabled;
    updateMusicToggleBtn();
    if (shouldSave) saveToyboxSettings();
}

function updateMusicToggleBtn() {
    const btn = document.getElementById('music-toggle');
    if (!btn) return;
    if (isMusicPlaying) {
        btn.textContent = '🔊 MUSIC ON';
        btn.classList.remove('music-off');
        btn.setAttribute('aria-label', 'Music is on — click to turn off');
    } else {
        btn.textContent = '🔇 MUSIC OFF';
        btn.classList.add('music-off');
        btn.setAttribute('aria-label', 'Music is off — click to turn on');
    }
}

const settingsMusicVolumeInput = document.getElementById('settings-music-volume');
const settingsMusicVolumeValue = document.getElementById('settings-music-volume-value');
const settingsMusicEnabledInput = document.getElementById('settings-music-enabled');
const settingsMemePeekersInput = document.getElementById('settings-meme-peekers-enabled');
const settingsResetBtn = document.getElementById('settings-reset');

function syncSettingsControls() {
    if (settingsMusicVolumeInput) settingsMusicVolumeInput.value = String(toyboxSettings.musicVolume);
    if (settingsMusicVolumeValue) settingsMusicVolumeValue.textContent = `${toyboxSettings.musicVolume}%`;
    if (settingsMusicEnabledInput) settingsMusicEnabledInput.checked = toyboxSettings.musicEnabled;
    if (settingsMemePeekersInput) settingsMemePeekersInput.checked = toyboxSettings.memePeekersEnabled;
}

syncSettingsControls();

if (settingsMusicVolumeInput) {
    settingsMusicVolumeInput.addEventListener('input', () => {
        toyboxSettings.musicVolume = Number(settingsMusicVolumeInput.value);
        if (hubTheme) hubTheme.volume = toyboxSettings.musicVolume / 100;
        if (settingsMusicVolumeValue) settingsMusicVolumeValue.textContent = `${toyboxSettings.musicVolume}%`;
    });
    settingsMusicVolumeInput.addEventListener('change', () => saveToyboxSettings());
}

if (settingsMusicEnabledInput) {
    settingsMusicEnabledInput.addEventListener('change', () => setMusicEnabled(settingsMusicEnabledInput.checked));
}

if (settingsMemePeekersInput) {
    settingsMemePeekersInput.addEventListener('change', () => {
        setMemePeekersEnabled(settingsMemePeekersInput.checked);
    });
}

if (settingsResetBtn) {
    settingsResetBtn.addEventListener('click', () => {
        toyboxSettings.musicVolume = DEFAULT_TOYBOX_SETTINGS.musicVolume;
        if (hubTheme) hubTheme.volume = 1;
        setMusicEnabled(DEFAULT_TOYBOX_SETTINGS.musicEnabled, false);
        setMemePeekersEnabled(DEFAULT_TOYBOX_SETTINGS.memePeekersEnabled, false);
        syncSettingsControls();
        saveToyboxSettings('Settings reset to defaults.');
    });
}

const settingsToggleBtn = document.getElementById('settings-toggle');
const settingsOverlay = document.getElementById('settings-overlay');
const settingsCloseBtn = document.getElementById('settings-close');
const settingsMorshuImage = document.getElementById('settings-morshu');
const settingsMorshuImageSource = settingsMorshuImage?.getAttribute('src');
let settingsMorshuReplayCount = 0;
let settingsReturnFocus = null;

function openSettingsPanel() {
    if (!settingsOverlay) return;
    settingsReturnFocus = document.activeElement;
    if (settingsMorshuImage && settingsMorshuImageSource) {
        const separator = settingsMorshuImageSource.includes('?') ? '&' : '?';
        settingsMorshuReplayCount += 1;
        settingsMorshuImage.src = `${settingsMorshuImageSource}${separator}replay=${settingsMorshuReplayCount}`;
    }
    document.body.classList.add('settings-open');
    settingsOverlay.setAttribute('aria-hidden', 'false');
    if (settingsToggleBtn) settingsToggleBtn.setAttribute('aria-expanded', 'true');
    if (settingsCloseBtn) settingsCloseBtn.focus();
}

function closeSettingsPanel() {
    if (!document.body.classList.contains('settings-open') || !settingsOverlay) return;
    document.body.classList.remove('settings-open');
    settingsOverlay.setAttribute('aria-hidden', 'true');
    if (settingsToggleBtn) settingsToggleBtn.setAttribute('aria-expanded', 'false');
    if (settingsReturnFocus instanceof HTMLElement && settingsReturnFocus.isConnected) {
        settingsReturnFocus.focus();
    }
}

if (settingsToggleBtn) settingsToggleBtn.addEventListener('click', openSettingsPanel);
if (settingsCloseBtn) settingsCloseBtn.addEventListener('click', closeSettingsPanel);
if (settingsOverlay) {
    settingsOverlay.addEventListener('click', event => {
        if (event.target === settingsOverlay) closeSettingsPanel();
    });
}

document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !document.body.classList.contains('settings-open')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    closeSettingsPanel();
});

// =========================================
// TOYS PANEL
// =========================================
const TOYS = [
    {
        id:       'airhorn',
        label:    'MLG AIRHORN',
        img:      './hub-assets/MLG-Airhorn.png',
        sounds:   ['./hub-assets/mlg-airhorn.mp3'],
        overlap:  true,
        cssClass: 'toy-airhorn',
    },
    {
        id:       'pingas',
        label:    'PINGAS',
        img:      './hub-assets/PingasToy.png',
        sounds:   ['./hub-assets/pingas.mp3'],
        overlap:  true,
        cssClass: 'toy-pingas',
    },
    {
        id:       'harkinian',
        label:    'KING HARKINIAN',
        img:      './hub-assets/KingHarkinian.png',
        sounds:   ['./hub-assets/Mah-Boi.mp3'],
        overlap:  true,
        cssClass: 'toy-cd-i-king-harkinian',
    },
    {
        id:       'mama-luigi',
        label:    'MAMA LUIGI',
        img:      './hub-assets/Mama-Luigi.png',
        sounds:   ['./hub-assets/Mama-luigi.mp3'],
        overlap:  true,
        cssClass: 'toy-mama-luigi',
    },
    {
        id:       'mario-toast',
        label:    'MARIO TOAST',
        img:      './hub-assets/Mario-Toast.png',
        sounds:   ['./hub-assets/toast.mp3'],
        overlap:  true,
        cssClass: 'toy-mario-toast',
    }
];

// =========================================
// BEEG TOYBOX TOYS
// Same toys as MINI TOYBOX by default, PLUS any future exclusives!
// 👇 Add BEEG TOYBOX exclusive toys below the spread of TOYS!
// =========================================
const BEEG_TOYS = [
    ...TOYS,
    // 👇 BEEG TOYBOX exclusives go here — e.g.:
    { id: 'weegee', label: 'WEEGEE', img: './hub-assets/Weegee-Head.png', sounds: ['./weegees-mansion/Audio/Weegee/weegee-isolated.mp3'], overlap: true, cssClass: 'toy-weegee' },
    { id: 'spaghetti', label: 'SPAGHETTI', img: './hub-assets/Spaghetti.png', sounds: ['./hub-assets/hotel-luigi-spaghetti.mp3'], overlap: true, cssClass: 'toy-spaghetti' },
    { id: 'michael-rosen', label: 'MICHAEL ROSEN', img: './big-meme-quiz/assets/memes/michael-rosen.png', sounds: ['./whack-a-meme/assets/sounds/nice-score.mp3'], overlap: true, cssClass: 'toy-michael-rosen' },
    { id: 'morshu', label: 'MORSHU', img: './cd-i-meme-soundboard/assets/images/Morshu-CD-i.png', sounds: ['./cd-i-meme-soundboard/assets/soundeffects/Lamp-Oil.mp3'], overlap: true, cssClass: 'toy-morshu' },
    { id: 'i.m. meen', label: 'I.M. MEEN', img: './i-m-meens-book-shred-simulator/assets/images/i-m-meen.png', sounds: ['./i-m-meens-book-shred-simulator/assets/sounds/I-M-Meen-LAUGH.mp3'], overlap: true, cssClass: 'toy-im-meen' },
    { id: 'ganon', label: 'GANON', img: './whack-a-meme/assets/memes/Ganon-CD-i.png', sounds: ['./grand-meme-prix/assets/voicelines/ganon-hit.mp3'], overlap: true, cssClass: 'toy-ganon' },
    { id: 'zelda', label: 'ZELDA', img: './whack-a-meme/assets/memes/Zelda-CD-i.png', sounds: ['./grand-meme-prix/assets/voicelines/zelda-hit.mp3'], overlap: true, cssClass: 'toy-zelda' },
    { id: 'link', label: 'LINK', img: './king-harkinians-personal-chef-simulator/assets/sprites/Link-CD-i.png', sounds: ['./grand-meme-prix/assets/voicelines/link-hit.mp3'], overlap: true, cssClass: 'toy-link' },
    { id: 'chocolate-cake', label: 'CHOCOLATE CAKE', img: './hub-assets/chocolate-cake.png', sounds: ['./hub-assets/chocolate-cake.mp3'], overlap: true, cssClass: 'toy-chocolate-cake' },
];

function buildToysPanel() {
    const panel = document.getElementById('toys-panel');
    if (!panel) return;

    const label = document.createElement('div');
    label.id          = 'toys-panel-label';
    label.textContent = 'MINI TOYBOX';
    panel.appendChild(label);

    TOYS.forEach(toy => {
        const btn = document.createElement('div');
        btn.className = `toy-btn ${toy.cssClass}`;
        btn.title     = toy.label;
        btn.setAttribute('aria-label', toy.label);
        btn.setAttribute('role', 'button');
        btn.setAttribute('tabindex', '0');

        const img = document.createElement('img');
        img.src = toy.img;
        img.alt = toy.label;
        btn.appendChild(img);

        btn.addEventListener('click', () => playToy(toy));
        btn.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') playToy(toy);
        });

        panel.appendChild(btn);
    });
}

function playToy(toy) {
    const src = toy.sounds[Math.floor(Math.random() * toy.sounds.length)];
    if (toy.overlap) {
        const audio = new Audio(src);
        audio.play().catch(() => {});
    } else {
        if (!toy._audio) toy._audio = new Audio(src);
        toy._audio.currentTime = 0;
        toy._audio.play().catch(() => {});
    }
}

if (!isPhone) buildToysPanel();

// =========================================
// BEEG TOYBOX
// =========================================
function buildBeegToybox() {
    const container = document.getElementById('beeg-toys-container');
    if (!container) return;

    BEEG_TOYS.forEach(toy => {
        const btn = document.createElement('div');
        btn.className = `toy-btn ${toy.cssClass}`;
        btn.title     = toy.label;
        btn.setAttribute('aria-label', toy.label);
        btn.setAttribute('role', 'button');
        btn.setAttribute('tabindex', '0');

        const img = document.createElement('img');
        img.src = toy.img;
        img.alt = toy.label;
        btn.appendChild(img);

        btn.addEventListener('click', () => playToy(toy));
        btn.addEventListener('keydown', e => {
            if (e.key === 'Enter' || e.key === ' ') playToy(toy);
        });

        container.appendChild(btn);
    });
}

let beegToyboxIsOpen  = false;
let beegToyboxBuilt   = false;

function setBeegToyboxOpen(open) {
    beegToyboxIsOpen = open;
    document.body.classList.toggle('beeg-toybox-active', open);

    const btn = document.getElementById('beeg-toybox-toggle');
    if (btn) {
        btn.textContent = open ? '✖️ BACK TO TOYBOX' : '🧸 BEEG TOYBOX';
    }

    // Close other panels if open
    if (open && aboutIsOpen) setAboutOpen(false);
    if (open && memeArtIsOpen) setMemeArtOpen(false);
    if (open && ytpTvIsOpen) setYtpTvOpen(false);

    // Build the toybox contents on first open (lazy)
    if (open && !beegToyboxBuilt) {
        buildBeegToybox();
        beegToyboxBuilt = true;
    }
}

const beegToyboxToggleBtn = document.getElementById('beeg-toybox-toggle');
if (beegToyboxToggleBtn && !isPhone) {
    beegToyboxToggleBtn.addEventListener('click', () => setBeegToyboxOpen(!beegToyboxIsOpen));
}

// =========================================
// ABOUT / README + WIKI VIEW
// =========================================

// =========================================
// EXTERNAL DOCS
// These are hosted externally on my other GitHub repos, and are loaded dynamically into the About viewer!
// They'll show up after the local README, Wiki, and privacy policy pages,
// navigated with the same left/right arrows. Easy peasy! 🎉
// =========================================
const EXTERNAL_DOCS = [
    // My external Markdown docs!
{ label: '👱🏻‍♂️ Profile README', url: 'https://raw.githubusercontent.com/That1DutchGuy1/That1DutchGuy1/refs/heads/main/README.md' },
{ label: '📀 DVD-R ISO Hangar', url: 'https://raw.githubusercontent.com/That1DutchGuy1/That-One-Dutch-Guys-DVD-R-ISO-Hangar/refs/heads/main/README.md' },
{ label: '👑 King Harkinian Desktop Pet', url: 'https://raw.githubusercontent.com/That1DutchGuy1/King-Harkinian-Desktop-Pet/refs/heads/main/README.md' },
{ label: '🐧 Harkinitux Desktop Companion', url: 'https://raw.githubusercontent.com/That1DutchGuy1/Harkinitux-Desktop-Companion/refs/heads/main/README.md' },
{ label: '🦠 Weegee Virus Prank App', url: 'https://raw.githubusercontent.com/That1DutchGuy1/The-Weegee-Virus-Prank/refs/heads/main/README.md' },
{ label: '👕 GTA 5 YTP T-shirts', url: 'https://raw.githubusercontent.com/That1DutchGuy1/Gta-5-YTP-themed-t-shirts-for-Franklin/refs/heads/main/README.md' },
{ label: '💥 Funny Error Messages for Linux Mint 22', url: 'https://raw.githubusercontent.com/That1DutchGuy1/Funny-Error-Messages-for-Linux-Mint-22/refs/heads/main/README.md' },
{ label: '🤪 CD-i WhatsApp Sticker Pack', url: 'https://raw.githubusercontent.com/That1DutchGuy1/Funny-CD-i-Themed-WhatsApp-Sticker-Pack/refs/heads/main/README.md' },
{ label: '🖼️ My Fucking Artwork', url: 'https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/refs/heads/main/README.md' },
{ label: '🔊 Soundbuttons', url: 'https://raw.githubusercontent.com/That1DutchGuy1/That-One-Dutch-Guys-Soundbuttons/refs/heads/main/README.md' },
{ label: '📼 My YTP Videos', url: 'https://raw.githubusercontent.com/That1DutchGuy1/My-YTP-videos/refs/heads/main/README.md' },
{ label: '🕺🏻 Terminal Rickroll', url: 'https://raw.githubusercontent.com/That1DutchGuy1/Terminal-Rickroll-for-Linux-Mint-22/refs/heads/main/README.md'},
{ label: "🌐 That1DutchGuy's Meme New Tab", url: 'https://raw.githubusercontent.com/That1DutchGuy1/that1dutchguys-meme-newtab/refs/heads/main/README.md' },
];

// =========================================
// DOC SYSTEM — README, Wiki, and privacy policy are local files.
// Any entries in EXTERNAL_DOCS get appended after them.
// The left/right arrows navigate through ALL of them in order.
// =========================================
const aboutToggleBtn   = document.getElementById('about-toggle');
const myProjectsToggleBtn = document.getElementById('my-projects-toggle');
const projectCardsEl   = document.getElementById('project-cards');
const readmeContentEl  = document.getElementById('readme-content');
const wikiContentEl    = document.getElementById('wiki-content');
const privacyPolicyContentEl = document.getElementById('privacy-policy-content');
const licenseContentEl = document.getElementById('license-content');
const localDocContentEls = {
    readme: readmeContentEl,
    wiki: wikiContentEl,
    privacy: privacyPolicyContentEl,
    license: licenseContentEl,
};
const docTitleLabel    = document.getElementById('doc-title-label');
const arrowLeft        = document.getElementById('doc-arrow-left');
const arrowRight       = document.getElementById('doc-arrow-right');

const MY_PROJECTS = [
    {
        title: "ThatDutchGuy's DVD-R ISO Hangar",
        description: "My YTP preservation project!",
        url: 'https://github.com/That1DutchGuy1/That-One-Dutch-Guys-DVD-R-ISO-Hangar',
        image: './projectcard-images/projectcard-bg-that-one-dutch-guys-dvd-r-iso-hangar.png',
    },
    {
        title: "That1DutchGuy's Meme New Tab",
        description: 'BE GONE CORPORATE ASS NEW TAB!',
        url: 'https://github.com/That1DutchGuy1/that1dutchguys-meme-newtab',
        image: './projectcard-images/projectcard-bg-meme-newtab.png',
    },
    {
        title: 'King Harkinian Desktop Pet',
        description: 'The ultimate Python Linux Mint desktop pet!',
        url: 'https://github.com/That1DutchGuy1/King-Harkinian-Desktop-Pet',
        image: './projectcard-images/projectcard-bg-king-harkinian-desktop-pet.png',
    },
    {
        title: 'The Weegee Virus Prank',
        description: 'Weegee infiltrates your Linux Mint system!',
        url: 'https://github.com/That1DutchGuy1/The-Weegee-Virus-Prank',
        image: './projectcard-images/projectcard-bg-the-weegee-virus-prank.png',
    },
    {
        title: 'Funny CD-i WhatsApp Sticker Pack',
        description: 'Send hilarious CD-i themed stickers on WhatsApp!',
        url: 'https://github.com/That1DutchGuy1/Funny-CD-i-Themed-WhatsApp-Sticker-Pack',
        image: './projectcard-images/projectcard-bg-funny-cd-i-whatsapp-sticker-pack.png',
    },
    {
        title: 'Terminal Rickroll for Linux Mint 22',
        description: 'Get rickrolled in your Linux terminal lol!',
        url: 'https://github.com/That1DutchGuy1/Terminal-Rickroll-for-Linux-Mint-22',
        image: './projectcard-images/projectcard-bg-terminal-rickroll-for-linux-mint-22.png',
    },
    {
        title: 'Harkinitux Desktop Companion',
        description: 'The King got fused together with Tux!',
        url: 'https://github.com/That1DutchGuy1/Harkinitux-Desktop-Companion',
        image: './projectcard-images/projectcard-bg-harkinitux-desktop-companion.png',
    },
    {
        title: 'GTA 5 YTP T-Shirt Pack For Franklin',
        description: 'Gives Franklin some YTP tees!',
        url: 'https://github.com/That1DutchGuy1/Gta-5-YTP-themed-t-shirts-for-Franklin',
        image: './projectcard-images/projectcard-bg-gta-5-ytp-t-shirt-pack.png',
    },
    {
        title: "That1DutchGuy's Stupid Soundbuttons",
        description: "Spam the fucking buttons!",
        url: 'https://github.com/That1DutchGuy1/That-One-Dutch-Guys-Soundbuttons',
        image: './projectcard-images/projectcard-bg-that-one-dutch-guys-stupid-soundbuttons.png',
    },
    {
        title: "Funny Error Messages for Linux Mint 22",
        description: 'BE GONE BORING ERROR MESSAGES!',
        url: 'https://github.com/That1DutchGuy1/Funny-Error-Messages-for-Linux-Mint-22',
        image: './projectcard-images/projectcard-bg-funny-error-messages-for-linux-mint-22.png',
    },
    {
        title: "My Fucking Artwork",
        description: 'All of this should be hanging in a museum!',
        url: 'https://github.com/That1DutchGuy1/My-Fucking-Artwork',
        image: './projectcard-images/projectcard-bg-my-fucking-artwork.png',
    },
    {
        title: "My YTP Videos",
        description: 'Stores all of my YTP videos, which are watchable in YTP TV!',
        url: 'https://github.com/That1DutchGuy1/My-YTP-videos',
        image: './projectcard-images/projectcard-bg-my-ytp-videos.png',
    },
    {
        title: "Fight 'Em 'Til You Can't",
        description: 'The only serious game I ever made lol!',
        url: 'https://that1dutchguy1.itch.io/fight-em-til-you-cant',
        image: './projectcard-images/projectcard-bg-fight-em-til-you-cant.png',
        buttonLabel: 'Play on Itch.io',
    }
];

function renderProjectCards() {
    if (!projectCardsEl) return;

    MY_PROJECTS.forEach((project) => {
        const card = document.createElement('article');
        card.className = 'game-card project-card';
        card.style.setProperty('--project-card-image', `url("${project.image}")`);

        const title = document.createElement('h3');
        title.textContent = project.title;

        const description = document.createElement('p');
        description.textContent = project.description;

        const link = document.createElement('a');
        link.className = 'play-button';
        link.href = project.url;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = project.buttonLabel || 'View on GitHub';

        card.append(title, description, link);
        projectCardsEl.appendChild(card);
    });
}

renderProjectCards();

// Build the full doc list: local documents first, then external docs.
const DOC_LIST = [
    { id: 'readme', label: '📖 README.md',  local: true  },
    { id: 'wiki',   label: '📚 Wiki.md',    local: true  },
    { id: 'privacy', label: '🔒 privacy-policy.md', local: true },
    { id: 'license', label: '⚖️ LICENSE.md', local: true },
    ...EXTERNAL_DOCS.map((d, i) => ({
        id:    'ext-' + i,
        label: d.label,
        url:   d.url,
        local: false,
    })),
];

let aboutIsOpen  = false;
let currentDocIndex = 0;

function setMyProjectsOpen(open) {
    document.body.classList.toggle('about-projects-active', open);
    if (myProjectsToggleBtn) {
        myProjectsToggleBtn.textContent = open ? '📖 BACK TO ABOUT' : '📁 MY PROJECTS';
        myProjectsToggleBtn.setAttribute('aria-pressed', open ? 'true' : 'false');
    }
}

// Per-doc load state: null = not loaded, 'loading', 'done', 'error'
const docLoadState = {};
// Cache for fetched external markdown HTML (keyed by doc id)
const docContentCache = {};

function addMarkdownCodeCopyButtons(containerEl) {
    containerEl.querySelectorAll('pre > code').forEach(code => {
        const pre = code.parentElement;
        const wrapper = document.createElement('div');
        const button = document.createElement('button');

        wrapper.className = 'markdown-code-block';
        pre.parentNode.insertBefore(wrapper, pre);
        wrapper.appendChild(pre);

        button.type = 'button';
        button.className = 'markdown-copy-button';
        button.textContent = '📋 COPY';
        button.setAttribute('aria-label', 'Copy code block');
        button.title = 'Copy code to clipboard';
        wrapper.appendChild(button);
    });
}

document.addEventListener('click', event => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('.markdown-copy-button');
    if (!(button instanceof HTMLButtonElement)) return;

    const code = button.closest('.markdown-code-block')?.querySelector('pre > code');
    if (!code) {
        console.error('Markdown copy button has no associated code block.');
        button.textContent = 'ERROR';
        button.title = 'Could not find the code block.';
        return;
    }

    if (!navigator.clipboard?.writeText) {
        button.textContent = 'UNAVAILABLE';
        button.title = 'Clipboard access is unavailable in this browser or context.';
        return;
    }

    button.disabled = true;
    navigator.clipboard.writeText(code.textContent || '')
        .then(() => {
            button.textContent = 'COPIED!';
            button.title = 'Copied code to clipboard';
            setTimeout(() => {
                if (!button.isConnected) return;
                button.textContent = '📋 COPY';
                button.title = 'Copy code to clipboard';
            }, 1800);
        })
        .catch(error => {
            console.error('Could not copy Markdown code block:', error);
            button.textContent = 'FAILED';
            button.title = error instanceof Error ? error.message : 'Clipboard copy failed.';
        })
        .finally(() => {
            button.disabled = false;
        });
});

function setAboutOpen(open) {
    aboutIsOpen = open;
    setMyProjectsOpen(false);
    document.body.classList.toggle('about-active', open);

    if (aboutToggleBtn) {
        aboutToggleBtn.textContent = open ? '✖️ CLOSE' : '📖 ABOUT';
        aboutToggleBtn.setAttribute('aria-pressed', open ? 'true' : 'false');
    }

    if (open) {
        // Close BEEG TOYBOX if it's open
        if (beegToyboxIsOpen) setBeegToyboxOpen(false);
        if (memeArtIsOpen) setMemeArtOpen(false);
        if (ytpTvIsOpen) setYtpTvOpen(false);
        // Always land on README when opening About
        navigateToDoc(0);
    }
}

function navigateToDoc(index) {
    if (index < 0 || index >= DOC_LIST.length) return;
    currentDocIndex = index;
    const doc = DOC_LIST[index];

    // Update title bar
    if (docTitleLabel) docTitleLabel.textContent = doc.label;

    // Arrow states — dim at the ends
    if (arrowLeft)  arrowLeft.classList.toggle('arrow-inactive',  index === 0);
    if (arrowRight) arrowRight.classList.toggle('arrow-inactive', index === DOC_LIST.length - 1);

    // Update arrows' tooltip titles so hovering shows what's next/prev
    if (arrowLeft)  arrowLeft.title  = index > 0                      ? DOC_LIST[index - 1].label : '';
    if (arrowRight) arrowRight.title = index < DOC_LIST.length - 1    ? DOC_LIST[index + 1].label : '';

    // Show/hide the right content container and load if needed
    Object.values(localDocContentEls).forEach(el => {
        if (el) el.style.display = 'none';
    });
    hideAllExternalDocEls();

    if (doc.local) {
        const el = localDocContentEls[doc.id];
        if (!el) return;
        el.style.display = '';
        if (!docLoadState[doc.id]) loadLocalDoc(doc.id);
    } else {
        showExternalDoc(doc);
    }
}

// Hide all dynamically created external doc elements
function hideAllExternalDocEls() {
    document.querySelectorAll('.ext-doc-content').forEach(el => el.style.display = 'none');
}

// ── Local doc loader ─────────────────────────────────────────────────────────

function loadLocalDoc(which) {
    docLoadState[which] = 'loading';
    const el = localDocContentEls[which];
    const filename = {
        readme: 'README.md',
        wiki: 'Wiki.md',
        privacy: 'privacy-policy.md',
        license: 'LICENSE.md',
    }[which];
    if (!el || !filename) throw new Error('Unknown local document: ' + which);

    fetch(filename)
        .then(res => {
            if (!res.ok) throw new Error('status ' + res.status);
            return res.text();
        })
        .then(markdown => {
            el.innerHTML = marked.parse(markdown);
            addMarkdownCodeCopyButtons(el);
            docLoadState[which] = 'done';
        })
        .catch(err => {
            el.innerHTML =
                '<p>Could not load ' + filename + ' (' + err.message + '). ' +
                'Make sure ' + filename + ' sits in the same folder as index.html, ' +
                'and that you\'re viewing this over a local/real server rather ' +
                'than opening the file directly.</p>';
            docLoadState[which] = 'error';
        });
}

// ── External doc loader ───────────────────────────────────────────────────────

// Rewrites relative URLs in a rendered external doc so that repo-relative
// image paths (e.g. ./king-pet/King.png or ../assets/foo.png) resolve correctly
// against the raw.githubusercontent.com base URL of the doc, instead of
// trying to load from the Toybox domain and 404ing. Also fixes relative
// anchor hrefs so in-repo links open on GitHub rather than going nowhere.
function rewriteRelativeUrls(containerEl, docUrl) {
    // Build a base URL from the doc's raw URL.
    // e.g. https://raw.githubusercontent.com/User/Repo/refs/heads/main/README.md
    //   →  https://raw.githubusercontent.com/User/Repo/refs/heads/main/
    const base = docUrl.substring(0, docUrl.lastIndexOf('/') + 1);

    // For anchor hrefs pointing to other .md files or relative paths,
    // we'll link to the GitHub HTML view instead of raw so it's readable.
    // e.g. raw.githubusercontent.com/User/Repo/refs/heads/main/
    //   →  github.com/User/Repo/blob/main/
    const githubBase = base
        .replace('https://raw.githubusercontent.com/', 'https://github.com/')
        .replace('/refs/heads/', '/blob/');

    // Fix <img src="..."> — load images from raw.githubusercontent.com
    containerEl.querySelectorAll('img').forEach(img => {
        const src = img.getAttribute('src');
        if (src && !src.match(/^(https?:|data:|\/\/)/)) {
            img.src = new URL(src, base).href;
        }
    });

    // Fix <a href="..."> — open relative links on GitHub in a new tab
    containerEl.querySelectorAll('a').forEach(a => {
        const href = a.getAttribute('href');
        if (href && !href.match(/^(https?:|mailto:|#|\/\/)/)) {
            a.href   = new URL(href, githubBase).href;
            a.target = '_blank';
            a.rel    = 'noopener noreferrer';
        }
    });
}

function showExternalDoc(doc) {
    hideAllExternalDocEls();

    // Get or create a content div for this external doc
    let el = document.getElementById('ext-doc-' + doc.id);
    if (!el) {
        el = document.createElement('div');
        el.id        = 'ext-doc-' + doc.id;
        el.className = 'ext-doc-content markdown-content';
        // Insert it after wiki-content inside readme-panel
        const panel = document.getElementById('readme-panel');
        if (panel) panel.appendChild(el);
    }

    el.style.display = '';

    // Already loaded — nothing to do!
    if (docLoadState[doc.id] === 'done' || docLoadState[doc.id] === 'loading') return;

    // Kick off the fetch
    docLoadState[doc.id] = 'loading';
    el.innerHTML = '<p class="readme-loading">loading ' + doc.label + ' ...</p>';

    fetch(doc.url)
        .then(res => {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.text();
        })
        .then(markdown => {
            el.innerHTML = marked.parse(markdown);
            addMarkdownCodeCopyButtons(el);
            rewriteRelativeUrls(el, doc.url);
            docLoadState[doc.id] = 'done';
        })
        .catch(err => {
            el.innerHTML =
                '<p>Could not load <strong>' + doc.label + '</strong> (' + err.message + '). ' +
                'Make sure the URL is a raw Markdown URL (raw.githubusercontent.com) ' +
                'and not a regular GitHub page URL.</p>';
            docLoadState[doc.id] = 'error';
        });
}

if (aboutToggleBtn && !isPhone) {
    aboutToggleBtn.addEventListener('click', () => setAboutOpen(!aboutIsOpen));
}

if (myProjectsToggleBtn && !isPhone) {
    myProjectsToggleBtn.addEventListener('click', () => {
        setMyProjectsOpen(!document.body.classList.contains('about-projects-active'));
    });
}

if (arrowRight && !isPhone) {
    arrowRight.addEventListener('click', () => {
        if (currentDocIndex < DOC_LIST.length - 1) navigateToDoc(currentDocIndex + 1);
    });
}

if (arrowLeft && !isPhone) {
    arrowLeft.addEventListener('click', () => {
        if (currentDocIndex > 0) navigateToDoc(currentDocIndex - 1);
    });
}

// --- LOGO SMOOTH SPIN ANIMATION ---
const logo = document.querySelector('.main-logo');
let animationFrameId;
let currentRotation = 0;
let isHovered = false;

if (logo && !isPhone) {
    const logoParent = logo.closest('a');

    function spin() {
        if (!isHovered) return;
        currentRotation += 3;
        logo.style.transform = `rotate(${currentRotation}deg)`;
        animationFrameId = requestAnimationFrame(spin);
    }

    logoParent.addEventListener('mouseenter', () => {
        isHovered = true;
        logo.style.transition = 'none';
        animationFrameId = requestAnimationFrame(spin);
    });

    logoParent.addEventListener('mouseleave', () => {
        isHovered = false;
        cancelAnimationFrame(animationFrameId);
        logo.style.transition = 'transform 0.6s cubic-bezier(0.25, 1, 0.5, 1)';
        const remainder = currentRotation % 360;
        currentRotation = currentRotation + (360 - remainder);
        logo.style.transform = `rotate(${currentRotation}deg)`;
    });
}
// =========================================
// GAMEPAD / CONTROLLER NAVIGATION
// D-Pad = move between buttons/toys/game-cards, Right Stick = scroll,
// Cross (X) = select/activate, Circle (O) = back/close.
//
// Button/axis indices below follow the Gamepad API's "standard" layout,
// which is POSITION-based rather than label-based, so this works the
// same way on a DualShock 4, Xbox controller, Switch Pro controller,
// or most other modern gamepads — it's just tuned to feel right for a
// PS4 pad since that's what it's named after.
// =========================================
if (!isPhone) {
    initGamepadNav();
}

function initGamepadNav() {
    const STICK_DEADZONE    = 0.2;
    const SCROLL_SPEED      = 18;  // px per frame at full stick deflection
    const DPAD_REPEAT_DELAY = 380; // ms held before repeat kicks in
    const DPAD_REPEAT_RATE  = 130; // ms between repeats while held

    let activeGamepadIndex = null;
    let rafId = null;
    let selectedEl = null;
    const btnState = {};

    // ---- Input mode tracking ----
    // 'gamepad' = controller is driving; show the selection ring.
    // 'pointer' = mouse/keyboard is driving; hide the ring.
    //
    // Critical invariant: refreshSelection() runs inside pollGamepad() at 60 fps.
    // Without this flag it would re-add the ring immediately after clearSelection()
    // removes it, making the ring impossible to dismiss via mouse/keyboard.
    let inputMode = 'pointer';

    function enterGamepadMode() {
        inputMode = 'gamepad';
        refreshSelection(); // always run — establishes selection on first button press
    }

    function enterPointerMode() {
        inputMode = 'pointer';
        clearSelection();
    }

    // Mousemove: skip the very first event (browsers often fire a synthetic one on
    // load before the user has moved the cursor), then require a 4px delta.
    // Use pointermove (not mousemove) and pointerdown to detect real mouse/touch input.
    // Reasons we avoid the alternatives:
    //   - 'mousemove' fires synthetically when the page scrolls under a stationary
    //     cursor, including when scrollIntoView() runs — that was clearing the
    //     selection immediately after it was set.
    //   - 'keydown' is synthesized by some browsers from gamepad button presses,
    //     which killed the selection the instant a button was pressed.
    // 'pointermove' with pointerType 'mouse' is only fired by real hardware movement.
    let lastPX = -1, lastPY = -1;
    window.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse') return;
        if (lastPX === -1) { lastPX = e.clientX; lastPY = e.clientY; return; }
        if (Math.abs(e.clientX - lastPX) < 4 && Math.abs(e.clientY - lastPY) < 4) return;
        lastPX = e.clientX; lastPY = e.clientY;
        enterPointerMode();
    }, { passive: true });

    window.addEventListener('pointerdown', e => {
        if (e.pointerType === 'mouse' || e.pointerType === 'touch') enterPointerMode();
    }, { passive: true });

    // ---- Toast ----
    const toast = document.createElement('div');
    toast.className = 'gamepad-toast';
    document.body.appendChild(toast);
    let toastTimeout;

    function showToast(msg) {
        toast.textContent = msg;
        toast.classList.add('gamepad-toast-visible');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => toast.classList.remove('gamepad-toast-visible'), 3500);
    }

    // ---- Gamepad connect / disconnect ----
    // We do NOT rely on the 'gamepadconnected' event at all.
    // On Chrome/Linux, that event only fires after a user gesture on the
    // exact document — and the splash screen's inert overlay means the
    // gesture often happens before the page is live, so the event is
    // missed and activeGamepadIndex stays null forever.
    //
    // Instead: the rAF poll loop itself scans getGamepads() every frame.
    // The moment a pad shows up it latches in. No event required.
    //
    // Disconnect is still handled via the event because getGamepads()
    // returns null slots for disconnected pads anyway, so the poll loop
    // already handles it gracefully — the event just gives us the toast.
    window.addEventListener('gamepaddisconnected', e => {
        if (e.gamepad.index !== activeGamepadIndex) return;
        activeGamepadIndex = null;
        enterPointerMode();
        showToast('🎮 Controller disconnected');
    });

    // Kick off the rAF loop immediately — it will find the pad itself.
    rafId = requestAnimationFrame(pollGamepad);

    // ---- Context ----
    function getContext() {
        if (document.body.classList.contains('windows11-warning-active')) return 'windows11-warning';
        if (document.body.classList.contains('splash-active'))       return 'splash';
        if (document.body.classList.contains('settings-open'))       return 'settings';
        if (document.body.classList.contains('about-active'))        return 'about';
        if (document.body.classList.contains('beeg-toybox-active'))  return 'beeg';
        if (document.body.classList.contains('meme-art-active'))     return 'meme-art';
        if (document.body.classList.contains('ytp-tv-active'))       return 'ytp-tv';
        return 'hub';
    }

    function getNavigableElements() {
        const ctx = getContext();
        const about = document.getElementById('about-toggle');
        const myProjects = document.getElementById('my-projects-toggle');
        const settings = document.getElementById('settings-toggle');
        const music = document.getElementById('music-toggle');
        const beeg  = document.getElementById('beeg-toybox-toggle');
        const memeArt = document.getElementById('meme-art-toggle');
        const ytpTv = document.getElementById('ytp-tv-toggle');

        if (ctx === 'windows11-warning') {
            return [document.getElementById('windows11-warning-continue')].filter(Boolean);
        }
        if (ctx === 'splash') {
            return [document.getElementById('splash-enter'), document.getElementById('splash-leave')]
                .filter(Boolean);
        }
        if (ctx === 'settings') {
            return [
                document.getElementById('settings-close'),
                document.getElementById('settings-music-volume'),
                document.getElementById('settings-music-enabled'),
                document.getElementById('settings-meme-peekers-enabled'),
                document.getElementById('settings-reset'),
            ].filter(Boolean);
        }
        if (ctx === 'about') {
            const els = [about, myProjects].filter(Boolean);
            if (document.body.classList.contains('about-projects-active')) {
                const projectSearch = document.getElementById('project-search-input');
                if (projectSearch) els.push(projectSearch);
                document.querySelectorAll('#project-cards .project-card:not([hidden]) .play-button').forEach(el => els.push(el));
            }
            if (music) els.push(music);
            return els;
        }
        if (ctx === 'beeg') {
            const els = [beeg, music].filter(Boolean);
            document.querySelectorAll('#beeg-toys-container .toy-btn').forEach(el => els.push(el));
            return els;
        }
        if (ctx === 'meme-art') {
            return [
                memeArt,
                music,
                document.getElementById('meme-art-arrow-left'),
                document.getElementById('meme-art-download'),
                document.getElementById('meme-art-arrow-right'),
            ].filter(Boolean);
        }
        if (ctx === 'ytp-tv') {
            return [
                ytpTv,
                music,
                document.getElementById('ytp-tv-arrow-left'),
                document.getElementById('ytp-tv-play-btn'),
                document.getElementById('ytp-tv-restart-btn'),
                document.getElementById('ytp-tv-scrubber'),
                document.getElementById('ytp-tv-mute-btn'),
                document.getElementById('ytp-tv-vol-slider'),
                document.getElementById('ytp-tv-fullscreen-btn'),
                document.getElementById('ytp-tv-arrow-right'),
            ].filter(Boolean);
        }
        const els = [];
        if (about) els.push(about);
        if (settings) els.push(settings);
        if (beeg)  els.push(beeg);
        if (memeArt) els.push(memeArt);
        if (ytpTv) els.push(ytpTv);
        if (music) els.push(music);
        document.querySelectorAll('.toy-btn').forEach(el => els.push(el));
        document.querySelectorAll('.game-card:not([hidden])').forEach(el => els.push(el));
        return els;
    }

    function getScrollTarget() {
        const ctx = getContext();
        if (ctx === 'settings') return document.getElementById('settings-panel');
        if (ctx === 'about')  return document.getElementById('readme-view');
        if (ctx === 'splash') return document.getElementById('warning-splash');
        if (ctx === 'meme-art') return document.getElementById('meme-art-view');
        if (ctx === 'ytp-tv') return document.getElementById('ytp-tv-view');
        return null;
    }

    // ---- Selection handling ----
    function clearSelection() {
        if (selectedEl) selectedEl.classList.remove('gamepad-selected');
        selectedEl = null;
    }

    // Only auto-picks list[0] when we are actively in gamepad mode.
    function refreshSelection() {
        if (inputMode !== 'gamepad') return;
        const list = getNavigableElements();
        if (!list.length) { clearSelection(); return; }
        if (!selectedEl || !list.includes(selectedEl)) select(list[0]);
    }

    function select(el) {
        if (!el || selectedEl === el) return;
        if (selectedEl) selectedEl.classList.remove('gamepad-selected');
        selectedEl = el;
        selectedEl.classList.add('gamepad-selected');
        // Manual scroll — scrollIntoView() triggers scroll events that some browsers
        // convert into synthetic pointermove, immediately flipping back to pointer mode.
        const r = selectedEl.getBoundingClientRect();
        const margin = 20;
        const panel = getContext() === 'settings'
            ? document.getElementById('settings-panel')
            : selectedEl.closest('#toys-panel');
        if (panel) {
            const panelRect = panel.getBoundingClientRect();
            if (r.bottom > panelRect.bottom - margin) {
                panel.scrollBy({ top: r.bottom - panelRect.bottom + margin, behavior: 'smooth' });
            } else if (r.top < panelRect.top + margin) {
                panel.scrollBy({ top: r.top - panelRect.top - margin, behavior: 'smooth' });
            }
            return;
        }
        if (r.bottom > window.innerHeight - margin)
            window.scrollBy({ top: r.bottom - window.innerHeight + margin, behavior: 'smooth' });
        else if (r.top < margin)
            window.scrollBy({ top: r.top - margin, behavior: 'smooth' });
    }

    // ---- Spatial navigation ----
    function moveSelection(direction) {
        enterGamepadMode();
        const list = getNavigableElements();
        if (!list.length) return;
        if (!selectedEl || !list.includes(selectedEl)) { select(list[0]); return; }

        const curRect = selectedEl.getBoundingClientRect();
        const cx = curRect.left + curRect.width  / 2;
        const cy = curRect.top  + curRect.height / 2;

        let best = null, bestScore = Infinity;
        list.forEach(el => {
            if (el === selectedEl) return;
            const r  = el.getBoundingClientRect();
            const ex = r.left + r.width  / 2;
            const ey = r.top  + r.height / 2;
            const dx = ex - cx, dy = ey - cy;

            let inDir = false, score = 0;
            if (direction === 'up')    { inDir = dy < -1; score = Math.abs(dy) + Math.abs(dx) * 1.5; }
            if (direction === 'down')  { inDir = dy >  1; score = Math.abs(dy) + Math.abs(dx) * 1.5; }
            if (direction === 'left')  { inDir = dx < -1; score = Math.abs(dx) + Math.abs(dy) * 1.5; }
            if (direction === 'right') { inDir = dx >  1; score = Math.abs(dx) + Math.abs(dy) * 1.5; }

            if (inDir && score < bestScore) { bestScore = score; best = el; }
        });
        if (best) select(best);
    }

    function adjustSelectedRange(direction) {
        if (!(selectedEl instanceof HTMLInputElement) || selectedEl.type !== 'range') return false;

        const min = Number(selectedEl.min || 0);
        const max = Number(selectedEl.max || 100);
        const step = Number(selectedEl.step);
        const increment = Number.isFinite(step) && step > 0
            ? step * Math.max(1, Math.round((max - min) / 100 / step))
            : Math.max(1, (max - min) / 100);
        const value = Math.min(max, Math.max(min, Number(selectedEl.value) + direction * increment));
        selectedEl.value = String(value);
        selectedEl.dispatchEvent(new Event('input', { bubbles: true }));
        selectedEl.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
    }

    function activateSelection() {
        enterGamepadMode();
        if (!selectedEl) return; // enterGamepadMode → refreshSelection already picked one; bail cleanly
        if (selectedEl instanceof HTMLInputElement && selectedEl.type === 'range') return;
        if (selectedEl.classList.contains('game-card')) {
            const link = selectedEl.querySelector('.play-button');
            if (link) { link.click(); return; }
        }
        selectedEl.click();
    }

    function goBack() {
        enterGamepadMode();
        if (getContext() === 'settings') {
            const btn = document.getElementById('settings-close');
            if (btn) btn.click();
        } else if (getContext() === 'about') {
            const btn = document.getElementById('about-toggle');
            if (btn) btn.click();
        } else if (getContext() === 'beeg') {
            const btn = document.getElementById('beeg-toybox-toggle');
            if (btn) btn.click();
        } else if (getContext() === 'meme-art') {
            const btn = document.getElementById('meme-art-toggle');
            if (btn) btn.click();
        } else if (getContext() === 'ytp-tv') {
            const btn = document.getElementById('ytp-tv-toggle');
            if (btn) btn.click();
        }
    }

    // L1 in About context = previous doc (left arrow)
    function docNavLeft() {
        enterGamepadMode();
        const ctx = getContext();
        if (ctx === 'meme-art') { memeArtPrev(); return; }
        if (ctx === 'ytp-tv') { ytpPrev(); return; }
        if (ctx !== 'about') return;
        if (currentDocIndex > 0) {
            navigateToDoc(currentDocIndex - 1);
            showToast(DOC_LIST[currentDocIndex].label);
        }
    }

    // R1 in About context = next doc (right arrow)
    function docNavRight() {
        enterGamepadMode();
        const ctx = getContext();
        if (ctx === 'meme-art') { memeArtNext(); return; }
        if (ctx === 'ytp-tv') { ytpNext(); return; }
        if (ctx !== 'about') return;
        if (currentDocIndex < DOC_LIST.length - 1) {
            navigateToDoc(currentDocIndex + 1);
            showToast(DOC_LIST[currentDocIndex].label);
        }
    }

    // ---- Non-standard mapping detection & remapping ----
    //
    // On Linux (including Linux Mint), Chrome/Chromium frequently exposes the
    // DualShock 4 with gp.mapping === "" (empty string) instead of "standard".
    // In that raw layout, button and axis indices are completely different:
    //
    //  RAW DS4 layout (Linux, non-standard):
    //   buttons[0]  = Square        buttons[1]  = Cross (✕)
    //   buttons[2]  = Circle (O)    buttons[3]  = Triangle
    //   buttons[4]  = L1            buttons[5]  = R1
    //   buttons[6]  = L2 (analog)   buttons[7]  = R2 (analog)
    //   buttons[8]  = Share         buttons[9]  = Options
    //   buttons[10] = L3            buttons[11] = R3
    //   buttons[12] = PS button     buttons[13] = Touchpad click
    //   axes[0]=LX  axes[1]=LY  axes[2]=RX  axes[3]=RY
    //   axes[4]=L2  axes[5]=R2  (analog triggers as axes, NOT buttons[6/7]!)
    //   D-pad: axes[6] and axes[7]  (-1/0/+1 hat switch axes)
    //
    //  STANDARD mapping (Windows, some Linux setups):
    //   buttons[0]=Cross  buttons[1]=Circle
    //   buttons[12]=DUp   buttons[13]=DDown
    //   buttons[14]=DLeft buttons[15]=DRight
    //   axes[2]=RX  axes[3]=RY (triggers are on buttons, not axes)

    function buildInputMap(gp) {
        const isStandard = gp.mapping === 'standard';
        if (isStandard) {
            return {
                confirm:  () => isButtonPressed(gp, 0),
                back:     () => isButtonPressed(gp, 1),
                // L1 = buttons[4], R1 = buttons[5] in the standard mapping
                l1:       () => isButtonPressed(gp, 4),
                r1:       () => isButtonPressed(gp, 5),
                dUp:      () => isButtonPressed(gp, 12),
                dDown:    () => isButtonPressed(gp, 13),
                dLeft:    () => isButtonPressed(gp, 14),
                dRight:   () => isButtonPressed(gp, 15),
                // Standard: RX=axes[2], RY=axes[3]
                rsX: () => gp.axes[2] ?? 0,
                rsY: () => gp.axes[3] ?? 0,
                isDpad: index => index >= 12 && index <= 15,
            };
        }

        // Non-standard (raw) DS4 on Linux.
        // D-pad comes in as axes[6] (left/right: -1/0/+1) and axes[7] (up/down: -1/0/+1).
        // We expose the d-pad as virtual "button" slots 100-103 so handleButton can
        // treat them identically — the isDpad check covers these virtual indices.
        // Raw DS4: L1 = buttons[4], R1 = buttons[5] -- same indices as standard, nice!
        return {
            confirm:  () => isButtonPressed(gp, 1),   // Cross
            back:     () => isButtonPressed(gp, 2),   // Circle
            l1:       () => isButtonPressed(gp, 4),   // L1
            r1:       () => isButtonPressed(gp, 5),   // R1
            dUp:      () => (gp.axes[7] ?? 0) < -0.5,
            dDown:    () => (gp.axes[7] ?? 0) >  0.5,
            dLeft:    () => (gp.axes[6] ?? 0) < -0.5,
            dRight:   () => (gp.axes[6] ?? 0) >  0.5,
            // Raw DS4: RX=axes[2], RY=axes[3]
            rsX: () => gp.axes[2] ?? 0,
            rsY: () => gp.axes[3] ?? 0,
            isDpad: () => false, // handled separately below via dpad booleans
        };
    }

    function isButtonPressed(gp, index) {
        const btn = gp.buttons[index];
        if (!btn) return false;
        return btn.pressed || btn.value > 0.5;
    }

    // ---- Per-button edge detection + D-pad auto-repeat ----
    // key is a string ID for the virtual input (e.g. 'confirm', 'dUp') so both
    // real button indices and axis-based d-pad use the same state tracking.
    function handleVirtualButton(key, isPressed, onPress, isDpadKey) {
        const now = performance.now();
        const state = btnState[key] || (btnState[key] = { down: false, downSince: 0, lastRepeat: 0 });

        if (isPressed && !state.down) {
            state.down = true;
            state.downSince = now;
            state.lastRepeat = now;
            onPress();
        } else if (isPressed && state.down) {
            if (isDpadKey) {
                const heldFor = now - state.downSince;
                if (heldFor > DPAD_REPEAT_DELAY && now - state.lastRepeat > DPAD_REPEAT_RATE) {
                    state.lastRepeat = now;
                    onPress();
                }
            }
        } else if (!isPressed && state.down) {
            state.down = false;
        }
    }

    // ---- Main polling loop ----
    function pollGamepad() {
        rafId = requestAnimationFrame(pollGamepad);

        const pads = navigator.getGamepads ? navigator.getGamepads() : [];

        // Auto-discover: if we don't have a pad yet, grab the first live one.
        // IMPORTANT: skip non-gamepad HID devices that Chrome exposes as gamepads
        // (e.g. motherboard RGB controllers, LED strips). A real gamepad has at
        // least 10 buttons and 4 axes. Fake HID pads typically have lots of axes
        // but very few buttons (e.g. ASRock LED: 8 buttons, 12 axes).
        if (activeGamepadIndex === null) {
            for (const gp of pads) {
                if (gp && gp.buttons.length >= 10 && gp.axes.length >= 4) {
                    activeGamepadIndex = gp.index;
                    showToast('🎮 Controller connected — D-Pad to move, ✕ to select, L1/R1 to flip docs');
                    enterGamepadMode();
                    break;
                }
            }
            if (activeGamepadIndex === null) return; // still nothing, wait
        }

        const gp = pads[activeGamepadIndex];
        // Pad slot went null (disconnected) — reset and wait for rediscovery.
        if (!gp) { activeGamepadIndex = null; enterPointerMode(); return; }

        // refreshSelection is safe to call every frame — it self-guards via inputMode.
        refreshSelection();

        const map = buildInputMap(gp);

        // Face buttons
        handleVirtualButton('confirm', map.confirm(), activateSelection, false);
        handleVirtualButton('back',    map.back(),    goBack,            false);

        // Shoulder buttons — L1/R1 flip between README and Wiki in the About view
        handleVirtualButton('l1', map.l1(), docNavLeft,  false);
        handleVirtualButton('r1', map.r1(), docNavRight, false);

        // D-pad (auto-repeat enabled)
        handleVirtualButton('dUp',    map.dUp(),    () => moveSelection('up'),    true);
        handleVirtualButton('dDown',  map.dDown(),  () => moveSelection('down'),  true);
        handleVirtualButton('dLeft',  map.dLeft(),  () => {
            if (!adjustSelectedRange(-1)) moveSelection('left');
        }, true);
        handleVirtualButton('dRight', map.dRight(), () => {
            if (!adjustSelectedRange(1)) moveSelection('right');
        }, true);

        // Right stick scroll (works for both standard and raw mapping)
        const stickX = map.rsX();
        const stickY = map.rsY();

        const anyStickActive = Math.abs(stickX) > STICK_DEADZONE || Math.abs(stickY) > STICK_DEADZONE;
        if (anyStickActive) {
            if (inputMode !== 'gamepad') enterGamepadMode();
            const dx = 0; // horizontal scroll disabled
            const dy = Math.abs(stickY) > STICK_DEADZONE ? stickY * SCROLL_SPEED : 0;
            const target = getScrollTarget();
            if (target) target.scrollBy(dx, dy);
            else        window.scrollBy(dx, dy);
        }
    }
}

// =========================================
// GAME CARD SHUFFLE
// Randomises the order of .game-card elements inside .game-container
// every time the page is revealed (first visit & return visits).
// Each card keeps its own class/styles — only DOM order changes.
// =========================================
function shuffleGameCards() {
    const container = document.querySelector('.game-container');
    if (!container) return;

    const cards = Array.from(container.querySelectorAll('.game-card'));
    // Fisher-Yates shuffle
    for (let i = cards.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        container.insertBefore(cards[j], cards[i]);
        // Swap in our local array to keep indices accurate
        [cards[i], cards[j]] = [cards[j], cards[i]];
    }
}

function setupGameSearch() {
    const searchInput = document.getElementById('game-search-input');
    const gameContainer = document.getElementById('game-cards');
    const emptyMessage = document.getElementById('game-search-empty');
    const status = document.getElementById('game-search-status');
    if (!(searchInput instanceof HTMLInputElement) || !gameContainer || !emptyMessage || !status) return;

    const cards = Array.from(gameContainer.querySelectorAll('.game-card'));
    const searchableText = new Map(cards.map(card => [
        card,
        Array.from(card.querySelectorAll('h3, p'), element => element.textContent || '')
            .join(' ')
            .toLocaleLowerCase()
    ]));

    searchInput.addEventListener('input', () => {
        const query = searchInput.value.trim().toLocaleLowerCase();
        let visibleCount = 0;

        cards.forEach(card => {
            const matches = !query || searchableText.get(card).includes(query);
            card.hidden = !matches;
            if (matches) visibleCount++;
        });

        gameContainer.classList.toggle('is-empty', visibleCount === 0);
        emptyMessage.hidden = visibleCount !== 0;
        status.textContent = query
            ? `${visibleCount} ${visibleCount === 1 ? 'game' : 'games'} found.`
            : `${visibleCount} games available.`;
    });
}

function setupProjectSearch() {
    const searchInput = document.getElementById('project-search-input');
    const emptyMessage = document.getElementById('project-search-empty');
    const status = document.getElementById('project-search-status');
    if (!(searchInput instanceof HTMLInputElement) || !projectCardsEl || !emptyMessage || !status) return;

    const cards = Array.from(projectCardsEl.querySelectorAll('.project-card'));
    const searchableText = new Map(cards.map(card => [
        card,
        Array.from(card.querySelectorAll('h3, p'), element => element.textContent || '')
            .join(' ')
            .toLocaleLowerCase()
    ]));

    searchInput.addEventListener('input', () => {
        const query = searchInput.value.trim().toLocaleLowerCase();
        let visibleCount = 0;

        cards.forEach(card => {
            const matches = !query || searchableText.get(card).includes(query);
            card.hidden = !matches;
            if (matches) visibleCount++;
        });

        emptyMessage.hidden = visibleCount !== 0;
        status.textContent = query
            ? `${visibleCount} ${visibleCount === 1 ? 'project' : 'projects'} found.`
            : `${visibleCount} ${visibleCount === 1 ? 'project' : 'projects'} available.`;
    });
}

// =========================================
// MEME ART GALLERY
// Artwork array — swap in your real URLs here!
// aspect: 'landscape' = 16:9 (4K/2K/1080p), 'weird' = anything else
// =========================================
const MEME_ARTWORKS = [
    {
        title: "4K Bliss With Weegee",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/4K_Bliss_With_Weegee.png",
        aspect: "landscape"
    },
    {
        title: "4K Bliss With Memes",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/Bliss-With-Memes.png",
        aspect: "landscape"
    },
    {
        title: "CD-i Zelda Phone Wallpaper",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/CD-i-Zelda-Phone-Wallpaper.png",
        aspect: "weird"
    },
    {
        title: "2K Bliss With Weegee - Invasion Edition",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/2K-Bliss-Weegee-Invasion.png",
        aspect: "landscape"
    },
    {
        title: "Hotel Mario & King Harkinian Splitscreen",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/Hotel-Mario-King-Harkinian-Splitscreen.jpg",
        aspect: "landscape"
    },
    {
        title: "King Harkinian's Grand Dinner",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/King%20Harkinian's%20GRAND%20DINNER.png",
        aspect: "landscape"
    },
    {
        title: "King Harkinian's Big Ass Dinner",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/King-Harkinians-Big-Ass-Dinner.png",
        aspect: "landscape"
    },
    {
        title: "CD-i Pileup",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/Cd-i-Pileup.png",
        aspect: "landscape"
    },
    {
        title: "Bliss With Weegee - Phone Edition",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/Bliss-With-Weegee-Phone-Edition.png",
        aspect: "weird"
    },
    {
        title: "Shit Ass Toybox Social Preview",
        url: "./hub-assets/social-preview.png",
        aspect: "weird"
    },
    {
        title: "2K Meme Mafia Desktop Wallpaper",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/meme-mafia-desktop-wallpaper.png",
        aspect: "landscape"
    },
    {
        title: "PAL DVD Menu Background",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/DVD-menu-background.png",
        aspect: "weird"
    },
    {
        title: "King Harkinian's Personal Chef Simulator Main Menu Background",
        url: "./king-harkinians-personal-chef-simulator/assets/backdrops/menu-background.png",
        aspect: "landscape"
    },
    {
        title: "2K Hotel Mario Desktop Wallpaper",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/hotel-mario-wallpaper.png",
        aspect: "landscape"
    },
    {
        title: "4K Meme Group Photo On Bliss",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/Meme-Group-Photo.png",
        aspect: "landscape"
    },
    {
        title: "4K Bliss Hills In Hell With Demon Weegee",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/Bliss-In-Hell-with-Demon-Weegee.png",
        aspect: "landscape"
    },
    {
        title: "2K Memes On Mountain Lake",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/memes-on-mountain-lake.png",
        aspect: "landscape"
    },
    {
        title: "2K CD-i Zelda Christmas Party",
        url: "https://raw.githubusercontent.com/That1DutchGuy1/My-Fucking-Artwork/main/CD-i-Zelda-Christmas-Party.png",
        aspect: "landscape"
    },
];

let memeArtIsOpen  = false;
let memeArtIndex   = 0;

const memeArtToggleBtn  = document.getElementById('meme-art-toggle');
const memeArtView       = document.getElementById('meme-art-view');
const memeArtImg        = document.getElementById('meme-art-img');
const memeArtTitleLabel = document.getElementById('meme-art-title-label');
const memeArtDownload   = document.getElementById('meme-art-download');
const memeArtArrowLeft  = document.getElementById('meme-art-arrow-left');
const memeArtArrowRight = document.getElementById('meme-art-arrow-right');

function setMemeArtOpen(open) {
    memeArtIsOpen = open;
    document.body.classList.toggle('meme-art-active', open);

    if (memeArtToggleBtn) {
        memeArtToggleBtn.textContent = open ? '✖️ BACK TO TOYBOX' : '🎨 MEME ART';
    }

    // Close other panels if open
    if (open) {
        if (aboutIsOpen) setAboutOpen(false);
        if (beegToyboxIsOpen) setBeegToyboxOpen(false);
        if (ytpTvIsOpen) setYtpTvOpen(false);
        renderMemeArt(memeArtIndex);
    }
}

function renderMemeArt(idx) {
    const art = MEME_ARTWORKS[idx];
    if (!art) return;

    // Set image src and aspect class
    memeArtImg.src = art.url;
    memeArtImg.alt = art.title;
    memeArtImg.className = 'art-' + art.aspect;

    // Title + counter
    memeArtTitleLabel.textContent =
        art.title + '  (' + (idx + 1) + ' / ' + MEME_ARTWORKS.length + ')';

    // Download button — raw.githubusercontent.com has open CORS (access-control-allow-origin: *)
    // so we can fetch it directly as a blob and trigger a real download. No proxy needed!
    const filename = art.title.replace(/\s+/g, '_') + '.' + (art.url.split('.').pop() || 'png');
    memeArtDownload.removeAttribute('href');
    memeArtDownload.removeAttribute('download');
    memeArtDownload.onclick = function(e) {
        e.preventDefault();
        const btn = memeArtDownload;
        btn.textContent = '⏳ DOWNLOADING...';
        fetch(art.url)
            .then(res => {
                if (!res.ok) throw new Error('HTTP ' + res.status);
                return res.blob();
            })
            .then(blob => {
                const blobUrl = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = blobUrl;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
                btn.textContent = '⬇️ DOWNLOAD';
            })
            .catch(err => {
                console.error('Meme art download failed:', err);
                btn.textContent = '⬇️ DOWNLOAD';
                // Last resort: open raw URL so they can right-click → Save As
                window.open(art.url, '_blank', 'noopener,noreferrer');
            });
    };

    // Dim arrows at the ends
    memeArtArrowLeft.classList.toggle('arrow-inactive', idx === 0);
    memeArtArrowRight.classList.toggle('arrow-inactive', idx === MEME_ARTWORKS.length - 1);
}

function memeArtPrev() {
    if (memeArtIndex > 0) {
        memeArtIndex--;
        renderMemeArt(memeArtIndex);
    }
}

function memeArtNext() {
    if (memeArtIndex < MEME_ARTWORKS.length - 1) {
        memeArtIndex++;
        renderMemeArt(memeArtIndex);
    }
}

if (memeArtToggleBtn && !isPhone) {
    memeArtToggleBtn.addEventListener('click', () => setMemeArtOpen(!memeArtIsOpen));
}

if (memeArtArrowLeft)  memeArtArrowLeft.addEventListener('click',  memeArtPrev);
if (memeArtArrowRight) memeArtArrowRight.addEventListener('click', memeArtNext);

// Keyboard navigation while Meme Art is open
document.addEventListener('keydown', e => {
    if (!memeArtIsOpen) return;
    if (e.key === 'ArrowLeft')  { e.preventDefault(); memeArtPrev(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); memeArtNext(); }
    if (e.key === 'Escape')     { setMemeArtOpen(false); }
});

// =========================================
// YTP TV
// =========================================

// ---- VIDEO LIBRARY — drop your GitHub-hosted MP4 URLs in here! ----
const YTP_VIDEOS = [
    {
        title: "The King Hates Bad Shrek Toys",
        url: "https://that1dutchguy1.github.io/My-YTP-videos/cd-i-zelda-youtube-poop.mp4",
        thumbnail: "https://that1dutchguy1.github.io/My-YTP-videos/cd-i-zelda-youtube-poop-thumbnail.png"
    },
    {
        title: "Rick Astley Doesn't Give A Fuck",
        url: "https://that1dutchguy1.github.io/My-YTP-videos/rick-astley-ytp.mp4",
        thumbnail: "https://that1dutchguy1.github.io/My-YTP-videos/rick-astley-ytp-thumbnail.png"
    },
    {
        title: "Hotel Mario Insanity",
        url: "https://that1dutchguy1.github.io/My-YTP-videos/hotel-mario-insanity.mp4",
        thumbnail: "https://that1dutchguy1.github.io/My-YTP-videos/hotel-mario-insanity-thumbnail.png"
    },
    // Add more entries here whenever you want, no other changes needed!
];

let ytpTvIsOpen = false;
let ytpTvIndex  = 0;

// ---- DOM refs ----
const ytpTvToggleBtn  = document.getElementById('ytp-tv-toggle');
const ytpTvView       = document.getElementById('ytp-tv-view');
const ytpTvTitleLabel = document.getElementById('ytp-tv-title-label');
const ytpTvArrowLeft  = document.getElementById('ytp-tv-arrow-left');
const ytpTvArrowRight = document.getElementById('ytp-tv-arrow-right');
const ytpTvPlayerWrap = document.getElementById('ytp-tv-player-wrap');

// Video element
const ytpVideo        = document.getElementById('ytp-tv-video');

// Custom controls
const ytpPlayBtn      = document.getElementById('ytp-tv-play-btn');
const ytpRestartBtn   = document.getElementById('ytp-tv-restart-btn');
const ytpMuteBtn      = document.getElementById('ytp-tv-mute-btn');
const ytpVolSlider    = document.getElementById('ytp-tv-vol-slider');
const ytpScrubber     = document.getElementById('ytp-tv-scrubber');
const ytpFill         = document.getElementById('ytp-tv-progress-bar-fill');
const ytpTimeDisplay  = document.getElementById('ytp-tv-time-display');
const ytpFullscreenBtn = document.getElementById('ytp-tv-fullscreen-btn');
const ytpThumbnail     = document.getElementById('ytp-tv-thumbnail');

// ---- Helper: format seconds as m:ss ----
function ytpFormatTime(secs) {
    if (!isFinite(secs)) return '0:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
}

// ---- Load a video by index ----
function ytpLoadVideo(idx) {
    const vid = YTP_VIDEOS[idx];
    if (!vid) return;

    // Title + counter
    ytpTvTitleLabel.textContent = vid.title + '  (' + (idx + 1) + ' / ' + YTP_VIDEOS.length + ')';

    // Swap src
    ytpVideo.pause();
    ytpVideo.src = vid.url;
    ytpVideo.load();

    // Reset controls
    ytpFill.style.width        = '0%';
    ytpScrubber.value          = 0;
    ytpTimeDisplay.textContent = '0:00 / 0:00';
    ytpPlayBtn.textContent     = '▶';
    ytpTvPlayerWrap.classList.add('is-paused');
    ytpTvPlayerWrap.classList.remove('is-playing');

    // Show thumbnail if available
    ytpThumbnail.src = vid.thumbnail || '';

    // Dim arrows at ends
    ytpTvArrowLeft.classList.toggle('arrow-inactive',  idx === 0);
    ytpTvArrowRight.classList.toggle('arrow-inactive', idx === YTP_VIDEOS.length - 1);
}

// ---- Open / close the panel ----
function setYtpTvOpen(open) {
    ytpTvIsOpen = open;
    document.body.classList.toggle('ytp-tv-active', open);

    if (ytpTvToggleBtn) {
        ytpTvToggleBtn.textContent = open ? '✖️ BACK TO TOYBOX' : '📺 YTP TV';
    }

    if (open) {
        // Close every other panel
        if (typeof setAboutOpen      === 'function' && aboutIsOpen)      setAboutOpen(false);
        if (typeof setBeegToyboxOpen === 'function' && beegToyboxIsOpen) setBeegToyboxOpen(false);
        if (typeof setMemeArtOpen    === 'function' && memeArtIsOpen)    setMemeArtOpen(false);
        ytpLoadVideo(ytpTvIndex);
    } else {
        // Pause when closing
        ytpVideo.pause();
        ytpPlayBtn.textContent = '▶';
        ytpTvPlayerWrap.classList.add('is-paused');
    }
}

// ---- Navigation ----
function ytpPrev() {
    if (ytpTvIndex > 0) {
        ytpTvIndex--;
        ytpLoadVideo(ytpTvIndex);
    }
}

function ytpNext() {
    if (ytpTvIndex < YTP_VIDEOS.length - 1) {
        ytpTvIndex++;
        ytpLoadVideo(ytpTvIndex);
    }
}

// ---- Play / Pause ----
function ytpTogglePlay() {
    if (ytpVideo.paused) {
        ytpVideo.play().catch(() => {});
    } else {
        ytpVideo.pause();
    }
}

// Sync play button & paused class with actual video state
ytpVideo.addEventListener('play', () => {
    ytpPlayBtn.textContent = '⏸';
    ytpTvPlayerWrap.classList.remove('is-paused');
    ytpTvPlayerWrap.classList.add('is-playing');

    // Pause the hub music when a video starts playing
    if (isMusicPlaying && hubTheme) {
        hubTheme.pause();
        isMusicPlaying = false;
        updateMusicToggleBtn();
    }
});
ytpVideo.addEventListener('pause', () => {
    ytpPlayBtn.textContent = '▶';
    ytpTvPlayerWrap.classList.add('is-paused');
});

// ---- Progress bar ----
ytpVideo.addEventListener('timeupdate', () => {
    if (!ytpVideo.duration) return;
    const pct = (ytpVideo.currentTime / ytpVideo.duration) * 100;
    ytpFill.style.width        = pct + '%';
    ytpScrubber.value          = Math.round((ytpVideo.currentTime / ytpVideo.duration) * 1000);
    ytpTimeDisplay.textContent = ytpFormatTime(ytpVideo.currentTime) + ' / ' + ytpFormatTime(ytpVideo.duration);
});

// ---- Scrub ----
ytpScrubber.addEventListener('input', () => {
    if (!ytpVideo.duration) return;
    ytpVideo.currentTime = (ytpScrubber.value / 1000) * ytpVideo.duration;
});

// ---- Volume ----
ytpVolSlider.addEventListener('input', () => {
    ytpVideo.volume = ytpVolSlider.value / 100;
    ytpVideo.muted  = ytpVideo.volume === 0;
    ytpMuteBtn.textContent = ytpVideo.muted ? '🔇' : '🔊';
});

// ---- Mute toggle ----
ytpMuteBtn.addEventListener('click', () => {
    ytpVideo.muted = !ytpVideo.muted;
    ytpMuteBtn.textContent = ytpVideo.muted ? '🔇' : '🔊';
    if (!ytpVideo.muted && ytpVideo.volume === 0) {
        ytpVideo.volume = 0.5;
        ytpVolSlider.value = 50;
    }
});

// ---- Restart ----
ytpRestartBtn.addEventListener('click', () => {
    ytpVideo.currentTime = 0;
    ytpVideo.play().catch(() => {});
});

// ---- Fullscreen ----
ytpFullscreenBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
        ytpTvPlayerWrap.requestFullscreen().catch(() => {});
    } else {
        document.exitFullscreen().catch(() => {});
    }
});

document.addEventListener('fullscreenchange', () => {
    ytpFullscreenBtn.textContent = document.fullscreenElement ? '⛶✖' : '⛶';
    syncFullscreenLayout();
});

function syncFullscreenLayout() {
    const screenWidth = window.screen.availWidth || window.screen.width;
    const screenHeight = window.screen.availHeight || window.screen.height;
    const browserFullscreen = window.innerWidth >= screenWidth - 1
        && window.innerHeight >= screenHeight - 1;
    document.body.classList.toggle('fullscreen-layout', Boolean(document.fullscreenElement) || browserFullscreen);
}

window.addEventListener('resize', syncFullscreenLayout);
syncFullscreenLayout();

// ---- Click on video area to toggle play ----
ytpTvPlayerWrap.addEventListener('click', (e) => {
    // Ignore clicks on actual control buttons
    if (e.target.closest('#ytp-tv-controls')) return;
    ytpTogglePlay();
});

// ---- Play button ----
ytpPlayBtn.addEventListener('click', ytpTogglePlay);

// ---- Auto-advance to next video when done ----
ytpVideo.addEventListener('ended', () => {
    if (ytpTvIndex < YTP_VIDEOS.length - 1) {
        ytpNext();
        // Small delay so the video element has time to swap src
        setTimeout(() => ytpVideo.play().catch(() => {}), 150);
    }
});

// ---- Wire up toggle button ----
if (ytpTvToggleBtn && !isPhone) {
    ytpTvToggleBtn.addEventListener('click', () => setYtpTvOpen(!ytpTvIsOpen));
}

// ---- Wire up nav arrows ----
if (ytpTvArrowLeft)  ytpTvArrowLeft.addEventListener('click',  ytpPrev);
if (ytpTvArrowRight) ytpTvArrowRight.addEventListener('click', ytpNext);

// ---- Keyboard navigation while YTP TV is open ----
document.addEventListener('keydown', e => {
    if (!ytpTvIsOpen) return;
    if (e.key === 'ArrowLeft')  { e.preventDefault(); ytpPrev(); }
    if (e.key === 'ArrowRight') { e.preventDefault(); ytpNext(); }
    if (e.key === ' ')          { e.preventDefault(); ytpTogglePlay(); }
    if (e.key === 'Escape')     { setYtpTvOpen(false); }
});

// =========================================
// MEME PEEKER EASTER EGG
// Random meme images peek up from the
// bottom of the screen like little gremlins,
// appearing only in the empty gap between
// the Mini Toybox and the game cards.
// =========================================

// ---- CONFIGURE YOUR MEME IMAGES HERE ----
// Use relative paths from index.html.
// peekAmount: fraction of the image height to show above the bottom edge
//   (e.g. 0.55 = 55% visible). Leave out to use the default (~55%, capped small).
const PEEKER_MEMES = [
    // { src: './example/pingas.png', peekAmount: 0.50 },
    { src: './hub-assets/splash-img.png' },
    { src: './weegees-mansion/Weegee-Sprites/Weegee_Left.png', peekAmount: 0.60 },
    { src: './cd-i-meme-soundboard/assets/images/HotelMarioMario.png', peekAmount: 0.60 },
    { src: './bup-the-super-awesome-clicker-game/Toad.png', peekAmount: 0.80 },
    { src: './king-harkinians-personal-chef-simulator/assets/sprites/king-meh.png', peekAmount: 0.60 },
    { src: './meme-claw-machine/memes/Bad-Luck-Brian.png', peekAmount: 0.80 },
    { src: './i-m-meens-book-shred-simulator/assets/images/i-m-meen.png', peekAmount: 0.65 },
    { src: './king-harkinians-personal-chef-simulator/assets/sprites/Link-CD-i.png', peekAmount: 0.60 },
];

// ---- TIMING CONFIG ----
const PEEKER_INTERVAL_MIN = 10 * 1000;
const PEEKER_INTERVAL_MAX = 40 * 1000;
const PEEKER_PEEK_MIN     =  3 * 1000;
const PEEKER_PEEK_MAX     =  8 * 1000;
const PEEKER_LOOK_PAUSES  = [400, 700, 1000, 1300];

let memePeekerInitialized = false;
let memePeekerGeneration = 0;

function setMemePeekersEnabled(enabled, shouldSave = true) {
    toyboxSettings.memePeekersEnabled = enabled;

    if (enabled) {
        const warningsCleared = !document.body.classList.contains('platform-detection-pending')
            && !document.body.classList.contains('windows11-warning-active')
            && !document.body.classList.contains('splash-active');
        if (warningsCleared) initMemePeeker();
    } else {
        memePeekerGeneration++;
        memePeekerInitialized = false;
        document.getElementById('meme-peeker-container')?.remove();
    }

    if (settingsMemePeekersInput) settingsMemePeekersInput.checked = enabled;
    if (shouldSave) saveToyboxSettings();
}

function initMemePeeker() {
    if (memePeekerInitialized) return;
    if (typeof isPhone !== 'undefined' && isPhone) return;
    if (!toyboxSettings.memePeekersEnabled) return;
    if (!PEEKER_MEMES || PEEKER_MEMES.length === 0) return;
    memePeekerInitialized = true;
    const generation = ++memePeekerGeneration;
    const isCurrentGeneration = () => generation === memePeekerGeneration
        && toyboxSettings.memePeekersEnabled;
    const schedulePeekerTimeout = (callback, delay) => setTimeout(() => {
        if (isCurrentGeneration()) callback();
    }, delay);

    // Container: fixed, anchored to the bottom, zero height so images
    // overflow upward. Left/right bounds are set in JS dynamically.
    const container = document.createElement('div');
    container.id = 'meme-peeker-container';
    document.body.appendChild(container);

    let activePeeker = null;

    function randBetween(min, max) { return min + Math.random() * (max - min); }
    function randInt(min, max)     { return Math.floor(randBetween(min, max + 1)); }
    function randItem(arr)         { return arr[Math.floor(Math.random() * arr.length)]; }

    // Weighted pick: memes not yet seen this cycle get 3× the weight of
    // already-seen ones. When every meme has peeked at least once, the
    // seen set resets and the cycle starts over.
    const _peekerSeen = new Set();
    function weightedPickMeme() {
        if (_peekerSeen.size >= PEEKER_MEMES.length) _peekerSeen.clear();

        const UNSEEN_WEIGHT = 3;
        const SEEN_WEIGHT   = 1;
        const totalWeight = PEEKER_MEMES.reduce((sum, m) =>
            sum + (_peekerSeen.has(m.src) ? SEEN_WEIGHT : UNSEEN_WEIGHT), 0);

        let roll = Math.random() * totalWeight;
        for (const m of PEEKER_MEMES) {
            roll -= _peekerSeen.has(m.src) ? SEEN_WEIGHT : UNSEEN_WEIGHT;
            if (roll <= 0) {
                _peekerSeen.add(m.src);
                return m;
            }
        }
        // Fallback (floating-point edge case)
        const fallback = PEEKER_MEMES[PEEKER_MEMES.length - 1];
        _peekerSeen.add(fallback.src);
        return fallback;
    }

    // The gap zone: between the right edge of the Mini Toybox and the
    // left edge of the game card grid.
    // Mini Toybox (#toys-panel): position:fixed, left:20px, ~188px wide total.
    // Game cards (.game-container): justify-content:end, 2 cols * 360px + 60px gap
    //   + padding-right 80px + margin-right 30px = right-aligned block ~780px wide.
    function getGapBounds() {
        const vw = window.innerWidth;
        const gapLeft  = 210;                          // clear of the Mini Toybox
        // Cards left edge: total card block width = 2*360 + 60 gap = 780px,
        // plus 80px padding-right + 30px margin-right = 110px from right edge.
        const cardsLeft = vw - 110 - 780;
        const gapRight  = Math.max(gapLeft + 50, cardsLeft - 20); // 20px breathing room
        return { gapLeft, gapRight };
    }

    // Pick a random X so the image lands inside the gap.
    function getRandomX(imgW) {
        const { gapLeft, gapRight } = getGapBounds();
        const maxLeft = Math.max(gapLeft, gapRight - imgW);
        if (maxLeft <= gapLeft) return gapLeft;
        return gapLeft + Math.random() * (maxLeft - gapLeft);
    }

    // How many pixels of the image to show above the bottom edge.
    // Kept deliberately small so it really looks like peeking.
    function getVisiblePx(imgH, peekAmountOverride) {
        if (peekAmountOverride) return imgH * peekAmountOverride;
        // Show ~55% of the image, but cap tightly so it stays tiny.
        // clamp(55px, 8vh, 140px) — scales with viewport height.
        const byVh = window.innerHeight * 0.08;
        return Math.min(Math.max(55, byVh), 140);
    }

    // Apply the peek transform.
    // With bottom:0, translateY(0) = fully visible, translateY(100%) = fully hidden.
    // To show only N px: push image down by (imgH - N) px.
    function applyTransform(img, visiblePx, flipped, transitionStr) {
        const imgH   = img.offsetHeight || 120;
        const pushDown = Math.max(0, imgH - visiblePx);
        const ty     = pushDown + 'px';
        img.style.transition = transitionStr;
        img.style.transform  = flipped
            ? `translateY(${ty}) scaleX(-1)`
            : `translateY(${ty})`;
    }

    function hiddenTransform(img) {
        // Fully below the screen: push down by full image height.
        const imgH = img.offsetHeight || 120;
        img.style.transition = 'transform 1.1s cubic-bezier(0.55, 0, 1, 0.45)';
        img.style.transform  = `translateY(${imgH}px)`;
    }

    function doLookAround(img, visiblePx, flipCount, isFlipped, done) {
        if (flipCount <= 0) {
            if (isFlipped) {
                applyTransform(img, visiblePx, false, 'transform 0.35s ease-in-out');
                schedulePeekerTimeout(done, 380);
            } else {
                done();
            }
            return;
        }
        const pause = randItem(PEEKER_LOOK_PAUSES);
        schedulePeekerTimeout(() => {
            const nowFlipped = !isFlipped;
            applyTransform(img, visiblePx, nowFlipped, 'transform 0.35s ease-in-out');
            doLookAround(img, visiblePx, flipCount - 1, nowFlipped, done);
        }, pause);
    }

    function runPeeker() {
        if (!isCurrentGeneration()) return;
        const meme    = weightedPickMeme();
        const img     = document.createElement('img');
        img.className = 'meme-peeker';
        img.alt       = '( ͡° ͜ʖ ͡°)';
        img._peekAmt  = meme.peekAmount || null;
        container.appendChild(img);
        activePeeker  = img;

        img.onload = function () {
            if (!isCurrentGeneration()) return;
            const imgH      = img.offsetHeight || 120;
            const imgW      = img.offsetWidth  || 120;
            const visiblePx = getVisiblePx(imgH, img._peekAmt);

            // Position horizontally inside the gap.
            img.style.left = getRandomX(imgW) + 'px';

            // Start hidden: push fully below the bottom of the screen.
            img.style.transition = 'none';
            img.style.transform  = `translateY(${imgH}px)`;

            // Double rAF so the browser paints the hidden start before animating.
            requestAnimationFrame(() => {
                if (!isCurrentGeneration()) return;
                requestAnimationFrame(() => {
                    if (!isCurrentGeneration()) return;
                    // Slide up into peek position.
                    applyTransform(img, visiblePx, false,
                        'transform 0.9s cubic-bezier(0.22, 1, 0.36, 1)');

                    // After slide-in settles, do the look-around then auto-hide.
                    schedulePeekerTimeout(() => {
                        const flipCount = randInt(1, 4);
                        doLookAround(img, visiblePx, flipCount, false, () => {
                            const peekDuration = randBetween(PEEKER_PEEK_MIN, PEEKER_PEEK_MAX);
                            schedulePeekerTimeout(() => {
                                hiddenTransform(img);
                                schedulePeekerTimeout(() => {
                                    if (img.parentNode) img.remove();
                                    activePeeker = null;
                                    scheduleNext();
                                }, 1200);
                            }, peekDuration);
                        });
                    }, 950);
                });
            });
        };

        img.onerror = function () {
            img.remove();
            if (!isCurrentGeneration()) return;
            activePeeker = null;
            scheduleNext();
        };

        img.src = meme.src;
    }

    function isPanelOpen() {
        const c = document.body.classList;
        return c.contains('about-active')
            || c.contains('beeg-toybox-active')
            || c.contains('meme-art-active')
            || c.contains('ytp-tv-active');
    }

    function scheduleNext() {
        if (!isCurrentGeneration()) return;
        const delay = randBetween(PEEKER_INTERVAL_MIN, PEEKER_INTERVAL_MAX);
        schedulePeekerTimeout(() => {
            if (!isPanelOpen() && !activePeeker) {
                runPeeker();
            } else {
                schedulePeekerTimeout(() => { if (!activePeeker) scheduleNext(); }, 10000);
            }
        }, delay);
    }

    scheduleNext();
}