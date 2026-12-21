/**
 * ArcadeNexus - Game Player Modal & Responsive Viewport Simulator
 * Manages the game playback window, responsive device emulation frames (Desktop, Tablet, Mobile),
 * virtual touch gamepad controls, fullscreen mode, and game controls guide.
 */

const ModalModule = (function () {
  let modalElement = null;
  let activeGame = null;
  let currentViewportMode = 'desktop'; // 'desktop' | 'tablet' | 'mobile'
  let isMuted = false;
  let seenNativeFullscreen = false;
  let userDismissedFullscreenInSession = false;

  const ICON_ENTER_FS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>`;
  const ICON_EXIT_FS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><path d="M8 3v3a2 2 0 0 1-2 2H3m18 0h-3a2 2 0 0 1-2-2V3m0 18v-3a2 2 0 0 1 2-2h3M3 16h3a2 2 0 0 1 2 2v3"/></svg>`;

  function isMobileDeviceOnly() {
    if (typeof window === 'undefined') return false;
    const hasTouch = Boolean(
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ||
      (window.matchMedia && window.matchMedia('(hover: none)').matches) ||
      ('ontouchstart' in window) ||
      ((navigator.maxTouchPoints || 0) > 0)
    );
    const shortSide = Math.min(window.innerWidth || 0, window.innerHeight || 0);
    return Boolean(hasTouch && shortSide > 0 && shortSide <= 767);
  }

  function getNativeFullscreenEl() {
    return document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement || null;
  }

  function requestNativeFullscreen(el) {
    if (!el) return Promise.resolve(false);
    try {
      const fn = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
      if (typeof fn !== 'function') return Promise.resolve(false);
      const res = fn.call(el);
      if (res && typeof res.then === 'function') {
        return res.then(() => true).catch(() => false);
      }
      return Promise.resolve(Boolean(getNativeFullscreenEl()));
    } catch (_) {
      return Promise.resolve(false);
    }
  }

  function exitNativeFullscreen() {
    try {
      const fn = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
      if (typeof fn === 'function' && getNativeFullscreenEl()) {
        const res = fn.call(document);
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch (_) {}
  }

  function isFullscreenActive() {
    return Boolean(
      getNativeFullscreenEl() ||
      (modalElement && modalElement.classList.contains('kozo-mobile-fullscreen'))
    );
  }

  function syncFullscreenButtonUI() {
    const fsBtn = document.getElementById('modal-fullscreen-btn');
    if (!fsBtn) return;
    const active = isFullscreenActive();
    fsBtn.innerHTML = active ? ICON_EXIT_FS : ICON_ENTER_FS;
    fsBtn.classList.toggle('is-fullscreen-active', active);
    fsBtn.setAttribute('aria-pressed', active ? 'true' : 'false');
    fsBtn.title = active ? 'Exit Fullscreen (خروج من ملء الشاشة)' : 'Enter Fullscreen (ملء الشاشة)';
  }

  function enterMobileFullscreenAuto(force = false) {
    if (!isMobileDeviceOnly() || !modalElement) return;
    if (!force && userDismissedFullscreenInSession) return;
    userDismissedFullscreenInSession = false;
    seenNativeFullscreen = false;
    modalElement.classList.add('kozo-mobile-fullscreen');
    syncFullscreenButtonUI();
    requestNativeFullscreen(modalElement);
  }

  function exitMobileOrDesktopFullscreen(markDismissed = false) {
    if (markDismissed) userDismissedFullscreenInSession = true;
    seenNativeFullscreen = false;
    if (modalElement) {
      modalElement.classList.remove('kozo-mobile-fullscreen');
    }
    exitNativeFullscreen();
    syncFullscreenButtonUI();
    if (modalElement && modalElement.classList.contains('active')) {
      requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    }
  }

  function init() {
    modalElement = document.getElementById('game-modal');
    if (!modalElement) return;

    // Close button
    const closeBtn = document.getElementById('modal-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', closeModal);
    }

    // Backdrop click
    modalElement.addEventListener('click', (e) => {
      if (e.target === modalElement) {
        closeModal();
      }
    });

    // Viewport frame switchers
    const viewportBtns = document.querySelectorAll('[data-viewport]');
    viewportBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.viewport;
        setViewportMode(mode);
      });
    });

    // Fullscreen button
    const fullscreenBtn = document.getElementById('modal-fullscreen-btn');
    if (fullscreenBtn) {
      fullscreenBtn.addEventListener('click', toggleFullscreen);
    }

    // Audio mute toggle
    const audioBtn = document.getElementById('modal-audio-btn');
    if (audioBtn) {
      audioBtn.addEventListener('click', toggleMute);
    }

    // Guide / Tips toggle inside game modal
    const guideBtn = document.getElementById('modal-guide-btn');
    if (guideBtn) {
      guideBtn.addEventListener('click', toggleGuide);
    }
    const closeGuideBtn = document.getElementById('modal-guide-close');
    if (closeGuideBtn) {
      closeGuideBtn.addEventListener('click', () => {
        const dr = document.getElementById('modal-guide-drawer');
        if (dr) dr.classList.remove('open');
      });
    }

    // Virtual gamepad buttons interactive feedback
    initVirtualGamepad();

    // Unified viewport orientation & visualViewport resize relay
    if (window.MobileControls && typeof window.MobileControls.onViewportChange === 'function') {
      window.MobileControls.onViewportChange(() => {
        if (modalElement && modalElement.classList.contains('active')) {
          window.dispatchEvent(new Event('resize'));
        }
      });
    }

    const onFullscreenChange = () => {
      const nativeEl = getNativeFullscreenEl();
      if (nativeEl) {
        seenNativeFullscreen = true;
      } else if (seenNativeFullscreen) {
        // User exited native browser fullscreen via Back button / Esc / swipe:
        // exit expanded mode cleanly and never auto re-enable it for this session.
        seenNativeFullscreen = false;
        userDismissedFullscreenInSession = true;
        if (modalElement) modalElement.classList.remove('kozo-mobile-fullscreen');
      }
      syncFullscreenButtonUI();
      if (modalElement && modalElement.classList.contains('active')) {
        requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
      }
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onFullscreenChange);

    // Escape key and global game input
    window.addEventListener('keydown', (e) => {
      if (modalElement && modalElement.classList.contains('active')) {
        if (e.key === 'Escape') {
          closeModal();
        } else {
          const activeTag = document.activeElement && document.activeElement.tagName;
          if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' &&
              ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
            e.preventDefault();
          }
          if (window.ArcadeEngine && !e.repeat) {
            // Forward key to active game (skip repeat bursts for continuous-hold games)
            window.ArcadeEngine.handleInput(e.key);
          }
        }
      }
    });
  }

  function openGame(game) {
    if (!game) return;
    activeGame = game;

    // Record play
    if (window.StorageModule) {
      window.StorageModule.recordPlay(game.id);
    }

    // Update modal header info
    const titleEl = document.getElementById('modal-game-title');
    const catEl = document.getElementById('modal-game-category');
    const badgeEl = document.getElementById('modal-game-badge');
    const descEl = document.getElementById('modal-game-desc');
    const ratingEl = document.getElementById('modal-game-rating');
    const playsEl = document.getElementById('modal-game-plays');
    const keyboardControlsEl = document.getElementById('modal-controls-keyboard');
    const touchControlsEl = document.getElementById('modal-controls-touch');
    const gameScreenEl = document.getElementById('game-screen-content');

    if (titleEl) titleEl.textContent = game.title;
    if (catEl) catEl.textContent = game.category;
    if (badgeEl) badgeEl.textContent = game.badge || 'Play Now';
    if (descEl) descEl.textContent = game.description;
    if (ratingEl) ratingEl.textContent = `★ ${game.rating}`;
    if (playsEl) playsEl.textContent = `${game.plays} plays`;
    if (keyboardControlsEl) keyboardControlsEl.textContent = game.controls.keyboard;
    if (touchControlsEl) touchControlsEl.textContent = game.controls.touch;
    populateGameGuide(game);
    const guideDrawer = document.getElementById('modal-guide-drawer');
    if (guideDrawer) guideDrawer.classList.remove('open');

    // Reset viewport mode to desktop by default
    setViewportMode('desktop');

    // Show modal & lock both html/body scrolling cleanly
    modalElement.classList.add('active');
    document.documentElement.classList.add('kozo-modal-open');
    document.body.classList.add('kozo-modal-open');
    document.body.style.overflow = 'hidden';

    // Automatically enter Fullscreen strictly on Mobile devices (synchronously inside user tap)
    userDismissedFullscreenInSession = false;
    if (isMobileDeviceOnly()) {
      enterMobileFullscreenAuto(true);
    } else {
      modalElement.classList.remove('kozo-mobile-fullscreen');
      syncFullscreenButtonUI();
    }

    // Ensure canvas / responsive stage measurements run after modal becomes visible
    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    setTimeout(() => window.dispatchEvent(new Event('resize')), 120);

    // Open games with dedicated native start screens or instant-play modes directly without extra intermediate screen
    if (gameScreenEl) {
      if ((game.id === 'hole-io' || game.id === 'bubble-shooter' || game.id === 'space-invaders' || game.id === 'flappy-bird' || game.id === 'crossy-road' || game.id === 'connect-four' || game.id === 'brick-breaker' || game.id === 'tower-stacker' || game.id === 'target-knife' || game.id === 'slice-master' || game.id === 'pong' || game.id === 'memory-match' || game.id === 'tic-tac-toe' || game.id === 'sliding-puzzle' || game.id === 'minesweeper' || game.id === '2048' || game.id === 'red-ball') && window.ArcadeEngine) {
        launchActiveGame(game.id);
      } else {
        renderGameStagePlaceholder(gameScreenEl, game);
      }
    }

    // Notify UI
    if (window.UIModule) {
      window.UIModule.showToast(`Launching ${game.title} - Ready to play!`);
    }
  }

  function populateGameGuide(game) {
    const titleEl = document.getElementById('modal-guide-title');
    const bodyEl = document.getElementById('modal-guide-body');
    if (!titleEl || !bodyEl || !game) return;
    titleEl.textContent = `📖 ${game.title} — Guide & Winning Tips`;
    const guide = (window.GAME_GUIDES && window.GAME_GUIDES[game.id]) || null;
    if (!guide) {
      bodyEl.innerHTML = `<p>${game.description || ''}</p>`;
      return;
    }
    bodyEl.innerHTML = `
      <div class="modal-guide-cols">
        <div class="editorial-intro-col" dir="rtl">
          <h4 style="margin:0 0 6px;color:var(--accent-magenta);">💡 فكرة اللعبة</h4>
          <p style="margin:0 0 8px;font-size:0.86rem;">${guide.ar.concept}</p>
          <h4 style="margin:0 0 6px;color:var(--accent-magenta);">🎮 طريقة اللعب</h4>
          <p style="margin:0 0 8px;font-size:0.86rem;">${guide.ar.howToPlay}</p>
          <h4 style="margin:0 0 6px;color:var(--accent-magenta);">🏆 نصائح للفوز</h4>
          <p style="margin:0;font-size:0.86rem;">${guide.ar.tips}</p>
        </div>
        <div class="editorial-intro-col" dir="ltr">
          <h4 style="margin:0 0 6px;color:var(--accent-magenta);">💡 Game Concept</h4>
          <p style="margin:0 0 8px;font-size:0.86rem;">${guide.en.concept}</p>
          <h4 style="margin:0 0 6px;color:var(--accent-magenta);">🎮 How to Play</h4>
          <p style="margin:0 0 8px;font-size:0.86rem;">${guide.en.howToPlay}</p>
          <h4 style="margin:0 0 6px;color:var(--accent-magenta);">🏆 Winning Tips</h4>
          <p style="margin:0;font-size:0.86rem;">${guide.en.tips}</p>
        </div>
      </div>
    `;
  }

  function toggleGuide() {
    const dr = document.getElementById('modal-guide-drawer');
    if (dr) dr.classList.toggle('open');
  }

  function closeModal() {
    const dr = document.getElementById('modal-guide-drawer');
    if (dr) dr.classList.remove('open');
    if (!modalElement) return;
    modalElement.classList.remove('active');
    document.documentElement.classList.remove('kozo-modal-open');
    document.body.classList.remove('kozo-modal-open');
    document.body.style.overflow = '';
    activeGame = null;

    // Stop active running game engine
    if (window.ArcadeEngine) {
      window.ArcadeEngine.stop();
    }

    // Exit fullscreen cleanly if active and reset session dismissal on modal close
    userDismissedFullscreenInSession = false;
    exitMobileOrDesktopFullscreen(false);
  }

  function setViewportMode(mode) {
    currentViewportMode = mode;
    const frame = document.getElementById('modal-stage-frame');
    const btns = document.querySelectorAll('[data-viewport]');

    btns.forEach(b => {
      if (b.dataset.viewport === mode) {
        b.classList.add('active');
      } else {
        b.classList.remove('active');
      }
    });

    if (frame) {
      frame.classList.remove('mode-desktop', 'mode-tablet', 'mode-mobile');
      frame.classList.add(`mode-${mode}`);
    }

    const virtualController = document.getElementById('virtual-gamepad-overlay');
    if (virtualController) {
      if (mode === 'mobile' || mode === 'tablet') {
        virtualController.style.display = 'flex';
      } else {
        // In desktop mode, display if screen itself is touch or user wants it
        virtualController.style.display = 'none';
      }
    }

    requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
    setTimeout(() => window.dispatchEvent(new Event('resize')), 380);
  }

  function toggleFullscreen() {
    if (isMobileDeviceOnly()) {
      if (isFullscreenActive()) {
        exitMobileOrDesktopFullscreen(true);
      } else {
        enterMobileFullscreenAuto(true);
      }
      return;
    }

    const stage = document.getElementById('modal-stage-frame');
    if (!stage) return;

    if (!getNativeFullscreenEl()) {
      requestNativeFullscreen(stage);
    } else {
      exitNativeFullscreen();
    }
    syncFullscreenButtonUI();
  }

  function toggleMute() {
    isMuted = !isMuted;
    if (window.ArcadeEngine) {
      window.ArcadeEngine.setMuted(isMuted);
    }
    const audioBtn = document.getElementById('modal-audio-btn');
    if (audioBtn) {
      audioBtn.innerHTML = isMuted 
        ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>`
        : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="18" height="18"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
      audioBtn.title = isMuted ? 'Unmute Audio' : 'Mute Audio';
    }
    if (window.UIModule) {
      window.UIModule.showToast(isMuted ? 'Game Audio Muted' : 'Game Audio Active');
    }
  }

  function launchActiveGame(gameId) {
    const gameScreenEl = document.getElementById('game-screen-content');
    if (gameScreenEl && window.ArcadeEngine) {
      window.ArcadeEngine.start(gameId, gameScreenEl);
    }
  }

  function renderGameStagePlaceholder(container, game) {
    const highScore = window.StorageModule ? window.StorageModule.getHighScore(game.id) : 0;
    
    container.innerHTML = `
      <div class="game-stage-canvas-wrapper" style="--accent: ${game.accentColor};">
        <div class="stage-watermark">
          <div class="stage-icon-halo">${game.icon}</div>
          <h3>${game.title}</h3>
          <p class="stage-subtitle">${game.category} • Cross-Device Compatible</p>
          <div class="stage-tags-row">
            ${game.tags.map(t => `<span class="stage-pill">${t}</span>`).join('')}
          </div>
          
          <div class="stage-demo-banner">
            <span class="live-pulse-dot"></span>
            <span>Game Ready • Instant Native Play</span>
          </div>

          <div class="stage-specs-grid">
            <div class="spec-card">
              <span class="spec-label">Best Record</span>
              <span class="spec-val">${highScore > 0 ? highScore : 'New Game'}</span>
            </div>
            <div class="spec-card">
              <span class="spec-label">Orientation</span>
              <span class="spec-val">${game.orientation}</span>
            </div>
            <div class="spec-card">
              <span class="spec-label">Difficulty</span>
              <span class="spec-val">${game.difficulty}</span>
            </div>
          </div>

          <div class="stage-actions-bar">
            <button class="stage-btn-primary" onclick="window.ModalModule.launchActiveGame('${game.id}')">
              <svg viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              Play Now
            </button>
            <button class="stage-btn-secondary" onclick="window.ModalModule.toggleGamepad()">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><rect x="2" y="6" width="20" height="12" rx="3"/><circle cx="8" cy="12" r="1.5"/><circle cx="16" cy="12" r="1.5"/></svg>
              Toggle Touch Gamepad
            </button>
          </div>
        </div>
      </div>
    `;
  }

  function toggleGamepad() {
    const overlay = document.getElementById('virtual-gamepad-overlay');
    if (!overlay) return;
    const isShown = overlay.style.display === 'flex';
    overlay.style.display = isShown ? 'none' : 'flex';
    if (window.UIModule) {
      window.UIModule.showToast(isShown ? 'Touch Gamepad Hidden' : 'Touch Gamepad Overlay Active');
    }
  }

  function initVirtualGamepad() {
    const buttons = document.querySelectorAll('.gamepad-key, .gamepad-action-btn');
    buttons.forEach(btn => {
      const handlePress = (e) => {
        e.preventDefault();
        try { if (e.pointerId !== undefined) btn.setPointerCapture(e.pointerId); } catch (_) {}
        btn.classList.add('pressed');
        const key = btn.dataset.key;
        if (window.ArcadeEngine) {
          window.ArcadeEngine.handleInput(key);
        }
      };
      const handleRelease = (e) => {
        if (e) e.preventDefault();
        btn.classList.remove('pressed');
      };

      btn.addEventListener('pointerdown', handlePress);
      btn.addEventListener('pointerup', handleRelease);
      btn.addEventListener('pointercancel', handleRelease);
      btn.addEventListener('pointerleave', handleRelease);
    });
  }

  return {
    init,
    openGame,
    closeModal,
    setViewportMode,
    toggleFullscreen,
    toggleMute,
    toggleGuide,
    toggleGamepad,
    launchActiveGame
  };
})();

if (typeof window !== 'undefined') {
  window.ModalModule = ModalModule;
  if (!window.kozoFitBox) {
    window.kozoFitBox = function kozoFitBox(el, viewport, intrinsicW, intrinsicH, opts = {}) {
      if (!el || !viewport || !intrinsicW || !intrinsicH) return () => {};
      const padX = opts.padX !== undefined ? opts.padX : 10;
      const padY = opts.padY !== undefined ? opts.padY : 10;
      const reserveBottom = opts.reserveBottom || 0;
      const reserveTop = opts.reserveTop || 0;
      const maxScale = opts.maxScale || 4;
      let ro = null;
      function cleanup() {
        if (ro) { ro.disconnect(); ro = null; }
        window.removeEventListener('resize', update);
      }
      function update() {
        if (!el.isConnected || !viewport.isConnected) { cleanup(); return; }
        const cw = viewport.clientWidth - padX * 2;
        const ch = viewport.clientHeight - padY * 2 - reserveBottom - reserveTop;
        if (cw <= 24 || ch <= 24) return;
        const scale = Math.min(cw / intrinsicW, ch / intrinsicH, maxScale);
        el.style.width = Math.max(80, Math.floor(intrinsicW * scale)) + 'px';
        el.style.height = Math.max(80, Math.floor(intrinsicH * scale)) + 'px';
      }
      update();
      requestAnimationFrame(update);
      setTimeout(update, 60);
      if (typeof ResizeObserver !== 'undefined') {
        ro = new ResizeObserver(update);
        ro.observe(viewport);
      }
      window.addEventListener('resize', update);
      window.addEventListener('orientationchange', update);
      if (window.visualViewport) window.visualViewport.addEventListener('resize', update);
      return function cleanup() {
        if (ro) { ro.disconnect(); ro = null; }
        window.removeEventListener('resize', update);
        window.removeEventListener('orientationchange', update);
        if (window.visualViewport) window.visualViewport.removeEventListener('resize', update);
      };
    };
  }
}
