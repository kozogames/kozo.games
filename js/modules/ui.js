/**
 * ArcadeNexus - UI Management Module
 * Handles game grid rendering, category filters, real-time search,
 * sorting, favorites toggle, toasts, and dynamic device indicator.
 */

const UIModule = (function () {
  let currentCategory = 'all';
  let searchQuery = '';
  let sortBy = 'popular';
  let toastTimeout = null;

  function init() {
    renderCategoryFilters();
    renderGamesGrid();
    renderEditorialGuides();
    setupEventListeners();
    updateFavoritesBadge();
    updateGlobalStatsBanner();
    window.addEventListener('arcade:progress-updated', () => {
      updateGlobalStatsBanner();
      renderGamesGrid();
    });
  }

  function setupEventListeners() {
    // Search input
    const searchInput = document.getElementById('search-input');
    const searchClearBtn = document.getElementById('search-clear-btn');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.trim().toLowerCase();
        if (searchClearBtn) {
          searchClearBtn.style.display = searchQuery ? 'flex' : 'none';
        }
        renderGamesGrid();
      });
    }

    if (searchClearBtn) {
      searchClearBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        searchQuery = '';
        searchClearBtn.style.display = 'none';
        renderGamesGrid();
      });
    }

    // Sort select
    const sortSelect = document.getElementById('sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', (e) => {
        sortBy = e.target.value;
        renderGamesGrid();
      });
    }

    // Keyboard shortcut (Ctrl+K or '/' to focus search)
    window.addEventListener('keydown', (e) => {
      if ((e.ctrlKey && e.key === 'k') || (e.key === '/' && document.activeElement !== searchInput)) {
        e.preventDefault();
        if (searchInput) {
          searchInput.focus();
          searchInput.select();
        }
      }
    });

    // Hero "Play Featured" button
    const heroPlayBtn = document.getElementById('hero-play-featured');
    if (heroPlayBtn) {
      heroPlayBtn.addEventListener('click', () => {
        const featuredGame = (window.GAMES_DATA || []).find(g => g.id === 'snake') || window.GAMES_DATA[0];
        if (featuredGame && window.ModalModule) {
          window.ModalModule.openGame(featuredGame);
        }
      });
    }

    // Random Game button
    const randomBtn = document.getElementById('btn-random-game');
    if (randomBtn) {
      randomBtn.addEventListener('click', () => {
        const games = window.GAMES_DATA || [];
        if (games.length) {
          const randomIndex = Math.floor(Math.random() * games.length);
          const chosen = games[randomIndex];
          showToast(`Rolling dice... Selected ${chosen.title}!`);
          if (window.ModalModule) {
            window.ModalModule.openGame(chosen);
          }
        }
      });
    }

    // Site-Wide Player Stats Modal triggers
    const openStatsBtn = document.getElementById('btn-open-stats-modal');
    const navStatsBtn = document.getElementById('nav-stats-btn');
    if (openStatsBtn) openStatsBtn.addEventListener('click', openStatsModal);
    if (navStatsBtn) navStatsBtn.addEventListener('click', openStatsModal);
  }

  function renderCategoryFilters() {
    const container = document.getElementById('category-filter-list');
    if (!container) return;

    const categories = [
      { id: 'all', label: 'All Games', icon: '⚡' },
      { id: 'Arcade', label: 'Arcade', icon: '👾' },
      { id: 'Puzzle', label: 'Puzzle', icon: '🧩' },
      { id: 'Action', label: 'Action', icon: '🚀' },
      { id: 'Strategy', label: 'Strategy', icon: '♟️' },
      { id: 'Casual', label: 'Casual', icon: '🎯' },
      { id: 'favorites', label: 'Favorites', icon: '⭐' },
      { id: 'recent', label: 'Recently Played', icon: '🕒' }
    ];

    container.innerHTML = categories.map(cat => `
      <button class="filter-chip ${cat.id === currentCategory ? 'active' : ''}" data-category="${cat.id}">
        <span class="chip-icon">${cat.icon}</span>
        <span class="chip-label">${cat.label}</span>
        <span class="chip-count" id="count-${cat.id}"></span>
      </button>
    `).join('');

    // Attach click events
    container.querySelectorAll('.filter-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        currentCategory = chip.dataset.category;
        container.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');
        renderGamesGrid();
      });
    });

    updateCategoryCounts();
  }

  function updateCategoryCounts() {
    const games = window.GAMES_DATA || [];
    const favorites = window.StorageModule ? window.StorageModule.getFavorites() : [];
    const recent = window.StorageModule ? window.StorageModule.getRecentlyPlayed() : [];

    const counts = {
      all: games.length,
      Arcade: games.filter(g => g.category === 'Arcade').length,
      Puzzle: games.filter(g => g.category === 'Puzzle').length,
      Action: games.filter(g => g.category === 'Action').length,
      Strategy: games.filter(g => g.category === 'Strategy').length,
      Casual: games.filter(g => g.category === 'Casual').length,
      favorites: favorites.length,
      recent: recent.length
    };

    Object.keys(counts).forEach(k => {
      const el = document.getElementById(`count-${k}`);
      if (el) el.textContent = counts[k];
    });
  }

  function getFilteredGames() {
    let games = window.GAMES_DATA || [];
    const favorites = window.StorageModule ? window.StorageModule.getFavorites() : [];
    const recent = window.StorageModule ? window.StorageModule.getRecentlyPlayed() : [];

    // Filter by category
    if (currentCategory === 'favorites') {
      games = games.filter(g => favorites.includes(g.id));
    } else if (currentCategory === 'recent') {
      games = recent.map(id => games.find(g => g.id === id)).filter(Boolean);
    } else if (currentCategory !== 'all') {
      games = games.filter(g => g.category.toLowerCase() === currentCategory.toLowerCase());
    }

    // Filter by search query
    if (searchQuery) {
      games = games.filter(g => {
        return (
          g.title.toLowerCase().includes(searchQuery) ||
          g.category.toLowerCase().includes(searchQuery) ||
          g.description.toLowerCase().includes(searchQuery) ||
          g.tags.some(t => t.toLowerCase().includes(searchQuery))
        );
      });
    }

    // Sort
    games = [...games].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'difficulty') {
        const order = { Easy: 1, Medium: 2, Hard: 3 };
        return (order[a.difficulty] || 2) - (order[b.difficulty] || 2);
      }
      // default: popular (numeric parse of plays e.g. '48.2K' -> 48.2)
      const parsePlays = p => parseFloat(p) * (p.includes('K') ? 1000 : 1);
      return parsePlays(b.plays) - parsePlays(a.plays);
    });

    return games;
  }

  function renderGamesGrid() {
    const grid = document.getElementById('games-grid');
    const emptyState = document.getElementById('games-empty-state');
    const resultsCountEl = document.getElementById('results-count');

    if (!grid) return;

    const filteredGames = getFilteredGames();
    if (resultsCountEl) {
      resultsCountEl.textContent = `${filteredGames.length} of ${window.GAMES_DATA.length} Games Available`;
    }

    if (filteredGames.length === 0) {
      grid.innerHTML = '';
      if (emptyState) emptyState.style.display = 'flex';
      return;
    }

    if (emptyState) emptyState.style.display = 'none';

    grid.innerHTML = filteredGames.map((game, idx) => {
      const isFav = window.StorageModule ? window.StorageModule.isFavorite(game.id) : false;
      const prog = (window.StorageModule && typeof window.StorageModule.getGameProgress === 'function')
        ? window.StorageModule.getGameProgress(game.id)
        : null;
      return `
        <article class="game-card" data-game-id="${game.id}" style="--game-accent: ${game.accentColor}; --stagger-delay: ${idx * 30}ms;">
          <div class="card-visual-header">
            ${game.thumbnail ? `
              <img class="card-thumb-img" src="${game.thumbnail}" alt="${game.title} screenshot" decoding="async"
                   onerror="this.style.display='none'; var fb=this.parentElement.querySelector('.card-thumb-fallback'); if(fb) fb.style.display='flex';">
              <div class="card-thumb-scrim"></div>
            ` : ''}
            <div class="card-thumb-fallback" style="${game.thumbnail ? 'display:none;' : 'display:flex;'}">
              <div class="card-halo-gradient"></div>
              <div class="card-game-icon">${game.icon}</div>
            </div>
            <div class="card-badge-strip">
              <span class="card-badge category-badge">${game.category}</span>
              ${game.badge ? `<span class="card-badge highlight-badge">${game.badge}</span>` : ''}
            </div>
            <button class="card-favorite-btn ${isFav ? 'is-favorite' : ''}" 
                    title="${isFav ? 'Remove from favorites' : 'Add to favorites'}" 
                    data-favorite-id="${game.id}">
              <svg viewBox="0 0 24 24" fill="${isFav ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" width="18" height="18">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
            </button>
          </div>

          <div class="card-body">
            <div class="card-meta-row">
              <div class="card-rating">
                <span class="star-glyph">★</span>
                <span class="rating-num">${game.rating}</span>
              </div>
              <div class="card-plays-stat">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                </svg>
                <span>${game.plays}</span>
              </div>
              <div class="card-diff-tag diff-${game.difficulty.toLowerCase()}">
                ${game.difficulty}
              </div>
            </div>

            <h3 class="card-title">${game.title}</h3>
            <p class="card-description">${game.description}</p>

            <div class="card-tags-cloud">
              ${game.tags.slice(0, 3).map(tag => `<span class="card-tag">${tag}</span>`).join('')}
            </div>
            ${prog && (prog.wins > 0 || prog.losses > 0 || prog.coins > 0 || prog.highScore > 0) ? `
              <div class="card-progress-mini">
                ${prog.highScore > 0 ? `<span class="card-prog-chip">★ ${prog.highScore}</span>` : ''}
                ${prog.coins > 0 ? `<span class="card-prog-chip">🪙 ${prog.coins}</span>` : ''}
                ${(prog.wins > 0 || prog.losses > 0) ? `<span class="card-prog-chip">🏆 ${prog.wins}W / ${prog.losses}L</span>` : ''}
              </div>
            ` : ''}
          </div>

          <div class="card-footer">
            <div class="card-device-icons" title="Keyboard, Mouse, Touch Screen & Tablets supported">
              <span class="device-dot-icon" title="Touch & Tablet"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg></span>
              <span class="device-dot-icon" title="Desktop Keyboard"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="2" y="4" width="20" height="16" rx="2"/><line x1="6" y1="8" x2="6.01" y2="8"/><line x1="10" y1="8" x2="10.01" y2="8"/><line x1="14" y1="8" x2="14.01" y2="8"/><line x1="18" y1="8" x2="18.01" y2="8"/></svg></span>
              <span class="device-dot-icon" title="Mouse & Laptop"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><rect x="6" y="3" width="12" height="18" rx="6"/><line x1="12" y1="7" x2="12" y2="11"/></svg></span>
            </div>
            <button class="card-play-btn" data-launch-id="${game.id}">
              <span>Play Now</span>
              <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14">
                <polygon points="5 3 19 12 5 21 5 3"/>
              </svg>
            </button>
          </div>
        </article>
      `;
    }).join('');

    // Attach card event listeners
    grid.querySelectorAll('.card-play-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const gameId = btn.dataset.launchId;
        const game = (window.GAMES_DATA || []).find(g => g.id === gameId);
        if (game && window.ModalModule) {
          window.ModalModule.openGame(game);
        }
      });
    });

    grid.querySelectorAll('.game-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.closest('.card-favorite-btn')) return;
        const gameId = card.dataset.gameId;
        const game = (window.GAMES_DATA || []).find(g => g.id === gameId);
        if (game && window.ModalModule) {
          window.ModalModule.openGame(game);
        }
      });
    });

    grid.querySelectorAll('.card-favorite-btn').forEach(favBtn => {
      favBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const gameId = favBtn.dataset.favoriteId;
        if (window.StorageModule) {
          const res = window.StorageModule.toggleFavorite(gameId);
          showToast(res.isFavorite ? 'Saved to Favorites ⭐' : 'Removed from Favorites');
          updateFavoritesBadge();
          updateCategoryCounts();
          if (currentCategory === 'favorites') {
            renderGamesGrid();
          } else {
            favBtn.classList.toggle('is-favorite', res.isFavorite);
            const svg = favBtn.querySelector('svg');
            if (svg) svg.setAttribute('fill', res.isFavorite ? 'currentColor' : 'none');
          }
        }
      });
    });
  }

  function updateFavoritesBadge() {
    const badge = document.getElementById('nav-favorites-count');
    if (!badge || !window.StorageModule) return;
    const favs = window.StorageModule.getFavorites();
    badge.textContent = favs.length;
  }

  function showToast(message) {
    let toast = document.getElementById('ui-toast-notice');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'ui-toast-notice';
      toast.className = 'ui-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('visible');

    if (toastTimeout) clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => {
      toast.classList.remove('visible');
    }, 2800);
  }

  function updateGlobalStatsBanner() {
    if (!window.StorageModule || typeof window.StorageModule.getAllStatsSummary !== 'function') return;
    const sum = window.StorageModule.getAllStatsSummary();
    const winsEl = document.getElementById('global-stat-wins');
    const lossesEl = document.getElementById('global-stat-losses');
    const coinsEl = document.getElementById('global-stat-coins');
    const streakEl = document.getElementById('global-stat-streak');
    const navWinsEl = document.getElementById('nav-total-wins-count');
    if (winsEl) winsEl.textContent = String(sum.totalWins);
    if (lossesEl) lossesEl.textContent = String(sum.totalLosses);
    if (coinsEl) coinsEl.textContent = `🪙 ${sum.totalCoins}`;
    if (streakEl) streakEl.textContent = String(sum.bestStreakOverall);
    if (navWinsEl) navWinsEl.textContent = String(sum.totalWins);
  }

  function openStatsModal() {
    if (!window.StorageModule || typeof window.StorageModule.getAllStatsSummary !== 'function') return;
    const old = document.getElementById('player-stats-modal-backdrop');
    if (old) old.remove();

    const sum = window.StorageModule.getAllStatsSummary();
    const backdrop = document.createElement('div');
    backdrop.id = 'player-stats-modal-backdrop';
    backdrop.className = 'player-stats-modal-backdrop';
    backdrop.innerHTML = `
      <div class="player-stats-modal">
        <div class="stats-modal-head">
          <div>
            <h3 style="margin:0;font-size:1.1rem;">📊 Player Progress & All ${sum.perGame.length} Games Stats</h3>
            <span style="font-size:0.78rem;color:var(--text-muted);">Per-game Coins, Hearts & Win/Loss progress saved locally</span>
          </div>
          <button type="button" class="hud-restart-btn" id="close-stats-modal">✕ Close</button>
        </div>
        <div class="stats-modal-body">
          <div class="stats-banner-pills" style="margin-bottom:14px;">
            <span class="stats-pill">Total Wins: <strong>${sum.totalWins}</strong></span>
            <span class="stats-pill">Total Losses: <strong>${sum.totalLosses}</strong></span>
            <span class="stats-pill">Total Coins Earned: <strong>🪙 ${sum.totalCoins}</strong></span>
            <span class="stats-pill">Games Won: <strong>${sum.gamesWithWins} / ${sum.perGame.length}</strong></span>
          </div>
          <table class="stats-table">
            <thead>
              <tr>
                <th>Game</th>
                <th>Stage</th>
                <th>Coins</th>
                <th>Hearts</th>
                <th>W / L</th>
                <th>Best</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${sum.perGame.map((p) => `
                <tr>
                  <td><strong>${p.title}</strong></td>
                  <td>Stage ${p.stage}</td>
                  <td>🪙 ${p.coins}</td>
                  <td>${p.id === 'hole-io' ? '♾️ محاولات' : `❤️ ${p.hearts}`}</td>
                  <td>${p.wins}W / ${p.losses}L</td>
                  <td>${p.highScore}</td>
                  <td><button type="button" class="stats-launch-mini" data-play-stat="${p.id}">Play</button></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
    document.body.appendChild(backdrop);

    backdrop.querySelector('#close-stats-modal').onclick = () => backdrop.remove();
    backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };
    backdrop.querySelectorAll('[data-play-stat]').forEach((btn) => {
      btn.onclick = () => {
        const g = (window.GAMES_DATA || []).find(item => item.id === btn.dataset.playStat);
        backdrop.remove();
        if (g && window.ModalModule) window.ModalModule.openGame(g);
      };
    });
  }

  function renderEditorialGuides() {
    const container = document.getElementById('editorial-guides-grid');
    if (!container) return;
    const games = window.GAMES_DATA || [];
    const guides = window.GAME_GUIDES || {};
    container.innerHTML = games.map((g) => {
      const entry = guides[g.id];
      if (!entry) return '';
      return `
        <article class="editorial-guide-card" data-guide-id="${g.id}">
          <div class="guide-card-head">
            <h3 class="guide-card-title">${g.title} <span style="font-size:0.74rem;color:var(--text-muted);font-weight:700;">• ${g.category}</span></h3>
            <button type="button" class="guide-card-play" data-guide-launch="${g.id}">▶ العب / Play</button>
          </div>
          <div class="guide-block" dir="rtl">
            <span class="guide-sublabel">💡 فكرة اللعبة:</span> ${entry.ar.concept}<br>
            <span class="guide-sublabel" style="margin-top:4px;">🎮 طريقة اللعب:</span> ${entry.ar.howToPlay}<br>
            <span class="guide-sublabel" style="margin-top:4px;">🏆 نصائح للفوز:</span> ${entry.ar.tips}
          </div>
          <div class="guide-block" dir="ltr">
            <span class="guide-sublabel">💡 Concept & Strategy:</span> ${entry.en.concept} ${entry.en.howToPlay} <strong>Pro Tip:</strong> ${entry.en.tips}
          </div>
        </article>
      `;
    }).join('');

    container.querySelectorAll('[data-guide-launch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const g = (window.GAMES_DATA || []).find(item => item.id === btn.dataset.guideLaunch);
        if (g && window.ModalModule) window.ModalModule.openGame(g);
      });
    });
  }

  return {
    init,
    renderGamesGrid,
    renderEditorialGuides,
    updateCategoryCounts,
    updateFavoritesBadge,
    updateGlobalStatsBanner,
    openStatsModal,
    showToast,
    getFilteredGames
  };
})();

if (typeof window !== 'undefined') {
  window.UIModule = UIModule;
}
