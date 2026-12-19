// Include synchronously at the start of <head>; the hub uses data-hub="true".
(function () {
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

    const windows11Detection = detectWindows11();
    windows11Detection.then(isWindows11 => {
        document.documentElement.dataset.windows11 = String(isWindows11);
    });

    const userAgent = navigator.userAgent || '';
    const visitorAgent = /\bChatGPT-User\b/i.test(userAgent)
        ? 'chatgpt'
        : /\bClaude-User\b/i.test(userAgent) ? 'claude' : null;

    function getDeviceType() {
        const ua = userAgent || navigator.vendor || window.opera || '';
        if (visitorAgent) return null;
        if (/\bXbox\b/i.test(ua)) return 'xbox';
        if (/\bSteamDeck\b|Valve Steam GameOverlay/i.test(ua)) return 'steamdeck';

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

    const _uaType    = getDeviceType();
    const _spoofType = _uaType === null && !visitorAgent ? getSpoofedDeviceType() : null;
    const isHub      = document.currentScript?.dataset.hub === 'true';
    const queryParams = new URLSearchParams(window.location.search);
    const spoofParam = isHub && queryParams.get('spoof') === '1';
    const tvParam = isHub && !visitorAgent && queryParams.get('tv') === '1';
    const consoleParam = isHub && !visitorAgent && queryParams.get('console') === '1';
    const banParam = isHub && !visitorAgent && queryParams.get('ban') === '1';
    const reducedMotionQuery = typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;
    const prefersReducedMotion = reducedMotionQuery?.matches === true;
    const reducedMotionParam = isHub && queryParams.get('reduced-motion') === '1';
    const shouldShowReducedMotionScreen = isHub && (prefersReducedMotion || reducedMotionParam);
    const forcedDeviceType = _uaType === null && _spoofType === null
        ? tvParam ? 'smarttv' : consoleParam ? 'console' : banParam ? 'phone' : null
        : null;
    const deviceType = _uaType || _spoofType || forcedDeviceType || (spoofParam ? 'phone' : null);
    const isSpoofed  = (_uaType === null && _spoofType !== null) || spoofParam;

    function updateDeviceBanFlag() {
        if (!isHub || deviceType === null || isSpoofed || visitorAgent) return;

        const flag = deviceType === 'smarttv' ? 'tv'
            : deviceType === 'xbox' || deviceType === 'steamdeck' || deviceType === 'console' ? 'console'
                : 'ban';
        const deviceFlags = ['tv', 'console', 'ban'];
        if (queryParams.get(flag) === '1'
            && deviceFlags.every(deviceFlag => deviceFlag === flag || !queryParams.has(deviceFlag))) return;

        const url = new URL(window.location.href);
        for (const deviceFlag of deviceFlags) {
            if (deviceFlag !== flag) url.searchParams.delete(deviceFlag);
        }
        url.searchParams.set(flag, '1');
        window.history.replaceState(window.history.state, '', url);
    }

    function handleReducedMotionChange(event) {
        if (!event.matches || shouldShowReducedMotionScreen) return;
        const destination = isHub ? './index.html?reduced-motion=1' : '../index.html?reduced-motion=1';
        window.location.replace(destination);
    }

    if (typeof reducedMotionQuery?.addEventListener === 'function') {
        reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
    } else {
        reducedMotionQuery?.addListener?.(handleReducedMotionChange);
    }

    if (isHub) {
        updateDeviceBanFlag();
        if (deviceType !== null) document.documentElement.dataset.deviceBlocked = 'true';
        window.deviceGuardResult = { deviceType, isSpoofed, windows11Detection, visitorAgent };

        function whenDomReady(callback) {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', callback, { once: true });
            } else {
                callback();
            }
        }

        function loadStylesheet(href, callback) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = href;
            link.onload = callback;
            link.onerror = () => {
                console.error(`Could not load stylesheet: ${href}`);
            };
            document.head.append(link);
        }

        function addLink(rel, href, attributes = {}) {
            const link = document.createElement('link');
            link.rel = rel;
            link.href = href;
            for (const [name, value] of Object.entries(attributes)) {
                link.setAttribute(name, value);
            }
            document.head.append(link);
        }

        let loadingMessageTimer = null;

        function startLoadingMessages() {
            const message = document.getElementById('site-loading-message');
            if (!message) return;

            const messages = [
                'Morshu is finding the lamp oil for the loading screen...',
                'Splicing YTP frames together with questionable precision...',
                'King Harkinian is still hungry and waiting for his dinner...',
                'Reversing the audio. Wait, it was already backwards...',
                'Asking the memes to kindly enter the brain-cell destroyer...',
                'Mario is making toast...',
                'Asking Michael Rosen to write a poem about loading screens...',
                'One moment! The memes are stuck in the floppy drive...',
                'Convincing Weegee to stare at the loading bar for a few more seconds...',
                'Billy Mays is selling better internet, just so you know...',
                'Link is asking Zelda for a kiss while this shit is loading, just so you know...',
                'Windows XP is asking you to install a better loading screen...',
                'Mayor Cravendish has marked this loading screen as illegal...',
                'Asking Princess Toadstool to make more spaghetti while the site loads...',
                'Numa Numa Guy is waiting for the background music to finish loading...',
                'Badger badger badger badger badger badger badger badger badger badger badger...',
                'Asking Gwonam to hurry the fuck up and finish loading the site already...',
                'Still waiting for the Philips CD-i intro to start playing...',
                'You could be playing Link: The Faces of Evil right now, but instead you are waiting for this loading screen...',
                "You know what they say: All toasters toast toast...",
                'Ganon said he would make you the greatest face in Koridai, but he is also waiting for this loading screen to finish...',
                "The memes! THEY'RE OVER NINETHOUSAAAAAAAAAAAAAAAAAAAAAAND! But the loading screen is still not done...",
                "Watch out for corporate websites that are trying to steal your data! This loading screen is safe, though. Unless Ganon shows up, then all bets are off...",
            ];
            let currentMessage = -1;

            function showNextMessage() {
                let nextMessage = Math.floor(Math.random() * messages.length);
                if (nextMessage === currentMessage) nextMessage = (nextMessage + 1) % messages.length;
                currentMessage = nextMessage;
                message.textContent = messages[currentMessage];
            }

            showNextMessage();
            loadingMessageTimer = window.setInterval(showNextMessage, 2200);
        }

        window.finishToyboxLoading = function () {
            if (loadingMessageTimer !== null) {
                window.clearInterval(loadingMessageTimer);
                loadingMessageTimer = null;
            }
            const loadingScreen = document.getElementById('site-loading-screen');
            if (loadingScreen) loadingScreen.hidden = true;
        };

        function loadSiteScripts() {
            const scripts = ['marked.min.js', 'script.js'];
            let index = 0;

            function loadNext() {
                if (index >= scripts.length) return;
                const src = scripts[index++];
                const script = document.createElement('script');
                script.src = src;
                script.onload = loadNext;
                script.onerror = () => console.error(`Could not load script: ${src}`);
                document.body.append(script);
            }

            loadNext();
        }

        function createBanLine(content, className) {
            const line = document.createElement('p');
            line.className = `mobile-block-line ${className}`;
            line.append(content);
            return line;
        }

        function renderBanScreen() {
            const spoofed = isSpoofed;
            const screen = document.createElement('div');
            screen.id = spoofed ? 'spoof-block' : 'mobile-block';
            screen.setAttribute('role', 'alert');
            screen.setAttribute('aria-live', 'assertive');

            const content = document.createElement('div');
            content.className = 'mobile-block-content';

            const isConsole = ['xbox', 'steamdeck', 'console'].includes(deviceType);
            if (spoofed) {
                content.append(createBanLine('SPOOFING AS USUAL I SEE?!', 'line-1'));
                content.append(createBanLine('ROBOTNIK HAS CAUGHT YOUR ASS!', 'line-2'));
                content.append(createBanLine('YOU THOUGHT YOU COULD JUST SPOOF YOUR USER AGENT, HUH?!', 'line-2'));

                const deviceLine = createBanLine('GET YOUR BITCH ASS OUTTA HERE WITH THAT STUPID ', 'line-2');
                const deviceWord = document.createElement('span');
                deviceWord.textContent = deviceType === 'ipad' ? 'IPAD' : deviceType === 'tablet' ? 'TABLET' : 'PHONE';
                deviceLine.append(deviceWord, ' OF YOURS!');
                content.append(deviceLine);
            } else if (isConsole) {
                const deviceWord = deviceType === 'xbox' ? 'XBOX'
                    : deviceType === 'steamdeck' ? 'STEAM DECK' : 'CONSOLE';
                content.append(createBanLine('MAH BOI!!!', 'line-1'));
                content.append(createBanLine(`THE KING HAS DETECTED THAT YOU'RE ON A ${deviceWord}!`, 'line-2'));
                content.append(createBanLine('GET THE FUCK OUT!', 'line-2'));
            } else {
                const firstLine = createBanLine('', 'line-1');
                firstLine.append('YOU COMMITTED ', document.createElement('br'), ' A SIN!');
                content.append(firstLine);

                const deviceLine = createBanLine('PUT THAT DAMN ', 'line-2');
                if (deviceType === 'fridge') {
                    deviceLine.textContent = 'SERIOUSLY? A\u00a0GODDAMN SMARTFRIDGE?!';
                } else if (deviceType === 'smarttv') {
                    deviceLine.textContent = 'TURN OFF THAT GODDAMN TV YOU LITTLE SHIT!';
                } else {
                    const deviceWord = document.createElement('span');
                    deviceWord.textContent = deviceType === 'ipad' ? 'IPAD' : deviceType === 'tablet' ? 'TABLET' : 'PHONE';
                    deviceLine.append(deviceWord, ' AWAY!');
                }
                content.append(deviceLine);
                content.append(createBanLine('DESKTOP & LAPTOP ONLY!', 'line-2'));
                content.append(createBanLine('GET YOUR ASS OUTTA HERE!', 'line-2'));
            }

            const image = document.createElement('img');
            image.className = 'mobile-block-img';
            if (isConsole) image.classList.add('console-ban-img');
            image.id = spoofed ? 'spoof-block-img' : 'mobile-block-img';
            image.src = spoofed ? './hub-assets/PingasToy.png'
                : isConsole ? './king-harkinians-personal-chef-simulator/assets/sprites/king-furious.png'
                    : './hub-assets/splash-img.png';
            image.alt = spoofed ? "Dr. Robotnik's Pingas face"
                : isConsole ? 'King Harkinian yelling furiously'
                    : 'N64 Mario with a low-poly double barrel shotgun';
            content.append(image);
            screen.append(content);
            document.body.classList.add(spoofed ? 'spoof-blocked' : 'mobile-blocked');
            document.body.replaceChildren(screen);

            const soundSrc = spoofed ? './hub-assets/pingas.mp3'
                : isConsole ? './king-harkinians-personal-chef-simulator/assets/sounds/king-oh.mp3'
                    : './hub-assets/splash-sound.mp3';
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d', { willReadFrequently: true });
            let hitTestReady = false;

            function primeHitTestCanvas() {
                if (!context || image.naturalWidth === 0) return;
                canvas.width = image.naturalWidth;
                canvas.height = image.naturalHeight;
                context.drawImage(image, 0, 0);
                hitTestReady = true;
            }

            image.addEventListener('load', primeHitTestCanvas, { once: true });
            image.addEventListener('click', event => {
                if (!hitTestReady) return;
                const rect = image.getBoundingClientRect();
                const x = Math.floor((event.clientX - rect.left) * canvas.width / rect.width);
                const y = Math.floor((event.clientY - rect.top) * canvas.height / rect.height);
                if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height) return;
                if (context.getImageData(x, y, 1, 1).data[3] === 0) return;

                new Audio(soundSrc).play().catch(() => {});
                if (!isConsole) {
                    image.classList.remove('tap-bounce');
                    void image.offsetWidth;
                    image.classList.add('tap-bounce');
                }
            });
            if (image.complete) primeHitTestCanvas();
        }

        function renderReducedMotionScreen() {
            const screen = document.createElement('div');
            screen.id = 'reduced-motion-block';
            screen.setAttribute('role', 'alert');
            screen.setAttribute('aria-live', 'assertive');

            const content = document.createElement('div');
            content.className = 'reduced-motion-content';

            const message = document.createElement('p');
            message.className = 'reduced-motion-message';
            const messageLines = [
                'UH OH! LOOKS LIKE YOU GOT PREFERS REDUCED MOTION ON!',
                'IF YOU HAVE EPILEPSY, MOTION SICKNESS, OR ANYTHING SIMILAR,',
                'DO NOT ENTER THIS WEBSITE!',
                "IT'S NOT MEAN, IT'S JUST A PRECAUTIONARY MEASURE!",
            ];
            message.setAttribute('aria-label', messageLines.join(' '));
            for (const text of messageLines) {
                const line = document.createElement('span');
                line.className = 'reduced-motion-message-line';
                line.textContent = text;
                message.append(line);
            }

            const image = document.createElement('img');
            image.className = 'reduced-motion-img';
            image.src = './hub-assets/zelda-shocked-face.png';
            image.alt = 'Princess Zelda with a shocked expression';

            content.append(message, image);
            screen.append(content);
            document.body.classList.add('reduced-motion-blocked');
            document.body.replaceChildren(screen);

            window.setTimeout(() => {
                window.location.replace('https://github.com/That1DutchGuy1/thatonedutchguys-shit-ass-toybox.github.io');
            }, 10_000);
        }

        if (shouldShowReducedMotionScreen) {
            document.documentElement.style.backgroundColor = '#000';
            loadStylesheet('./ban-screen.css', () => whenDomReady(renderReducedMotionScreen));
        } else if (deviceType !== null) {
            document.documentElement.style.backgroundColor = '#000';
            loadStylesheet('./ban-screen.css', () => {});
            whenDomReady(renderBanScreen);
        } else {
            addLink('preload', './hub-assets/That-One-Dutch-Guy-Channel-Logo-Circle.png', { as: 'image' });
            addLink('preload', './hub-assets/That-One-Dutch-Guy-Logo-Text.png', { as: 'image' });

            let siteStylesLoaded = false;
            let siteDomReady = false;
            let siteStarted = false;

            function revealReturningVisitor() {
                let splashAccepted;
                let windows11WarningAccepted;
                try {
                    splashAccepted = window.sessionStorage.getItem('splashAccepted') === 'true';
                    windows11WarningAccepted = window.sessionStorage.getItem('windows11WarningAccepted') === 'true';
                } catch (error) {
                    console.warn('Could not check saved warning acknowledgements:', error);
                    return;
                }

                if (!splashAccepted) return;
                if (windows11WarningAccepted || navigator.userAgentData?.platform !== 'Windows') {
                    document.body.classList.remove('platform-detection-pending');
                    return;
                }

                windows11Detection.then(isWindows11 => {
                    if (!isWindows11) document.body.classList.remove('platform-detection-pending');
                });
            }

            function startSiteWhenReady() {
                if (!siteStylesLoaded || !siteDomReady || siteStarted) return;
                siteStarted = true;

                const template = document.getElementById('site-content');
                if (!template) {
                    console.error('Could not find the hub site content template.');
                    return;
                }
                const loadingScreen = document.getElementById('site-loading-screen');
                const siteContent = template.content.cloneNode(true);
                if (loadingScreen) {
                    document.body.replaceChildren(loadingScreen, siteContent);
                } else {
                    document.body.replaceChildren(siteContent);
                }
                revealReturningVisitor();
                loadSiteScripts();
            }
            loadStylesheet('./style.css', () => {
                siteStylesLoaded = true;
                startSiteWhenReady();
            });

            whenDomReady(() => {
                startLoadingMessages();
                siteDomReady = true;
                startSiteWhenReady();
            });
        }
        return;
    }

    if (prefersReducedMotion || deviceType !== null) {
        // Banned device on a game page — bounce straight back to the
        // hub's ban screen instead of letting the game load at all.
        // Every game HTML file lives one folder below the site root,
        // so "../index.html" always points back to the root page.
        // Append ?spoof=1 when "Request Desktop Site" spoofing is
        // detected so the hub knows to show the unique Pingas ban screen
        // instead of the regular mobile-block screen.
        const dest = prefersReducedMotion
            ? '../index.html?reduced-motion=1'
            : isSpoofed ? '../index.html?spoof=1' : '../index.html';
        window.location.replace(dest);
    }
})();