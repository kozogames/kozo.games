/**
 * KOZO Games - Direct Game Deep-Linking Module
 * Allows opening any of the 21 games directly via URL (?game=<id> or #<id>),
 * keeps the address bar synced while playing, and provides 1-click link copying.
 */
(function () {
  'use strict';

  const ALIASES = {
    'harvest-valley': '2048',
    '3d-harvest-valley': '2048',
    'cyber-flap': 'flappy-bird',
    'tetro-stack': 'tetris',
    'ping-pong': 'pong',
    'quantum-memory': 'memory-match',
    'tic-tac-toe-neo': 'tic-tac-toe',
    'voxel-breakout': 'brick-breaker',
    'galaxy-defender': 'space-invaders',
    'classic-sudoku': 'minesweeper',
    'sudoku': 'minesweeper',
    'water-color-sort': 'water-sort',
    'solitaire': 'connect-four',
    'solitaire-ultimate': 'connect-four',
    'klondike': 'connect-four',
    'hole-io-3d': 'hole-io',
    'crossy-hopper': 'crossy-road',
    '15-tile-slide': 'sliding-puzzle',
    'tile-slide': 'sliding-puzzle',
    'chrome-dinosaur': 'endless-runner',
    'chrome-dino': 'endless-runner',
    'dino': 'endless-runner',
    'blade-master': 'target-knife',
    'blade-master-3d': 'target-knife',
    'bubble-nebula': 'bubble-shooter',
    'red-ball-adventure': 'red-ball'
  };

  let baseTitle = null;
  let currentLinkedGameId = null;

  function slugify(str) {
    return String(str || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function resolveGame(rawKey) {
    const games = Array.isArray(window.GAMES_DATA) ? window.GAMES_DATA : [];
    if (!rawKey || !games.length) return null;
    const key = slugify(rawKey);
    if (!key) return null;

    const mappedId = ALIASES[key] || key;
    let found = games.find((g) => g.id === mappedId || g.id === String(rawKey).trim());
    if (found) return found;

    return games.find((g) => slugify(g.title) === key) || null;
  }

  function getRequestedKeyFromUrl() {
    try {
      const params = new URLSearchParams(window.location.search || '');
      const q = params.get('game') || params.get('g');
      if (q) return q;

      const hash = (window.location.hash || '').replace(/^#/, '');
      if (!hash) return '';
      if (hash.startsWith('game=')) return decodeURIComponent(hash.slice(5));
      if (hash.startsWith('game/')) return decodeURIComponent(hash.slice(5));
      if (resolveGame(hash)) return hash;
    } catch (_) {}
    return '';
  }

  function buildGameUrl(gameOrId) {
    const id = typeof gameOrId === 'string'
      ? (resolveGame(gameOrId)?.id || gameOrId)
      : (gameOrId && gameOrId.id ? gameOrId.id : '');
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('g');
      if (id) url.searchParams.set('game', id);
      else url.searchParams.delete('game');
      return url.toString();
    } catch (_) {
      return id ? `?game=${encodeURIComponent(id)}` : './';
    }
  }

  function syncUrlToGame(game) {
    if (!baseTitle && typeof document !== 'undefined') baseTitle = document.title;
    try {
      if (window.location.protocol.startsWith('http') && window.history && typeof window.history.replaceState === 'function') {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.delete('g');
        if (game && game.id) {
          nextUrl.searchParams.set('game', game.id);
        } else {
          nextUrl.searchParams.delete('game');
        }
        if (nextUrl.toString() !== window.location.href) {
          window.history.replaceState({ kozoGame: game ? game.id : null }, '', nextUrl.toString());
        }
      }
    } catch (_) {}

    if (typeof document !== 'undefined') {
      document.title = game && game.title
        ? `${game.title} — KOZO Games`
        : (baseTitle || 'KOZO Games');
    }
    currentLinkedGameId = game ? game.id : null;
  }

  function copyGameUrl(gameOrId) {
    const targetUrl = buildGameUrl(gameOrId || currentLinkedGameId);
    if (!targetUrl) return Promise.resolve(false);
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      return navigator.clipboard.writeText(targetUrl).then(() => {
        if (window.UIModule && typeof window.UIModule.showToast === 'function') {
          window.UIModule.showToast('تم نسخ رابط اللعبة المباشر!');
        }
        return true;
      }).catch(() => false);
    }
    return Promise.resolve(false);
  }

  function injectShareBarInGuide(game) {
    const guideBody = document.getElementById('modal-guide-body');
    if (!guideBody || !game) return;
    const existing = guideBody.querySelector('.kozo-share-link-bar');
    if (existing) existing.remove();

    const shareUrl = buildGameUrl(game);
    const bar = document.createElement('div');
    bar.className = 'kozo-share-link-bar';
    bar.dir = 'rtl';
    bar.style.cssText = 'display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;padding:10px 12px;margin-bottom:12px;border-radius:12px;background:rgba(249,115,22,0.09);border:1px solid rgba(249,115,22,0.28);';
    bar.innerHTML = `
      <div style="min-width:0;flex:1 1 200px;">
        <div style="font-size:0.78rem;font-weight:800;color:#ea580c;margin-bottom:2px;">🔗 رابط هذه اللعبة المباشر:</div>
        <div class="kozo-share-url-text" dir="ltr" style="font-size:0.75rem;color:#475569;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;"></div>
      </div>
      <button type="button" class="hud-restart-btn" id="kozo-copy-game-link" style="padding:6px 12px;font-size:0.78rem;font-weight:800;border-radius:8px;background:linear-gradient(135deg,#f97316,#ea580c);color:#fff;border:none;cursor:pointer;">نسخ الرابط</button>
    `;
    const urlTextEl = bar.querySelector('.kozo-share-url-text');
    if (urlTextEl) urlTextEl.textContent = shareUrl;
    const copyBtn = bar.querySelector('#kozo-copy-game-link');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => copyGameUrl(game));
    }
    guideBody.prepend(bar);
  }

  function wrapModalMethods() {
    if (!window.ModalModule || window.ModalModule.__kozoDeepLinksWrapped) return;
    const origOpen = window.ModalModule.openGame;
    const origClose = window.ModalModule.closeModal;

    if (typeof origOpen === 'function') {
      window.ModalModule.openGame = function (game) {
        const res = origOpen.apply(this, arguments);
        if (game && game.id) {
          syncUrlToGame(game);
          injectShareBarInGuide(game);
        }
        return res;
      };
    }

    if (typeof origClose === 'function') {
      window.ModalModule.closeModal = function () {
        const res = origClose.apply(this, arguments);
        syncUrlToGame(null);
        return res;
      };
    }

    // Hook modal close button & backdrop click directly too since init() bound origClose by reference
    const closeBtn = document.getElementById('modal-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => syncUrlToGame(null));
    }
    const modalEl = document.getElementById('game-modal');
    if (modalEl) {
      modalEl.addEventListener('click', (e) => {
        if (e.target === modalEl) syncUrlToGame(null);
      });
    }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') syncUrlToGame(null);
    });

    window.ModalModule.__kozoDeepLinksWrapped = true;
  }

  function openFromUrl() {
    const rawKey = getRequestedKeyFromUrl();
    if (!rawKey) return false;
    const game = resolveGame(rawKey);
    if (!game || !window.ModalModule || typeof window.ModalModule.openGame !== 'function') return false;
    window.ModalModule.openGame(game);
    return true;
  }

  document.addEventListener('DOMContentLoaded', () => {
    baseTitle = document.title;
    wrapModalMethods();
    // Run right after App/Modal/UI DOMContentLoaded initialization finishes
    setTimeout(() => {
      wrapModalMethods();
      openFromUrl();
    }, 60);
  });

  window.KozoDeepLinks = {
    resolveGame,
    getGameUrl: buildGameUrl,
    copyGameUrl,
    openFromUrl
  };
})();
