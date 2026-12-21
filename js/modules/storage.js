/**
 * ArcadeNexus - Storage Management Module
 * Manages user preferences, favorites, high scores, and recently played games via LocalStorage
 */

const StorageModule = (function () {
  const PREFIX = 'arcadenexus_';
  const KEYS = {
    FAVORITES: PREFIX + 'favorites',
    RECENT: PREFIX + 'recently_played',
    THEME: PREFIX + 'theme',
    SCORES: PREFIX + 'high_scores',
    SETTINGS: PREFIX + 'settings',
    PROGRESS: PREFIX + 'player_progress'
  };

  function defaultGameProgress(gameId) {
    const scores = getJSON(KEYS.SCORES, {});
    return {
      coins: 0,
      hearts: 3,
      maxHearts: 3,
      wins: 0,
      losses: 0,
      streak: 0,
      bestStreak: 0,
      stage: 1,
      highScore: Number(scores[gameId]) || 0,
      lastPlayedAt: 0
    };
  }

  function readLegacyGameOverrides(gameId) {
    // Synchronize coins/stage/highScore from per-game storage keys when available
    const map = {
      'flappy-bird': 'arcadenexus_cyberflap_save',
      'brick-breaker': 'arcadenexus_breakout_save',
      'tower-stacker': 'arcadenexus_tower_save',
      'space-invaders': 'arcadenexus_galaxydefender_save',
      'water-sort': 'arcadenexus_watersort_save',
      'connect-four': 'arcadenexus_klondike_save',
      'minesweeper': 'arcadenexus_sudoku_save',
      'sliding-puzzle': 'arcadenexus_woodslide_save',
      'target-knife': 'arcadenexus_blade_save',
      'endless-runner': 'arcadenexus_dino_save',
      'crossy-road': 'arcadenexus_crossy_save',
      'hole-io': 'arcadenexus_holeio_save',
      'pong': 'arcadenexus_pong_save',
      'slice-master': 'arcadenexus_slicemaster_save',
      '2048': 'arcadenexus_harvest_save',
      'red-ball': 'arcadenexus_redball_save'
    };
    const key = map[gameId];
    if (!key) return null;
    const raw = getJSON(key, null);
    if (!raw || typeof raw !== 'object') return null;

    const out = {};
    if (typeof raw.coins === 'number') out.coins = raw.coins;
    else if (typeof raw.totalCoins === 'number') out.coins = raw.totalCoins;
    else if (typeof raw.cash === 'number') out.coins = raw.cash;

    if (typeof raw.level === 'number') out.stage = raw.level;
    else if (typeof raw.stage === 'number') out.stage = raw.stage;

    if (typeof raw.highScore === 'number') out.highScore = raw.highScore;
    else if (typeof raw.bestScore === 'number') out.highScore = raw.bestScore;
    return out;
  }

  function emitProgressUpdated(gameId, progress) {
    if (typeof window !== 'undefined' && typeof window.CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent('arcade:progress-updated', { detail: { gameId, progress } }));
    }
  }

  function getJSON(key, defaultValue = null) {
    try {
      const data = localStorage.getItem(key);
      return data ? JSON.parse(data) : defaultValue;
    } catch (e) {
      console.warn('LocalStorage access error:', e);
      return defaultValue;
    }
  }

  function setJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }
  }

  return {
    // Favorites
    getFavorites() {
      return getJSON(KEYS.FAVORITES, ['snake', '2048', 'flappy-bird']);
    },
    isFavorite(gameId) {
      const favs = this.getFavorites();
      return favs.includes(gameId);
    },
    toggleFavorite(gameId) {
      let favs = this.getFavorites();
      const index = favs.indexOf(gameId);
      let isAdded = false;
      if (index > -1) {
        favs.splice(index, 1);
      } else {
        favs.push(gameId);
        isAdded = true;
      }
      setJSON(KEYS.FAVORITES, favs);
      return { isFavorite: isAdded, totalFavorites: favs.length };
    },

    // Recently Played
    getRecentlyPlayed() {
      return getJSON(KEYS.RECENT, ['snake', 'tetris', 'space-invaders']);
    },
    recordPlay(gameId) {
      let recent = this.getRecentlyPlayed().filter(id => id !== gameId);
      recent.unshift(gameId);
      if (recent.length > 8) recent = recent.slice(0, 8);
      setJSON(KEYS.RECENT, recent);
    },

    // High Scores
    getHighScore(gameId) {
      const scores = getJSON(KEYS.SCORES, {});
      return scores[gameId] || 0;
    },
    saveHighScore(gameId, score) {
      const scores = getJSON(KEYS.SCORES, {});
      if (!scores[gameId] || score > scores[gameId]) {
        scores[gameId] = score;
        setJSON(KEYS.SCORES, scores);
        return true; // New record
      }
      return false;
    },

    // User Settings / Theme
    getTheme() {
      return localStorage.getItem(KEYS.THEME) || 'orange-sunrise';
    },
    setTheme(themeName) {
      try {
        localStorage.setItem(KEYS.THEME, themeName);
      } catch (e) {}
    },

    // Per-Game Separate Coins, Hearts, Stage & Win/Loss Progress
    getGameProgress(gameId) {
      const all = getJSON(KEYS.PROGRESS, {});
      const base = defaultGameProgress(gameId);
      const saved = (all && all[gameId]) ? { ...base, ...all[gameId] } : base;
      const legacy = readLegacyGameOverrides(gameId);
      if (legacy) {
        if (typeof legacy.coins === 'number' && legacy.coins > saved.coins) saved.coins = legacy.coins;
        if (typeof legacy.stage === 'number' && legacy.stage > saved.stage) saved.stage = legacy.stage;
        if (typeof legacy.highScore === 'number' && legacy.highScore > saved.highScore) saved.highScore = legacy.highScore;
      }
      const scores = getJSON(KEYS.SCORES, {});
      if (Number(scores[gameId]) > saved.highScore) saved.highScore = Number(scores[gameId]);
      return saved;
    },

    updateGameProgress(gameId, patch = {}) {
      const all = getJSON(KEYS.PROGRESS, {});
      const current = this.getGameProgress(gameId);
      const next = { ...current, ...patch, lastPlayedAt: Date.now() };
      if (typeof next.coins === 'number') next.coins = Math.max(0, Math.round(next.coins));
      if (typeof next.hearts === 'number') next.hearts = Math.max(0, Math.round(next.hearts));
      if (typeof next.stage === 'number') next.stage = Math.max(1, Math.round(next.stage));
      all[gameId] = next;
      setJSON(KEYS.PROGRESS, all);
      if (typeof next.highScore === 'number' && next.highScore > 0) {
        this.saveHighScore(gameId, next.highScore);
      }
      emitProgressUpdated(gameId, next);
      return next;
    },

    addGameCoins(gameId, amount) {
      const add = Math.max(0, Math.round(Number(amount) || 0));
      if (add <= 0) return this.getGameProgress(gameId);
      const cur = this.getGameProgress(gameId);
      return this.updateGameProgress(gameId, { coins: cur.coins + add });
    },

    spendGameCoins(gameId, cost) {
      const c = Math.max(0, Math.round(Number(cost) || 0));
      const cur = this.getGameProgress(gameId);
      if (cur.coins < c) return { ok: false, progress: cur };
      const next = this.updateGameProgress(gameId, { coins: cur.coins - c });
      return { ok: true, progress: next };
    },

    setGameHearts(gameId, hearts, maxHearts) {
      const cur = this.getGameProgress(gameId);
      return this.updateGameProgress(gameId, {
        hearts: Math.max(0, Math.round(Number(hearts) || 0)),
        maxHearts: maxHearts ? Math.max(1, Math.round(Number(maxHearts))) : cur.maxHearts
      });
    },

    recordWin(gameId, details = {}) {
      const cur = this.getGameProgress(gameId);
      const score = Number(details.score) || 0;
      const stage = Number(details.stage) || cur.stage;
      const coinsEarned = Math.max(0, Math.round(Number(details.coinsEarned) || 0));
      const nextStreak = cur.streak + 1;
      return this.updateGameProgress(gameId, {
        wins: cur.wins + 1,
        streak: nextStreak,
        bestStreak: Math.max(cur.bestStreak, nextStreak),
        coins: typeof details.absoluteCoins === 'number' ? details.absoluteCoins : cur.coins + coinsEarned,
        stage: Math.max(cur.stage, stage),
        highScore: Math.max(cur.highScore, score),
        hearts: typeof details.hearts === 'number' ? details.hearts : cur.hearts
      });
    },

    recordLoss(gameId, details = {}) {
      const cur = this.getGameProgress(gameId);
      const score = Number(details.score) || 0;
      const stage = Number(details.stage) || cur.stage;
      const coinsEarned = Math.max(0, Math.round(Number(details.coinsEarned) || 0));
      return this.updateGameProgress(gameId, {
        losses: cur.losses + 1,
        streak: 0,
        coins: typeof details.absoluteCoins === 'number' ? details.absoluteCoins : cur.coins + coinsEarned,
        stage: Math.max(cur.stage, stage),
        highScore: Math.max(cur.highScore, score),
        hearts: typeof details.hearts === 'number' ? details.hearts : cur.hearts
      });
    },

    getAllStatsSummary() {
      const catalog = (typeof window !== 'undefined' && Array.isArray(window.GAMES_DATA)) ? window.GAMES_DATA : [];
      let totalWins = 0;
      let totalLosses = 0;
      let totalCoins = 0;
      let gamesWithWins = 0;
      let bestStreakOverall = 0;

      const perGame = catalog.map((g) => {
        const p = this.getGameProgress(g.id);
        totalWins += p.wins;
        totalLosses += p.losses;
        totalCoins += p.coins;
        if (p.wins > 0) gamesWithWins += 1;
        if (p.bestStreak > bestStreakOverall) bestStreakOverall = p.bestStreak;
        return {
          id: g.id,
          title: g.title,
          category: g.category,
          accentColor: g.accentColor,
          ...p
        };
      });

      return {
        totalWins,
        totalLosses,
        totalPlays: totalWins + totalLosses,
        totalCoins,
        gamesWithWins,
        bestStreakOverall,
        perGame
      };
    }
  };
})();

if (typeof window !== 'undefined') {
  window.StorageModule = StorageModule;
}
