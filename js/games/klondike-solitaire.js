/* ==========================================================================
   Solitaire Ultimate — Complete Classic Klondike Solitaire
   Features:
   - Native Start Screen & 5-Theme Table + Matching Card Shop (150 coins each)
   - Viewport-locked compressed card stacking (zero scrolling / HUD stays visible)
   - Subtle -1% difficulty ease on solver deals & non-bricking initial openings
   - +10 coins per completed stage + automatic interstitial ad after every stage
   - 1 Free Hint per stage, then 30 coins or Rewarded Ad per additional hint
   - Draw 1 & Draw 3, Drag & Drop + Smart Click + Undo + Auto-Complete + Web Audio
   ========================================================================== */

(function () {
  'use strict';

  const SUITS = ['Spades', 'Hearts', 'Clubs', 'Diamonds'];
  const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];

  // Custom cohesive SVG card-back data URIs matched to Warm Sunset & Obsidian themes
  function makePatternBack(c1, c2, stroke, accent) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="140" height="190" viewBox="0 0 140 190">
      <rect width="140" height="190" rx="10" fill="#ffffff"/>
      <rect x="7" y="7" width="126" height="176" rx="7" fill="${c1}" stroke="${accent}" stroke-width="2.5"/>
      <rect x="13" y="13" width="114" height="164" rx="5" fill="${c2}" stroke="${stroke}" stroke-width="1.5" stroke-dasharray="4 3"/>
      <polygon points="70,36 102,95 70,154 38,95" fill="none" stroke="${accent}" stroke-width="2"/>
      <circle cx="70" cy="95" r="18" fill="${c1}" stroke="${accent}" stroke-width="2"/>
      <circle cx="70" cy="95" r="7" fill="${accent}"/>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  const CUSTOM_BACKS = {
    back_amber: makePatternBack('#9a3412', '#c2410c', '#fed7aa', '#fbbf24'),
    back_obsidian: makePatternBack('#0f172a', '#1e293b', '#64748b', '#94a3b8')
  };

  // Starter free table + 5 purchasable matching Table & Card sets (150 each)
  const TABLE_THEMES = {
    classic: {
      id: 'classic',
      name: 'الكلاسيكية الخضراء',
      cost: 0,
      starter: true,
      bg: 'radial-gradient(ellipse at 50% 35%, #166534 0%, #0f4c28 58%, #072c16 100%)',
      border: '#78350f',
      cardBg: '#ffffff',
      cardBorder: '#cbd5e1',
      cardAccent: '#16a34a',
      slotBg: 'rgba(0, 0, 0, 0.24)',
      backKey: 'back_green',
      previewDesc: 'طاولة خضراء كلاسيكية مع ورق تقليدي'
    },
    emerald_gold: {
      id: 'emerald_gold',
      name: 'الزمرد الذهبي الملكي',
      cost: 150,
      bg: 'radial-gradient(ellipse at 50% 30%, #0d7a47 0%, #065f46 56%, #022c22 100%)',
      border: '#d97706',
      cardBg: '#fffbeb',
      cardBorder: '#f59e0b',
      cardAccent: '#fbbf24',
      slotBg: 'rgba(217, 119, 6, 0.16)',
      backKey: 'back_green',
      previewDesc: 'مخمل زمردي وإطار ذهبي مع ورق عاجي مذهب'
    },
    sapphire_royal: {
      id: 'sapphire_royal',
      name: 'الياقوت الأزرق',
      cost: 150,
      bg: 'radial-gradient(ellipse at 50% 30%, #1d4ed8 0%, #1e3a8a 58%, #0f172a 100%)',
      border: '#38bdf8',
      cardBg: '#f0f9ff',
      cardBorder: '#38bdf8',
      cardAccent: '#38bdf8',
      slotBg: 'rgba(56, 189, 248, 0.15)',
      backKey: 'back_blue',
      previewDesc: 'طاولة زرقاء ملكية مع ورق بإطار سماوي'
    },
    crimson_ruby: {
      id: 'crimson_ruby',
      name: 'المخمل القرمزي',
      cost: 150,
      bg: 'radial-gradient(ellipse at 50% 30%, #b91c1c 0%, #7f1d1d 58%, #450a0a 100%)',
      border: '#f59e0b',
      cardBg: '#fff1f2',
      cardBorder: '#fb7185',
      cardAccent: '#fb7185',
      slotBg: 'rgba(251, 113, 133, 0.15)',
      backKey: 'back_red',
      previewDesc: 'مخمل عنابي دافئ مع ورق قرمزي متناسق'
    },
    amber_wood: {
      id: 'amber_wood',
      name: 'الغروب البرتقالي',
      cost: 150,
      bg: 'radial-gradient(ellipse at 50% 30%, #ea580c 0%, #9a3412 58%, #431407 100%)',
      border: '#fbbf24',
      cardBg: '#fff7ed',
      cardBorder: '#fb923c',
      cardAccent: '#fb923c',
      slotBg: 'rgba(251, 146, 60, 0.18)',
      backKey: 'back_amber',
      previewDesc: 'طاولة برتقالية دافئة وورق كهرماني منقوش'
    },
    obsidian_silver: {
      id: 'obsidian_silver',
      name: 'الأوبسيديان الفضي',
      cost: 150,
      bg: 'radial-gradient(ellipse at 50% 30%, #334155 0%, #1e293b 58%, #090d16 100%)',
      border: '#94a3b8',
      cardBg: '#f8fafc',
      cardBorder: '#94a3b8',
      cardAccent: '#cbd5e1',
      slotBg: 'rgba(148, 163, 184, 0.16)',
      backKey: 'back_obsidian',
      previewDesc: 'طاولة داكنة أنيقة مع ورق فضي ليلي'
    }
  };

  const SHOP_THEME_KEYS = ['emerald_gold', 'sapphire_royal', 'crimson_ruby', 'amber_wood', 'obsidian_silver'];

  function isRedSuit(suit) {
    return suit === 'Hearts' || suit === 'Diamonds';
  }

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function createShuffledDeck() {
    const deck = [];
    for (const suit of SUITS) {
      for (let rank = 0; rank < 13; rank++) {
        deck.push({ suit, rank, faceUp: false });
      }
    }
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function buildStateFromDeck(deck) {
    const tableau = Array.from({ length: 7 }, () => []);
    let cursor = 0;
    for (let c = 0; c < 7; c++) {
      for (let r = 0; r <= c; r++) {
        const card = { ...deck[cursor++] };
        card.faceUp = (r === c);
        tableau[c].push(card);
      }
    }
    const stock = deck.slice(cursor).map((c) => ({ ...c, faceUp: false }));
    return { tableau, stock, waste: [], foundations: [[], [], [], []] };
  }

  function isDealWinnableFast(deck, drawCount) {
    const st = buildStateFromDeck(deck);
    const seenStates = new Set();
    let totalInFound = 0;

    for (let step = 0; step < 260; step++) {
      if (totalInFound === 52) return true;
      let progressed = false;

      if (st.waste.length > 0) {
        const wc = st.waste[st.waste.length - 1];
        const fi = SUITS.indexOf(wc.suit);
        if (st.foundations[fi].length === wc.rank) {
          st.foundations[fi].push(st.waste.pop());
          totalInFound++;
          progressed = true;
          continue;
        }
      }
      for (let c = 0; c < 7; c++) {
        const col = st.tableau[c];
        if (col.length === 0) continue;
        const tc = col[col.length - 1];
        const fi = SUITS.indexOf(tc.suit);
        if (st.foundations[fi].length === tc.rank) {
          st.foundations[fi].push(col.pop());
          if (col.length > 0) col[col.length - 1].faceUp = true;
          totalInFound++;
          progressed = true;
          break;
        }
      }
      if (progressed) continue;

      for (let fc = 0; fc < 7 && !progressed; fc++) {
        const col = st.tableau[fc];
        const firstUp = col.findIndex((c) => c.faceUp);
        if (firstUp < 0) continue;
        const movingTop = col[firstUp];
        if (firstUp === 0 && movingTop.rank === 12) continue;

        for (let tc = 0; tc < 7; tc++) {
          if (fc === tc) continue;
          const tCol = st.tableau[tc];
          const canPlace = tCol.length === 0
            ? movingTop.rank === 12
            : (tCol[tCol.length - 1].rank === movingTop.rank + 1 &&
               isRedSuit(tCol[tCol.length - 1].suit) !== isRedSuit(movingTop.suit));
          if (canPlace && (firstUp > 0 || tCol.length > 0)) {
            const moved = col.splice(firstUp);
            tCol.push(...moved);
            if (col.length > 0) col[col.length - 1].faceUp = true;
            progressed = true;
            break;
          }
        }
      }
      if (progressed) continue;

      if (st.waste.length > 0) {
        const wc = st.waste[st.waste.length - 1];
        for (let tc = 0; tc < 7; tc++) {
          const tCol = st.tableau[tc];
          const canPlace = tCol.length === 0
            ? wc.rank === 12
            : (tCol[tCol.length - 1].rank === wc.rank + 1 &&
               isRedSuit(tCol[tCol.length - 1].suit) !== isRedSuit(wc.suit));
          if (canPlace) {
            tCol.push(st.waste.pop());
            progressed = true;
            break;
          }
        }
      }
      if (progressed) continue;

      const sig = `${st.stock.length}:${st.waste.length}:${totalInFound}:${st.tableau.map(x => x.length).join(',')}`;
      if (seenStates.has(sig) && st.stock.length === 0) break;
      seenStates.add(sig);

      if (st.stock.length > 0) {
        const n = Math.min(drawCount, st.stock.length);
        for (let i = 0; i < n; i++) {
          const c = st.stock.pop();
          c.faceUp = true;
          st.waste.push(c);
        }
      } else if (st.waste.length > 0) {
        while (st.waste.length > 0) {
          const c = st.waste.pop();
          c.faceUp = false;
          st.stock.push(c);
        }
      } else {
        break;
      }
    }
    return totalInFound === 52;
  }

  // Subtle ~1% ease: ensure deals avoid initial zero-move deadlocks and keep 1 low card accessible
  function easeDeckSlightly(deck) {
    const faceUpSpots = [0, 2, 5, 9, 14, 20, 27];
    const hasImmediateMove = faceUpSpots.some((i) => deck[i].rank === 0) ||
      faceUpSpots.some((a) => faceUpSpots.some((b) =>
        a !== b && deck[a].rank + 1 === deck[b].rank && isRedSuit(deck[a].suit) !== isRedSuit(deck[b].suit)
      ));

    if (!hasImmediateMove) {
      const aceIdx = deck.findIndex((c) => c.rank === 0);
      if (aceIdx >= 0 && !faceUpSpots.includes(aceIdx)) {
        const swapTarget = faceUpSpots[5]; // Col 6 face-up slot
        [deck[aceIdx], deck[swapTarget]] = [deck[swapTarget], deck[aceIdx]];
      }
    }
    return deck;
  }

  function generateWinnableDeck(drawCount) {
    // Slightly higher solver verification attempts (60 vs 45) + clean opening safety (~1% gentler)
    for (let attempt = 0; attempt < 60; attempt++) {
      const deck = createShuffledDeck();
      if (isDealWinnableFast(deck, drawCount)) return easeDeckSlightly(deck);
    }
    const deck = createShuffledDeck();
    const lowCards = [];
    for (let i = 0; i < deck.length; i++) {
      if (deck[i].rank <= 1) lowCards.push(i);
    }
    const faceUpSpots = [0, 2, 5, 9, 14, 20, 27, 29];
    lowCards.forEach((idx, k) => {
      const target = faceUpSpots[k % faceUpSpots.length];
      if (target < deck.length) {
        [deck[idx], deck[target]] = [deck[target], deck[idx]];
      }
    });
    return easeDeckSlightly(deck);
  }

  function createKlondikeSolitaireGame(container) {
    const gameId = 'connect-four';
    const STORAGE_KEY = 'arcadenexus_klondike_save';
    const STYLE_ID = 'klondike-ultimate-styles';

    let bestScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    let coins = 0;
    let stage = 1;
    let muted = false;
    let drawMode = 1;
    let winnableMode = true;
    let themeKey = 'classic';
    let unlockedThemes = ['classic'];

    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (typeof saved.bestScore === 'number') bestScore = Math.max(bestScore, saved.bestScore);
      if (typeof saved.coins === 'number') coins = Math.max(0, Math.round(saved.coins));
      if (typeof saved.level === 'number') stage = Math.max(1, Math.round(saved.level));
      if (typeof saved.muted === 'boolean') muted = saved.muted;
      if (saved.drawMode === 1 || saved.drawMode === 3) drawMode = saved.drawMode;
      if (typeof saved.winnableMode === 'boolean') winnableMode = saved.winnableMode;
      if (Array.isArray(saved.unlockedThemes)) {
        unlockedThemes = Array.from(new Set(['classic', ...saved.unlockedThemes.filter((k) => TABLE_THEMES[k])]));
      }
      if (saved.themeKey && TABLE_THEMES[saved.themeKey] && unlockedThemes.includes(saved.themeKey)) {
        themeKey = saved.themeKey;
      }
    } catch (_) {}

    if (window.StorageModule && typeof window.StorageModule.getGameProgress === 'function') {
      const prog = window.StorageModule.getGameProgress(gameId);
      coins = Math.max(coins, prog.coins || 0);
      stage = Math.max(stage, prog.stage || 1);
      bestScore = Math.max(bestScore, prog.highScore || 0);
    }

    function persistSave() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({
          bestScore,
          coins,
          level: stage,
          muted,
          drawMode,
          winnableMode,
          themeKey,
          unlockedThemes
        }));
      } catch (_) {}
      if (window.StorageModule && typeof window.StorageModule.updateGameProgress === 'function') {
        window.StorageModule.updateGameProgress(gameId, {
          coins,
          stage,
          highScore: bestScore
        });
      }
    }

    function refreshCoinsFromStorage() {
      if (window.StorageModule && typeof window.StorageModule.getGameProgress === 'function') {
        const p = window.StorageModule.getGameProgress(gameId);
        coins = p.coins;
      }
    }

    function trySpendCoins(cost) {
      if (coins < cost) return false;
      coins = Math.max(0, coins - cost);
      persistSave();
      refreshCoinsFromStorage();
      return true;
    }

    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = `
        #kld-viewport {
          display: flex;
          flex-direction: column;
          align-items: stretch;
          justify-content: flex-start;
          width: 100%;
          height: 100%;
          overflow: hidden;
          padding: 0;
          box-sizing: border-box;
        }
        .kld-screen, .kld-screen *, .kld-table, .kld-table * {
          box-sizing: border-box;
        }
        .kld-screen {
          width: 100%;
          height: 100%;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: space-between;
          padding: 16px 18px 22px;
          position: relative;
          overflow: hidden;
          color: #f8fafc;
          user-select: none;
        }
        .kld-start-top {
          width: 100%;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          gap: 10px;
          z-index: 2;
        }
        .kld-coin-pill {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 6px 14px;
          border-radius: 999px;
          background: rgba(15, 23, 42, 0.86);
          border: 1.5px solid rgba(251, 191, 36, 0.65);
          color: #fde047;
          font-size: 14px;
          font-weight: 800;
          box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
        }
        .kld-info-pill {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          padding: 6px 12px;
          border-radius: 999px;
          background: rgba(15, 23, 42, 0.78);
          border: 1px solid rgba(148, 163, 184, 0.38);
          color: #e2e8f0;
          font-size: 12px;
          font-weight: 700;
        }
        .kld-start-center {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 10px;
          z-index: 2;
        }
        .kld-fan-emblem {
          display: flex;
          align-items: center;
          justify-content: center;
          height: 78px;
          position: relative;
          margin-bottom: 4px;
        }
        .kld-emblem-card {
          width: 48px;
          height: 66px;
          border-radius: 7px;
          background: #ffffff;
          border: 2px solid #fbbf24;
          box-shadow: 0 8px 18px rgba(0, 0, 0, 0.45);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          font-weight: 900;
          font-size: 20px;
        }
        .kld-start-title {
          margin: 0;
          font-size: clamp(26px, 4.5vw, 38px);
          font-weight: 900;
          letter-spacing: 0.5px;
          background: linear-gradient(135deg, #fde047 0%, #fb923c 55%, #34d399 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          text-shadow: 0 4px 18px rgba(0, 0, 0, 0.25);
        }
        .kld-start-actions {
          width: 100%;
          max-width: 340px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          z-index: 2;
        }
        .kld-primary-cta {
          width: 100%;
          padding: 13px 20px;
          border: none;
          border-radius: 13px;
          font-size: 16px;
          font-weight: 900;
          color: #ffffff;
          background: linear-gradient(135deg, #16a34a 0%, #059669 100%);
          box-shadow: 0 6px 20px rgba(22, 163, 74, 0.42);
          cursor: pointer;
          transition: transform 0.14s ease;
        }
        .kld-primary-cta:hover { transform: translateY(-1px); }
        .kld-secondary-cta {
          width: 100%;
          padding: 11px 18px;
          border: 1.5px solid rgba(251, 146, 60, 0.72);
          border-radius: 13px;
          font-size: 14px;
          font-weight: 800;
          color: #ffedd5;
          background: linear-gradient(135deg, rgba(234, 88, 12, 0.34), rgba(15, 23, 42, 0.85));
          cursor: pointer;
          transition: transform 0.14s ease;
        }
        .kld-secondary-cta:hover { transform: translateY(-1px); }

        /* Theme & Card Shop Screen */
        .kld-shop-grid {
          width: 100%;
          max-width: 680px;
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(185px, 1fr));
          gap: 10px;
          overflow-y: auto;
          padding: 4px 2px;
          flex: 1;
          min-height: 0;
          align-content: start;
        }
        .kld-shop-item {
          background: rgba(15, 23, 42, 0.88);
          border: 1.5px solid rgba(148, 163, 184, 0.3);
          border-radius: 12px;
          padding: 10px;
          display: flex;
          flex-direction: column;
          gap: 8px;
          color: #f8fafc;
        }
        .kld-shop-item.equipped {
          border-color: #fde047;
          box-shadow: 0 0 0 2px rgba(253, 224, 71, 0.25);
        }
        .kld-theme-preview {
          height: 54px;
          border-radius: 8px;
          border: 2px solid transparent;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 6px;
        }
        .kld-mini-card {
          width: 26px;
          height: 36px;
          border-radius: 4px;
          border: 1.5px solid #cbd5e1;
          overflow: hidden;
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.45);
        }
        .kld-mini-card img { width: 100%; height: 100%; display: block; object-fit: fill; }

        /* Gameplay Table locked inside viewport (zero vertical overflow / zero scroll) */
        .kld-table {
          width: 100%;
          max-width: 980px;
          height: 100%;
          max-height: 100%;
          margin: 0 auto;
          padding: 8px 12px 10px;
          border-radius: 12px;
          border: 3px solid #78350f;
          box-shadow:
            inset 0 0 40px rgba(0, 0, 0, 0.45),
            inset 0 1px 0 rgba(255, 255, 255, 0.14);
          color: #f8fafc;
          user-select: none;
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
        }
        @media (max-width: 1024px), (hover: none) and (pointer: coarse) {
          .kld-table {
            max-width: 100%;
            border-radius: 0;
            border-left: none;
            border-right: none;
            padding: 6px 8px;
          }
        }
        .kld-toolbar {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
          margin-bottom: 8px;
          flex-shrink: 0;
          z-index: 4;
        }
        .kld-pill-group {
          display: flex;
          gap: 5px;
          flex-wrap: wrap;
          align-items: center;
        }
        .kld-btn {
          border: 1px solid rgba(255, 255, 255, 0.25);
          background: rgba(15, 23, 42, 0.65);
          color: #f8fafc;
          font-size: 11px;
          font-weight: 700;
          padding: 5px 9px;
          border-radius: 8px;
          cursor: pointer;
          transition: transform 0.12s ease, background 0.14s ease;
          white-space: nowrap;
        }
        .kld-btn:hover:not(:disabled) {
          background: rgba(30, 41, 59, 0.9);
          transform: translateY(-1px);
        }
        .kld-btn:disabled {
          opacity: 0.42;
          cursor: not-allowed;
        }
        .kld-btn.active {
          background: linear-gradient(180deg, #fde047 0%, #eab308 100%);
          color: #422006;
          border-color: #fef08a;
        }
        .kld-btn.autocomplete {
          background: linear-gradient(180deg, #34d399 0%, #059669 100%);
          color: #ffffff;
          border-color: #a7f3d0;
          animation: kldPulse 1.3s ease-in-out infinite;
        }
        @keyframes kldPulse {
          0%, 100% { box-shadow: 0 0 0 0 rgba(52, 211, 153, 0.55); }
          50% { box-shadow: 0 0 0 6px rgba(52, 211, 153, 0); }
        }

        /* Top Deck Row */
        .kld-top-row {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 8px;
          margin-bottom: 10px;
          align-items: start;
          flex-shrink: 0;
        }
        @media (max-width: 580px) {
          .kld-top-row { gap: 4px; margin-bottom: 6px; }
        }
        .kld-slot {
          position: relative;
          width: 100%;
          aspect-ratio: 140 / 190;
          max-height: 112px;
          border-radius: 7px;
          border: 2px dashed rgba(255, 255, 255, 0.3);
          background: var(--kld-slot-bg, rgba(0, 0, 0, 0.22));
          display: flex;
          align-items: center;
          justify-content: center;
          color: rgba(255, 255, 255, 0.42);
          font-size: 19px;
          font-weight: 800;
        }
        .kld-slot.stock-slot {
          cursor: pointer;
          border-style: solid;
          border-color: var(--kld-card-border, rgba(255, 255, 255, 0.25));
        }
        .kld-slot.drop-target {
          box-shadow: 0 0 0 2.5px #fde047, 0 0 14px rgba(253, 224, 71, 0.65);
          background: rgba(253, 224, 71, 0.14);
        }
        .kld-waste-fan {
          position: relative;
          width: 100%;
          aspect-ratio: 140 / 190;
          max-height: 112px;
          overflow: visible;
        }

        /* 7 Tableau Columns compressed inside remaining height */
        .kld-tableau {
          display: grid;
          grid-template-columns: repeat(7, minmax(0, 1fr));
          gap: 8px;
          flex: 1;
          min-height: 0;
          position: relative;
          overflow: hidden;
        }
        @media (max-width: 580px) {
          .kld-tableau { gap: 4px; }
        }
        .kld-col {
          position: relative;
          height: 100%;
          min-height: 0;
          border-radius: 7px;
        }
        .kld-col-empty {
          width: 100%;
          aspect-ratio: 140 / 190;
          max-height: 112px;
          border-radius: 7px;
          border: 2px dashed rgba(255, 255, 255, 0.24);
          background: var(--kld-slot-bg, rgba(0, 0, 0, 0.16));
          display: flex;
          align-items: center;
          justify-content: center;
          color: rgba(255, 255, 255, 0.28);
          font-weight: 800;
          font-size: 16px;
        }
        .kld-col.drop-target-empty .kld-col-empty {
          border-color: #fde047;
          background: rgba(253, 224, 71, 0.14);
          box-shadow: 0 0 12px rgba(253, 224, 71, 0.45);
        }
        .kld-col.drop-target .kld-card:last-child {
          box-shadow: 0 0 0 2.5px #fde047, 0 0 14px rgba(253, 224, 71, 0.72);
        }

        .kld-card {
          position: absolute;
          left: 0;
          top: 0;
          width: 100%;
          aspect-ratio: 140 / 190;
          max-height: 112px;
          border-radius: 7px;
          overflow: hidden;
          background: var(--kld-card-bg, #ffffff);
          border: 1.5px solid var(--kld-card-border, #cbd5e1);
          box-shadow: var(--kld-card-ring, 0 0 0 0 transparent), 0 2px 6px rgba(0, 0, 0, 0.46);
          touch-action: none;
          transition: transform 0.14s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.14s ease, opacity 0.14s ease;
        }
        .kld-card img {
          width: 100%;
          height: 100%;
          display: block;
          object-fit: fill;
          pointer-events: none;
        }
        .kld-card.playable { cursor: grab; }
        .kld-card.playable:hover {
          box-shadow: var(--kld-card-ring, 0 0 0 1px rgba(255,255,255,0.4)), 0 4px 12px rgba(0, 0, 0, 0.62);
        }
        .kld-card.flip-in { animation: kldFlipIn 0.24s ease-out; }
        @keyframes kldFlipIn {
          0% { transform: rotateY(90deg) scale(0.96); }
          100% { transform: rotateY(0deg) scale(1); }
        }
        .kld-card.shake { animation: kldShake 0.26s ease-in-out; }
        @keyframes kldShake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          50% { transform: translateX(5px); }
          75% { transform: translateX(-4px); }
        }
        .kld-card.hint-glow {
          box-shadow: 0 0 0 3px #38bdf8, 0 0 16px rgba(56, 189, 248, 0.9);
        }
        .kld-card.dimmed { opacity: 0.22; }

        .kld-drag-layer {
          position: fixed;
          z-index: 9999;
          pointer-events: none;
          transform: scale(1.04);
          filter: drop-shadow(0 14px 20px rgba(0, 0, 0, 0.55));
        }

        /* Hint Prompt / Modal Overlay */
        .kld-modal-overlay {
          position: absolute;
          inset: 0;
          background: rgba(9, 13, 22, 0.84);
          backdrop-filter: blur(4px);
          z-index: 30;
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 16px;
        }
        .kld-modal-card {
          width: 100%;
          max-width: 340px;
          background: linear-gradient(165deg, #0f172a, #1e293b);
          border: 1.5px solid rgba(251, 146, 60, 0.55);
          border-radius: 16px;
          padding: 20px;
          color: #f8fafc;
          text-align: center;
          display: flex;
          flex-direction: column;
          gap: 12px;
          box-shadow: 0 18px 40px rgba(0, 0, 0, 0.6);
        }
        .kld-victory-canvas {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          z-index: 28;
          pointer-events: none;
        }
      `;
      document.head.appendChild(style);
    }

    // Web Audio API Sound Effects
    let audioCtx = null;
    let noiseBuf = null;
    function getAudio() {
      if (muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      if (!noiseBuf && audioCtx) {
        const len = Math.floor(audioCtx.sampleRate * 0.16);
        noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      }
      return audioCtx;
    }

    function playSfx(type, rankArg = 0) {
      if (muted) return;
      const ac = getAudio();
      if (!ac) return;
      const now = ac.currentTime;

      const paperSnap = (freq, dur, vol) => {
        if (!noiseBuf) return;
        const src = ac.createBufferSource();
        src.buffer = noiseBuf;
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(freq, now);
        bp.Q.value = 1.6;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(vol, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        src.connect(bp).connect(g).connect(ac.destination);
        src.start(now);
        src.stop(now + dur + 0.01);
      };

      if (type === 'slide') {
        paperSnap(1450, 0.055, 0.12);
      } else if (type === 'flip') {
        paperSnap(2100, 0.045, 0.09);
      } else if (type === 'invalid') {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(170, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.075);
        g.gain.setValueAtTime(0.1, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
        osc.connect(g).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.09);
      } else if (type === 'foundation') {
        const base = 523.25 * Math.pow(1.05946, rankArg);
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(base, now);
        osc.frequency.exponentialRampToValueAtTime(base * 1.25, now + 0.12);
        g.gain.setValueAtTime(0.085, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
        osc.connect(g).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.23);
      } else if (type === 'win') {
        [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, idx) => {
          const t = now + idx * 0.08;
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.09, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
          osc.connect(g).connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.35);
        });
      }
    }

    container.innerHTML = `
      <div class="active-game-container">
        <div class="game-hud-bar" id="kld-hud-bar" style="display:none;flex-wrap:wrap;gap:6px;">
          <div class="hud-item"><span class="hud-label">GAME</span><span class="hud-val title-val">🃏 Solitaire Ultimate</span></div>
          <div class="hud-item"><span class="hud-label">STAGE</span><span class="hud-val text-cyan" id="kld-stage">${stage}</span></div>
          <div class="hud-item"><span class="hud-label">COINS</span><span class="hud-val text-amber" id="kld-coins">🪙 ${coins}</span></div>
          <div class="hud-item"><span class="hud-label">MOVES</span><span class="hud-val" id="kld-moves">0</span></div>
          <div class="hud-item"><span class="hud-label">TIME</span><span class="hud-val" id="kld-time">00:00</span></div>
          <div class="hud-item"><span class="hud-label">SCORE</span><span class="hud-val text-amber" id="kld-score">0</span></div>
          <div class="hud-item" style="display:flex;gap:6px;align-items:center;">
            <button class="hud-restart-btn" id="kld-mute" title="Toggle Sound">${muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" id="kld-home-btn" title="Main Menu">🏠</button>
            <button class="hud-restart-btn" id="kld-restart" title="New Deal">↻ New</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="kld-viewport"></div>
      </div>
    `;

    const hudBarEl = container.querySelector('#kld-hud-bar');
    const viewport = container.querySelector('#kld-viewport');
    const stageEl = container.querySelector('#kld-stage');
    const coinsEl = container.querySelector('#kld-coins');
    const movesEl = container.querySelector('#kld-moves');
    const timeEl = container.querySelector('#kld-time');
    const scoreEl = container.querySelector('#kld-score');
    const muteBtn = container.querySelector('#kld-mute');
    const homeBtn = container.querySelector('#kld-home-btn');
    const restartBtn = container.querySelector('#kld-restart');

    // Screen & Game State
    let screen = 'start'; // 'start' | 'shop' | 'play'
    let shopReturnTo = 'start'; // 'start' | 'play'
    let shopNotice = '';

    let tableau = Array.from({ length: 7 }, () => []);
    let stock = [];
    let waste = [];
    let foundations = [[], [], [], []];
    let score = 0;
    let moves = 0;
    let recyclePasses = 0;
    let elapsedSec = 0;
    let timerStarted = false;
    let timerId = 0;
    let hintsUsedThisStage = 0;
    let hintModalOpen = false;
    let hintModalStatus = '';

    let undoStack = [];
    let hintMove = null;
    let flippedKey = null;
    let shakeKey = null;
    let autoCompleting = false;
    let autoTimer = 0;
    let isWon = false;
    let victoryAnimId = 0;
    let dragState = null;

    function getActiveTheme() {
      return TABLE_THEMES[themeKey] || TABLE_THEMES.classic;
    }

    function getBackSrc(backKey) {
      if (CUSTOM_BACKS[backKey]) return CUSTOM_BACKS[backKey];
      return (window.SPIDER_CARDS && window.SPIDER_CARDS[backKey]) || '';
    }

    function getCardImgSrc(card) {
      const th = getActiveTheme();
      if (!card.faceUp) return getBackSrc(th.backKey);
      return (window.SPIDER_CARDS && window.SPIDER_CARDS[`${card.suit}_${RANKS[card.rank]}`]) || '';
    }

    function stopTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = 0;
      }
    }

    function ensureTimerRunning() {
      if (timerStarted || isWon || screen !== 'play') return;
      timerStarted = true;
      timerId = setInterval(() => {
        if (isWon || screen !== 'play') return;
        elapsedSec += 1;
        if (timeEl) timeEl.textContent = formatTime(elapsedSec);
      }, 1000);
    }

    function dealStageBoard() {
      stopTimer();
      if (autoTimer) { clearTimeout(autoTimer); autoTimer = 0; }
      if (victoryAnimId) { cancelAnimationFrame(victoryAnimId); victoryAnimId = 0; }

      const deck = winnableMode ? generateWinnableDeck(drawMode) : easeDeckSlightly(createShuffledDeck());
      const built = buildStateFromDeck(deck);
      tableau = built.tableau;
      stock = built.stock;
      waste = [];
      foundations = [[], [], [], []];
      score = 0;
      moves = 0;
      recyclePasses = 0;
      elapsedSec = 0;
      timerStarted = false;
      hintsUsedThisStage = 0;
      hintModalOpen = false;
      hintModalStatus = '';
      undoStack = [];
      hintMove = null;
      flippedKey = null;
      shakeKey = null;
      autoCompleting = false;
      isWon = false;

      if (timeEl) timeEl.textContent = '00:00';
      render();
    }

    function startNewGame() {
      screen = 'play';
      dealStageBoard();
    }

    function cloneState() {
      return {
        tableau: tableau.map((col) => col.map((c) => ({ ...c }))),
        stock: stock.map((c) => ({ ...c })),
        waste: waste.map((c) => ({ ...c })),
        foundations: foundations.map((f) => f.map((c) => ({ ...c }))),
        score,
        moves,
        recyclePasses
      };
    }

    function pushUndo() {
      undoStack.push(cloneState());
      if (undoStack.length > 120) undoStack.shift();
    }

    function doUndo() {
      getAudio();
      if (screen !== 'play' || undoStack.length === 0 || isWon || autoCompleting) return;
      const prev = undoStack.pop();
      tableau = prev.tableau;
      stock = prev.stock;
      waste = prev.waste;
      foundations = prev.foundations;
      score = prev.score;
      moves = prev.moves;
      recyclePasses = prev.recyclePasses;
      hintMove = null;
      flippedKey = null;
      playSfx('slide');
      render();
    }

    function canPlaceOnFoundation(card, fIdx) {
      const pile = foundations[fIdx];
      if (pile.length === 0) return card.rank === 0;
      const top = pile[pile.length - 1];
      return top.suit === card.suit && card.rank === top.rank + 1;
    }

    function findTargetFoundation(card) {
      for (let f = 0; f < 4; f++) {
        if (canPlaceOnFoundation(card, f)) return f;
      }
      return -1;
    }

    function canPlaceOnTableau(card, colIdx) {
      const col = tableau[colIdx];
      if (col.length === 0) return card.rank === 12;
      const top = col[col.length - 1];
      return top.faceUp && top.rank === card.rank + 1 && isRedSuit(top.suit) !== isRedSuit(card.suit);
    }

    function isAutoCompleteReady() {
      if (isWon || autoCompleting || screen !== 'play') return false;
      if (stock.length > 0 || waste.length > 0) return false;
      return tableau.every((col) => col.every((c) => c.faceUp));
    }

    function checkWin() {
      const total = foundations.reduce((sum, f) => sum + f.length, 0);
      if (total === 52 && !isWon) {
        isWon = true;
        autoCompleting = false;
        hintModalOpen = false;
        stopTimer();

        const timeBonus = Math.max(0, Math.round(700000 / Math.max(30, elapsedSec)) / 100);
        score = Math.round(score + timeBonus);
        if (score > bestScore) bestScore = score;
        stage += 1;

        // Award +10 coins after every completed stage
        if (window.StorageModule && typeof window.StorageModule.recordWin === 'function') {
          const p = window.StorageModule.recordWin(gameId, { score, stage, coinsEarned: 10 });
          coins = p.coins;
        } else {
          coins += 10;
        }
        persistSave();
        playSfx('win');

        const finishWin = () => {
          render();
          startVictoryCascade();
        };

        // Automatic Interstitial Ad after every completed stage
        if (window.ArcadeAds && typeof window.ArcadeAds.showInterstitial === 'function') {
          window.ArcadeAds.showInterstitial({
            gameId,
            placement: 'solitaire_stage_complete',
            onClose: finishWin
          });
        } else {
          finishWin();
        }
        return true;
      }
      return false;
    }

    function drawFromStock() {
      getAudio();
      if (screen !== 'play' || isWon || autoCompleting) return;
      ensureTimerRunning();

      if (stock.length === 0 && waste.length === 0) {
        playSfx('invalid');
        return;
      }

      pushUndo();
      hintMove = null;
      flippedKey = null;

      if (stock.length > 0) {
        const count = Math.min(drawMode, stock.length);
        for (let i = 0; i < count; i++) {
          const card = stock.pop();
          card.faceUp = true;
          waste.push(card);
        }
        moves += 1;
        playSfx('flip');
      } else {
        while (waste.length > 0) {
          const card = waste.pop();
          card.faceUp = false;
          stock.push(card);
        }
        recyclePasses += 1;
        // 1% gentler Draw 1 penalty (after 4 passes instead of 3)
        if (drawMode === 1 && recyclePasses > 4) {
          score = Math.max(0, score - 100);
        }
        moves += 1;
        playSfx('slide');
      }
      render();
    }

    function moveCards(source, target) {
      if (screen !== 'play' || isWon || autoCompleting) return false;
      ensureTimerRunning();

      let movingCards = [];
      if (source.zone === 'waste') {
        if (waste.length === 0) return false;
        movingCards = [waste[waste.length - 1]];
      } else if (source.zone === 'foundation') {
        const fPile = foundations[source.col];
        if (!fPile || fPile.length === 0) return false;
        movingCards = [fPile[fPile.length - 1]];
      } else if (source.zone === 'tableau') {
        const col = tableau[source.col];
        if (!col || source.idx < 0 || source.idx >= col.length) return false;
        if (!col[source.idx].faceUp) return false;
        movingCards = col.slice(source.idx);
      }

      if (movingCards.length === 0) return false;
      const lead = movingCards[0];

      if (target.zone === 'foundation') {
        if (movingCards.length !== 1) return false;
        if (!canPlaceOnFoundation(lead, target.col)) return false;
      } else if (target.zone === 'tableau') {
        if (source.zone === 'tableau' && source.col === target.col) return false;
        if (!canPlaceOnTableau(lead, target.col)) return false;
      } else {
        return false;
      }

      pushUndo();
      hintMove = null;
      flippedKey = null;

      if (source.zone === 'waste') {
        waste.pop();
      } else if (source.zone === 'foundation') {
        foundations[source.col].pop();
      } else if (source.zone === 'tableau') {
        const srcCol = tableau[source.col];
        srcCol.splice(source.idx);
        if (srcCol.length > 0 && !srcCol[srcCol.length - 1].faceUp) {
          srcCol[srcCol.length - 1].faceUp = true;
          score += 5;
          flippedKey = `t:${source.col}:${srcCol.length - 1}`;
          setTimeout(() => playSfx('flip'), 55);
        }
      }

      if (target.zone === 'foundation') {
        foundations[target.col].push(lead);
        score += 10;
        playSfx('foundation', lead.rank);
      } else {
        tableau[target.col].push(...movingCards);
        if (source.zone === 'waste') score += 5;
        else if (source.zone === 'foundation') score = Math.max(0, score - 15);
        playSfx('slide');
      }

      moves += 1;
      if (score > bestScore) {
        bestScore = score;
        if (window.StorageModule && typeof window.StorageModule.saveHighScore === 'function') {
          window.StorageModule.saveHighScore(gameId, bestScore);
        }
      }

      if (!checkWin()) {
        render();
      }
      return true;
    }

    function smartTapCard(source, preferFoundationOnly = false) {
      getAudio();
      if (screen !== 'play' || isWon || autoCompleting) return;

      let card = null;
      let isSingleTop = false;
      if (source.zone === 'waste' && waste.length > 0) {
        card = waste[waste.length - 1];
        isSingleTop = true;
      } else if (source.zone === 'tableau') {
        const col = tableau[source.col];
        if (!col || !col[source.idx] || !col[source.idx].faceUp) return;
        card = col[source.idx];
        isSingleTop = (source.idx === col.length - 1);
      } else if (source.zone === 'foundation') {
        const f = foundations[source.col];
        if (!f || f.length === 0) return;
        card = f[f.length - 1];
      }
      if (!card) return;

      if (isSingleTop && source.zone !== 'foundation') {
        const fIdx = findTargetFoundation(card);
        if (fIdx >= 0) {
          moveCards(source, { zone: 'foundation', col: fIdx });
          return;
        }
      }

      if (preferFoundationOnly) {
        triggerInvalidShake(source);
        return;
      }

      let emptyFallback = -1;
      for (let c = 0; c < 7; c++) {
        if (source.zone === 'tableau' && source.col === c) continue;
        if (canPlaceOnTableau(card, c)) {
          if (tableau[c].length > 0) {
            moveCards(source, { zone: 'tableau', col: c });
            return;
          } else if (emptyFallback === -1) {
            if (!(source.zone === 'tableau' && source.idx === 0)) {
              emptyFallback = c;
            }
          }
        }
      }
      if (emptyFallback >= 0) {
        moveCards(source, { zone: 'tableau', col: emptyFallback });
        return;
      }

      triggerInvalidShake(source);
    }

    function triggerInvalidShake(source) {
      playSfx('invalid');
      shakeKey = source.zone === 'waste' ? 'waste' : `${source.zone}:${source.col}:${source.idx}`;
      render();
      setTimeout(() => {
        shakeKey = null;
        const shaken = viewport.querySelector('.kld-card.shake');
        if (shaken) shaken.classList.remove('shake');
      }, 280);
    }

    function runAutoComplete() {
      getAudio();
      if (!isAutoCompleteReady()) return;
      autoCompleting = true;
      hintMove = null;
      render();

      const step = () => {
        if (isWon || screen !== 'play') return;
        let movedOne = false;
        let bestChoice = null;
        for (let c = 0; c < 7; c++) {
          const col = tableau[c];
          if (col.length === 0) continue;
          const card = col[col.length - 1];
          const fIdx = findTargetFoundation(card);
          if (fIdx >= 0 && (!bestChoice || card.rank < bestChoice.rank)) {
            bestChoice = { col: c, fIdx, rank: card.rank };
          }
        }
        if (bestChoice) {
          const card = tableau[bestChoice.col].pop();
          foundations[bestChoice.fIdx].push(card);
          score += 10;
          moves += 1;
          playSfx('foundation', card.rank);
          movedOne = true;
        }
        if (!checkWin() && movedOne) {
          render();
          autoTimer = setTimeout(step, 75);
        }
      };
      step();
    }

    function computeAvailableHint() {
      if (waste.length > 0) {
        const wc = waste[waste.length - 1];
        const fi = findTargetFoundation(wc);
        if (fi >= 0) return { src: 'waste', dst: `found:${fi}` };
      }
      for (let c = 0; c < 7; c++) {
        const col = tableau[c];
        if (col.length === 0) continue;
        const tc = col[col.length - 1];
        const fi = findTargetFoundation(tc);
        if (fi >= 0) return { src: `tab:${c}:${col.length - 1}`, dst: `found:${fi}` };
      }
      for (let fc = 0; fc < 7; fc++) {
        const col = tableau[fc];
        const firstUp = col.findIndex((c) => c.faceUp);
        if (firstUp < 0) continue;
        const lead = col[firstUp];
        if (firstUp === 0 && lead.rank === 12) continue;
        for (let tc = 0; tc < 7; tc++) {
          if (fc === tc) continue;
          if (canPlaceOnTableau(lead, tc) && (firstUp > 0 || tableau[tc].length > 0)) {
            return { src: `tab:${fc}:${firstUp}`, dst: `tabcol:${tc}` };
          }
        }
      }
      if (waste.length > 0) {
        const wc = waste[waste.length - 1];
        for (let tc = 0; tc < 7; tc++) {
          if (canPlaceOnTableau(wc, tc)) return { src: 'waste', dst: `tabcol:${tc}` };
        }
      }
      if (stock.length > 0 || waste.length > 0) return { src: 'stock', dst: 'stock' };
      return null;
    }

    function handleHintRequest() {
      getAudio();
      if (screen !== 'play' || isWon || autoCompleting) return;
      const available = computeAvailableHint();
      if (!available) {
        playSfx('invalid');
        return;
      }

      // First hint in every stage is FREE; subsequent hints cost 30 coins or Rewarded Ad
      if (hintsUsedThisStage === 0) {
        hintsUsedThisStage += 1;
        hintMove = available;
        playSfx('slide');
        render();
      } else {
        hintModalOpen = true;
        hintModalStatus = '';
        render();
      }
    }

    // Victory Bouncing Cards Cascade
    function startVictoryCascade() {
      const vc = viewport.querySelector('#kld-victory-canvas');
      if (!vc) return;
      const rect = vc.getBoundingClientRect();
      const cw = Math.max(320, Math.round(rect.width));
      const ch = Math.max(240, Math.round(rect.height));
      vc.width = cw;
      vc.height = ch;
      const vctx = vc.getContext('2d');

      const cardPool = [];
      for (let r = 12; r >= 0; r--) {
        for (let s = 0; s < 4; s++) {
          const img = new Image();
          img.src = getCardImgSrc({ suit: SUITS[s], rank: r, faceUp: true });
          cardPool.push({ img, fIdx: s });
        }
      }

      let poolIdx = 0;
      let activeCard = null;
      let spawnCooldown = 0;

      const spawnNext = () => {
        if (poolIdx >= cardPool.length) poolIdx = 0;
        const item = cardPool[poolIdx++];
        const startX = cw * (0.45 + item.fIdx * 0.13);
        activeCard = {
          img: item.img,
          x: Math.min(cw - 75, startX),
          y: 20,
          vx: (Math.random() < 0.5 ? -1 : 1) * (130 + Math.random() * 140),
          vy: -40 - Math.random() * 80
        };
      };

      spawnNext();
      let prev = performance.now();

      const step = (now) => {
        if (!isWon || screen !== 'play') return;
        const dt = Math.min((now - prev) / 1000, 0.04);
        prev = now;

        if (activeCard) {
          activeCard.vy += 880 * dt;
          activeCard.x += activeCard.vx * dt;
          activeCard.y += activeCard.vy * dt;

          const cardW = 60;
          const cardH = 82;
          if (activeCard.y + cardH >= ch) {
            activeCard.y = ch - cardH;
            activeCard.vy = -Math.abs(activeCard.vy) * 0.82;
          }
          if (activeCard.img.complete) {
            vctx.drawImage(activeCard.img, activeCard.x, activeCard.y, cardW, cardH);
          }
          if (activeCard.x < -cardW || activeCard.x > cw + 10) {
            spawnNext();
          }
        }
        spawnCooldown += dt;
        if (spawnCooldown > 1.6) {
          spawnCooldown = 0;
          spawnNext();
        }
        victoryAnimId = requestAnimationFrame(step);
      };
      victoryAnimId = requestAnimationFrame(step);
    }

    // Dynamically compress cards within each column so stacked cards NEVER push the board or hide top controls
    function layoutTableauColumns() {
      if (screen !== 'play') return;
      const tabEl = viewport.querySelector('#kld-tableau');
      if (!tabEl) return;

      const availH = Math.max(160, tabEl.clientHeight || (viewport.clientHeight - 175) || 260);
      const cols = tabEl.querySelectorAll('.kld-col');

      cols.forEach((colEl, colIdx) => {
        const col = tableau[colIdx];
        if (!col || col.length === 0) return;
        const colW = colEl.clientWidth || 72;
        const cardH = Math.min(112, Math.round(colW * (190 / 140)));

        let downCount = 0;
        let upCount = 0;
        for (let i = 0; i < col.length; i++) {
          if (col[i].faceUp) upCount++;
          else downCount++;
        }
        const upGaps = Math.max(0, upCount - (col[col.length - 1].faceUp ? 1 : 0));
        const downGaps = col[col.length - 1].faceUp ? downCount : Math.max(0, downCount - 1);

        let downStep = 9;
        let upStep = 23;
        const usableH = Math.max(cardH + 12, availH - 4);
        const neededH = downGaps * downStep + upGaps * upStep + cardH;

        if (neededH > usableH) {
          const slack = Math.max(0, usableH - cardH);
          // Compress face-down cards tightly first (down to 3px), then compress face-up steps cleanly
          downStep = downGaps > 0 ? Math.max(3, Math.min(8, Math.floor((slack * 0.2) / downGaps))) : 0;
          const remainingForUp = Math.max(0, slack - downGaps * downStep);
          upStep = upGaps > 0 ? Math.max(7, Math.floor(remainingForUp / upGaps)) : 0;
          // Final hard clamp if 18+ cards exist on ultra-short screens
          const checkH = downGaps * downStep + upGaps * upStep;
          if (checkH > slack && downGaps + upGaps > 0) {
            const scale = slack / checkH;
            downStep = Math.max(2, Math.floor(downStep * scale));
            upStep = Math.max(6, Math.floor(upStep * scale));
          }
        }

        const cardEls = colEl.querySelectorAll('.kld-card');
        let topPx = 0;
        cardEls.forEach((cEl, idx) => {
          cEl.style.top = `${topPx}px`;
          const c = col[idx];
          if (c) topPx += c.faceUp ? upStep : downStep;
        });
      });

      // Also keep Draw 3 waste horizontal fan compact so it never overflows adjacent columns
      const wasteEl = viewport.querySelector('#kld-waste');
      if (wasteEl) {
        const wW = wasteEl.clientWidth || 72;
        const stepX = Math.min(14, Math.max(6, Math.round(wW * 0.16)));
        wasteEl.querySelectorAll('.kld-card').forEach((el, idx) => {
          el.style.left = `${idx * stepX}px`;
        });
      }
    }

    function syncHud() {
      if (hudBarEl) hudBarEl.style.display = screen === 'play' ? 'flex' : 'none';
      if (stageEl) stageEl.textContent = String(stage);
      if (coinsEl) coinsEl.textContent = `🪙 ${coins}`;
      if (movesEl) movesEl.textContent = String(moves);
      if (scoreEl) scoreEl.textContent = String(score);
      if (muteBtn) muteBtn.textContent = muted ? '🔇' : '🔊';
    }

    function renderStartScreen() {
      const th = getActiveTheme();
      viewport.innerHTML = `
        <div class="kld-screen" id="kld-start-screen" dir="rtl" style="background:${th.bg};">
          <div class="kld-start-top" dir="ltr">
            <div class="kld-info-pill" dir="rtl">
              <span>المرحلة: <strong style="color:#67e8f9;">${stage}</strong></span>
              <span>•</span>
              <span>أعلى سكور: <strong style="color:#fbbf24;">${bestScore}</strong></span>
            </div>
            <div class="kld-coin-pill" id="kld-start-coins">
              <span>🪙</span>
              <span>${coins}</span>
            </div>
          </div>

          <div class="kld-start-center">
            <div class="kld-fan-emblem">
              <div class="kld-emblem-card" style="transform:rotate(-14deg) translateX(10px);color:#ef4444;">A♥</div>
              <div class="kld-emblem-card" style="transform:translateY(-5px);z-index:2;color:#0f172a;">K♠</div>
              <div class="kld-emblem-card" style="transform:rotate(14deg) translateX(-10px);color:#ef4444;">Q♦</div>
            </div>
            <h1 class="kld-start-title" dir="ltr">Solitaire Ultimate</h1>
            <p style="margin:0;font-size:12px;color:#e2e8f0;max-width:340px;">
              طاولتك الحالية: <strong style="color:#fde047;">${th.name}</strong> • ربح كل مرحلة +10 🪙
            </p>
          </div>

          <div class="kld-start-actions">
            <button type="button" class="kld-primary-cta" id="kld-start-play">▶ ابدأ اللعب</button>
            <button type="button" class="kld-secondary-cta" id="kld-open-shop">🎨 اختيار رسومات اللعبة (5 أشكال)</button>
          </div>
        </div>
      `;

      viewport.querySelector('#kld-start-play').onclick = startNewGame;
      viewport.querySelector('#kld-open-shop').onclick = () => {
        shopReturnTo = 'start';
        shopNotice = '';
        screen = 'shop';
        render();
      };
    }

    function renderShopScreen() {
      const activeTh = getActiveTheme();
      const classicEquipped = themeKey === 'classic';
      viewport.innerHTML = `
        <div class="kld-screen" id="kld-shop-screen" dir="rtl" style="background:linear-gradient(160deg,#0f172a,#1e293b);gap:10px;padding:12px 14px;">
          <div class="kld-start-top" dir="ltr" style="align-items:center;">
            <button type="button" class="kld-btn" id="kld-shop-back" dir="rtl" style="padding:7px 14px;font-size:12px;">← رجوع</button>
            <strong style="font-size:16px;color:#fde047;" dir="rtl">🎨 اختيار رسومات الطاولة والورق</strong>
            <div class="kld-coin-pill" id="kld-shop-coins">
              <span>🪙</span>
              <span>${coins}</span>
            </div>
          </div>

          ${shopNotice ? `<div style="font-size:12px;font-weight:700;color:#fca5a5;background:rgba(127,29,29,0.45);padding:5px 12px;border-radius:8px;">${shopNotice}</div>` : ''}

          <div class="kld-shop-grid">
            ${SHOP_THEME_KEYS.map((key) => {
              const t = TABLE_THEMES[key];
              const isUnlocked = unlockedThemes.includes(key);
              const isEquipped = themeKey === key;
              const backImg = getBackSrc(t.backKey);
              const aceImg = (window.SPIDER_CARDS && window.SPIDER_CARDS.Hearts_A) || '';
              const canAfford = coins >= t.cost;
              return `
                <div class="kld-shop-item ${isEquipped ? 'equipped' : ''}" data-shop-theme="${key}">
                  <div class="kld-theme-preview" style="background:${t.bg};border-color:${t.border};">
                    <div class="kld-mini-card" style="background:${t.cardBg};border-color:${t.cardBorder};">
                      <img src="${backImg}" alt="Back">
                    </div>
                    <div class="kld-mini-card" style="background:${t.cardBg};border-color:${t.cardBorder};">
                      <img src="${aceImg}" alt="Face">
                    </div>
                  </div>
                  <div style="font-size:13px;font-weight:800;color:#f8fafc;">${t.name}</div>
                  <div style="font-size:11px;color:#94a3b8;line-height:1.35;flex:1;">${t.previewDesc}</div>
                  <button type="button" class="kld-btn ${isEquipped ? 'active' : ''}" data-action-theme="${key}"
                    style="width:100%;padding:7px 10px;${!isUnlocked ? (canAfford ? 'background:linear-gradient(135deg,#f59e0b,#d97706);color:#0f172a;border:none;' : 'opacity:0.65;') : ''}">
                    ${isEquipped ? '✓ مفعّلة حالياً' : (isUnlocked ? 'تفعيل الشكل' : `🛒 شراء (${t.cost}$ / 🪙)`)}
                  </button>
                </div>
              `;
            }).join('')}
          </div>

          <div style="width:100%;display:flex;justify-content:center;gap:10px;flex-shrink:0;">
            <button type="button" class="kld-btn ${classicEquipped ? 'active' : ''}" id="kld-equip-classic">
              ${classicEquipped ? '✓ الطاولة الكلاسيكية مفعّلة (مجانية)' : 'العودة للطاولة الكلاسيكية (مجانية)'}
            </button>
          </div>
        </div>
      `;

      viewport.querySelector('#kld-shop-back').onclick = () => {
        screen = shopReturnTo;
        render();
      };

      viewport.querySelector('#kld-equip-classic').onclick = () => {
        themeKey = 'classic';
        shopNotice = '';
        persistSave();
        playSfx('slide');
        render();
      };

      viewport.querySelectorAll('[data-action-theme]').forEach((btn) => {
        btn.onclick = () => {
          const key = btn.dataset.actionTheme;
          const t = TABLE_THEMES[key];
          if (!t) return;
          if (unlockedThemes.includes(key)) {
            themeKey = key;
            shopNotice = '';
            persistSave();
            playSfx('slide');
            render();
            return;
          }
          if (coins >= t.cost && trySpendCoins(t.cost)) {
            unlockedThemes.push(key);
            themeKey = key;
            shopNotice = '';
            persistSave();
            playSfx('foundation', 7);
            render();
          } else {
            shopNotice = `رصيدك الحالي ${coins} 🪙 — تحتاج إلى ${t.cost} 🪙 لفتح "${t.name}"`;
            playSfx('invalid');
            render();
          }
        };
      });
    }

    function render() {
      syncHud();
      if (screen === 'start') {
        renderStartScreen();
        return;
      }
      if (screen === 'shop') {
        renderShopScreen();
        return;
      }

      const th = getActiveTheme();
      const backSrc = getBackSrc(th.backKey);
      const autoReady = isAutoCompleteReady();
      const visibleWasteCount = drawMode === 3 ? Math.min(3, waste.length) : Math.min(1, waste.length);
      const visibleWaste = waste.slice(waste.length - visibleWasteCount);
      const hintLabel = hintsUsedThisStage === 0 ? '💡 تلميح (مجاني)' : '💡 تلميح (30 🪙 / 🎬)';

      viewport.innerHTML = `
        <div class="kld-table" style="background:${th.bg};border-color:${th.border};--kld-card-bg:${th.cardBg};--kld-card-border:${th.cardBorder};--kld-card-ring:${th.cardRing || '0 0 0 0 transparent'};--kld-slot-bg:${th.slotBg};">
          <div class="kld-toolbar">
            <div class="kld-pill-group">
              <button type="button" class="kld-btn ${drawMode === 1 ? 'active' : ''}" id="kld-d1">Draw 1</button>
              <button type="button" class="kld-btn ${drawMode === 3 ? 'active' : ''}" id="kld-d3">Draw 3</button>
              <button type="button" class="kld-btn" id="kld-deal-type" title="Toggle Deal Type">
                ${winnableMode ? '✨ Winnable' : '🎲 Random'}
              </button>
              ${autoReady ? `<button type="button" class="kld-btn autocomplete" id="kld-auto">⚡ Auto-Complete</button>` : ''}
            </div>
            <div class="kld-pill-group">
              <button type="button" class="kld-btn" id="kld-undo" ${undoStack.length === 0 || isWon || autoCompleting ? 'disabled' : ''}>↩ تراجع</button>
              <button type="button" class="kld-btn" id="kld-hint" ${isWon || autoCompleting ? 'disabled' : ''}>${hintLabel}</button>
              <button type="button" class="kld-btn" id="kld-open-shop-in">🎨 الأشكال</button>
            </div>
          </div>

          <div class="kld-top-row">
            <div class="kld-slot stock-slot ${hintMove && hintMove.src === 'stock' ? 'drop-target' : ''}" id="kld-stock" title="${stock.length ? 'Draw Card(s)' : 'Recycle Waste'}">
              ${stock.length > 0
                ? `<div class="kld-card playable"><img src="${backSrc}" alt="Stock"></div>`
                : `<span style="font-size:22px;">↻</span>`}
            </div>

            <div class="kld-waste-fan" id="kld-waste">
              ${visibleWaste.length === 0 ? `<div class="kld-slot" style="opacity:0.45;"></div>` : ''}
            </div>

            <div></div>

            ${[0, 1, 2, 3].map((fIdx) => {
              const pile = foundations[fIdx];
              const isHintDst = hintMove && hintMove.dst === `found:${fIdx}`;
              return `
                <div class="kld-slot ${isHintDst ? 'drop-target' : ''}" data-found="${fIdx}">
                  ${pile.length === 0 ? 'A' : ''}
                </div>
              `;
            }).join('')}
          </div>

          <div class="kld-tableau" id="kld-tableau"></div>

          ${hintModalOpen ? `
            <div class="kld-modal-overlay" id="kld-hint-modal">
              <div class="kld-modal-card" dir="rtl">
                <h3 style="margin:0;font-size:18px;color:#fde047;">💡 تلميح إضافي</h3>
                <p style="margin:0;font-size:13px;color:#cbd5e1;">
                  لقد استخدمت التلميح المجاني لهذه المرحلة. اختر طريقة فتح التلميح التالي:
                </p>
                <div style="display:flex;flex-direction:column;gap:8px;">
                  <button type="button" class="kld-btn active" id="kld-hint-buy" ${coins >= 30 ? '' : 'disabled'} style="padding:10px 14px;font-size:13px;">
                    🪙 استخدام 30 عملة (رصيدك: ${coins})
                  </button>
                  <button type="button" class="kld-btn" id="kld-hint-ad" style="padding:10px 14px;font-size:13px;background:linear-gradient(135deg,#0284c7,#0ea5e9);color:#ffffff;border:none;">
                    🎬 شاهد إعلاناً للتلميح مجاناً
                  </button>
                  <button type="button" class="kld-btn" id="kld-hint-cancel" style="padding:8px 12px;">إلغاء</button>
                </div>
                <div id="kld-hint-ad-status" style="display:${hintModalStatus ? 'block' : 'none'};font-size:11px;color:#fca5a5;">${hintModalStatus}</div>
              </div>
            </div>
          ` : ''}

          ${isWon ? `
            <canvas class="kld-victory-canvas" id="kld-victory-canvas"></canvas>
            <div class="kld-modal-overlay" style="background:rgba(6,14,10,0.68);">
              <div class="kld-modal-card" dir="rtl" style="border-color:rgba(253,224,71,0.75);">
                <div style="font-size:36px;">🏆🃏</div>
                <h3 style="margin:0;font-size:21px;color:#fde047;">تم إنهاء المرحلة!</h3>
                <div style="font-size:14px;font-weight:800;color:#4ade80;">+10 قطع نقدية 🪙 (رصيدك: ${coins})</div>
                <p style="margin:0;font-size:12px;color:#cbd5e1;">
                  السكور: <strong style="color:#38bdf8;">${score}</strong> •
                  الحركات: <strong>${moves}</strong> •
                  الوقت: <strong>${formatTime(elapsedSec)}</strong>
                </p>
                <div style="font-size:12px;color:#fbbf24;">أعلى سكور: ${bestScore}</div>
                <button type="button" class="kld-primary-cta" id="kld-play-again" style="font-size:14px;padding:10px 18px;">
                  ▶ المرحلة التالية (${stage})
                </button>
              </div>
            </div>
          ` : ''}
        </div>
      `;

      // Toolbar events
      viewport.querySelector('#kld-d1').onclick = () => {
        if (drawMode !== 1) { drawMode = 1; persistSave(); dealStageBoard(); }
      };
      viewport.querySelector('#kld-d3').onclick = () => {
        if (drawMode !== 3) { drawMode = 3; persistSave(); dealStageBoard(); }
      };
      viewport.querySelector('#kld-deal-type').onclick = () => {
        winnableMode = !winnableMode;
        persistSave();
        dealStageBoard();
      };
      const autoBtn = viewport.querySelector('#kld-auto');
      if (autoBtn) autoBtn.onclick = runAutoComplete;
      viewport.querySelector('#kld-undo').onclick = doUndo;
      viewport.querySelector('#kld-hint').onclick = handleHintRequest;
      viewport.querySelector('#kld-open-shop-in').onclick = () => {
        shopReturnTo = 'play';
        shopNotice = '';
        screen = 'shop';
        render();
      };

      if (hintModalOpen) {
        const buyBtn = viewport.querySelector('#kld-hint-buy');
        const adBtn = viewport.querySelector('#kld-hint-ad');
        const cancelBtn = viewport.querySelector('#kld-hint-cancel');
        const statusEl = viewport.querySelector('#kld-hint-ad-status');

        if (buyBtn) {
          buyBtn.onclick = () => {
            if (!trySpendCoins(30)) return;
            const avail = computeAvailableHint();
            hintModalOpen = false;
            hintModalStatus = '';
            if (avail) {
              hintsUsedThisStage += 1;
              hintMove = avail;
              playSfx('slide');
            }
            render();
          };
        }
        if (adBtn) {
          adBtn.onclick = () => {
            const onUnavail = () => {
              hintModalStatus = 'بانتظار ربط مزوّد الإعلانات (Ad SDK Hook Ready)';
              if (statusEl) { statusEl.textContent = hintModalStatus; statusEl.style.display = 'block'; }
            };
            if (!window.ArcadeAds) return onUnavail();
            window.ArcadeAds.showRewarded({
              gameId,
              placement: 'solitaire_extra_hint',
              rewardType: 'hint',
              amount: 1,
              onReward: () => {
                const avail = computeAvailableHint();
                hintModalOpen = false;
                hintModalStatus = '';
                if (avail) {
                  hintsUsedThisStage += 1;
                  hintMove = avail;
                  playSfx('slide');
                }
                render();
              },
              onUnavailable: onUnavail
            });
          };
        }
        if (cancelBtn) {
          cancelBtn.onclick = () => {
            hintModalOpen = false;
            hintModalStatus = '';
            render();
          };
        }
      }

      if (isWon) {
        const pa = viewport.querySelector('#kld-play-again');
        if (pa) pa.onclick = dealStageBoard;
      }

      const stockEl = viewport.querySelector('#kld-stock');
      if (stockEl) stockEl.onclick = drawFromStock;

      const wasteEl = viewport.querySelector('#kld-waste');
      visibleWaste.forEach((card, idx) => {
        const isTop = idx === visibleWaste.length - 1;
        const cEl = document.createElement('div');
        cEl.className = 'kld-card' + (isTop ? ' playable' : '');
        if (isTop && hintMove && hintMove.src === 'waste') cEl.classList.add('hint-glow');
        if (isTop && shakeKey === 'waste') cEl.classList.add('shake');
        cEl.style.left = `${idx * 12}px`;
        cEl.style.zIndex = String(idx + 2);
        const img = document.createElement('img');
        img.src = getCardImgSrc(card);
        img.alt = `${RANKS[card.rank]} of ${card.suit}`;
        cEl.appendChild(img);
        if (isTop) {
          cEl.onpointerdown = (e) => onCardPointerDown(e, { zone: 'waste', col: 0, idx: waste.length - 1 }, cEl);
          cEl.ondblclick = () => smartTapCard({ zone: 'waste', col: 0, idx: waste.length - 1 }, true);
        }
        wasteEl.appendChild(cEl);
      });

      viewport.querySelectorAll('[data-found]').forEach((fSlot) => {
        const fIdx = Number(fSlot.dataset.found);
        const pile = foundations[fIdx];
        if (pile.length > 0) {
          const topCard = pile[pile.length - 1];
          const cEl = document.createElement('div');
          cEl.className = 'kld-card playable';
          const img = document.createElement('img');
          img.src = getCardImgSrc(topCard);
          img.alt = `${RANKS[topCard.rank]} of ${topCard.suit}`;
          cEl.appendChild(img);
          cEl.onpointerdown = (e) => onCardPointerDown(e, { zone: 'foundation', col: fIdx, idx: pile.length - 1 }, cEl);
          fSlot.appendChild(cEl);
        }
      });

      const tabEl = viewport.querySelector('#kld-tableau');
      tableau.forEach((col, colIdx) => {
        const colEl = document.createElement('div');
        colEl.className = 'kld-col';
        colEl.dataset.tabcol = String(colIdx);
        if (hintMove && hintMove.dst === `tabcol:${colIdx}`) {
          colEl.classList.add(col.length === 0 ? 'drop-target-empty' : 'drop-target');
        }

        const emptyBox = document.createElement('div');
        emptyBox.className = 'kld-col-empty';
        emptyBox.textContent = 'K';
        colEl.appendChild(emptyBox);

        col.forEach((card, cardIdx) => {
          const cEl = document.createElement('div');
          cEl.className = 'kld-card' + (card.faceUp ? ' playable' : '');
          const key = `t:${colIdx}:${cardIdx}`;
          if (flippedKey === key) cEl.classList.add('flip-in');
          if (shakeKey === `tableau:${colIdx}:${cardIdx}`) cEl.classList.add('shake');
          if (hintMove && hintMove.src === `tab:${colIdx}:${cardIdx}`) cEl.classList.add('hint-glow');

          cEl.style.top = '0px';
          cEl.style.zIndex = String(cardIdx + 1);
          cEl.dataset.col = String(colIdx);
          cEl.dataset.idx = String(cardIdx);

          const img = document.createElement('img');
          img.src = getCardImgSrc(card);
          img.alt = card.faceUp ? `${RANKS[card.rank]} of ${card.suit}` : 'Card Back';
          cEl.appendChild(img);

          if (card.faceUp) {
            cEl.onpointerdown = (e) => onCardPointerDown(e, { zone: 'tableau', col: colIdx, idx: cardIdx }, cEl);
            if (cardIdx === col.length - 1) {
              cEl.ondblclick = () => smartTapCard({ zone: 'tableau', col: colIdx, idx: cardIdx }, true);
            }
          }
          colEl.appendChild(cEl);
        });

        tabEl.appendChild(colEl);
      });

      layoutTableauColumns();
    }

    // Recompute compressed column spacing dynamically whenever viewport resizes
    let resizeObs = null;
    if (typeof ResizeObserver === 'function') {
      resizeObs = new ResizeObserver(() => layoutTableauColumns());
      resizeObs.observe(viewport);
    }
    function onWindowResize() {
      layoutTableauColumns();
    }
    window.addEventListener('resize', onWindowResize);

    // Pointer Drag & Drop
    function onCardPointerDown(e, source, cardEl) {
      if (screen !== 'play' || isWon || autoCompleting || e.button > 0) return;
      e.preventDefault();
      getAudio();

      const rect = cardEl.getBoundingClientRect();
      dragState = {
        source,
        startX: e.clientX,
        startY: e.clientY,
        offsetX: e.clientX - rect.left,
        offsetY: e.clientY - rect.top,
        cardW: rect.width,
        dragging: false,
        ghostEl: null
      };

      window.addEventListener('pointermove', onWindowPointerMove);
      window.addEventListener('pointerup', onWindowPointerUp);
    }

    function createDragGhost(source, cardW) {
      const th = getActiveTheme();
      const ghost = document.createElement('div');
      ghost.className = 'kld-drag-layer';
      ghost.style.width = `${cardW}px`;
      ghost.style.setProperty('--kld-card-bg', th.cardBg);
      ghost.style.setProperty('--kld-card-border', th.cardBorder);

      let cards = [];
      if (source.zone === 'waste') cards = [waste[waste.length - 1]];
      else if (source.zone === 'foundation') cards = [foundations[source.col][foundations[source.col].length - 1]];
      else cards = tableau[source.col].slice(source.idx);

      cards.forEach((c, i) => {
        const el = document.createElement('div');
        el.className = 'kld-card';
        el.style.top = `${i * 20}px`;
        const img = document.createElement('img');
        img.src = getCardImgSrc(c);
        el.appendChild(img);
        ghost.appendChild(el);
      });
      document.body.appendChild(ghost);
      return ghost;
    }

    function findDropTargetAt(clientX, clientY, leadCard, isSingle) {
      if (isSingle) {
        const fEls = viewport.querySelectorAll('[data-found]');
        for (const el of fEls) {
          const r = el.getBoundingClientRect();
          if (clientX >= r.left - 8 && clientX <= r.right + 8 && clientY >= r.top - 8 && clientY <= r.bottom + 8) {
            const fIdx = Number(el.dataset.found);
            if (canPlaceOnFoundation(leadCard, fIdx)) return { zone: 'foundation', col: fIdx, el };
          }
        }
      }
      const cols = viewport.querySelectorAll('[data-tabcol]');
      for (const el of cols) {
        const r = el.getBoundingClientRect();
        if (clientX >= r.left - 6 && clientX <= r.right + 6 && clientY >= r.top - 10 && clientY <= r.bottom + 24) {
          const cIdx = Number(el.dataset.tabcol);
          if (canPlaceOnTableau(leadCard, cIdx)) return { zone: 'tableau', col: cIdx, el };
        }
      }
      return null;
    }

    function onWindowPointerMove(e) {
      if (!dragState) return;
      const dist = Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY);
      const src = dragState.source;
      const lead = src.zone === 'waste'
        ? waste[waste.length - 1]
        : src.zone === 'foundation'
          ? foundations[src.col][foundations[src.col].length - 1]
          : tableau[src.col][src.idx];

      if (!dragState.dragging && dist > 6) {
        dragState.dragging = true;
        playSfx('slide');
        dragState.ghostEl = createDragGhost(src, dragState.cardW);
        if (src.zone === 'tableau') {
          const colEl = viewport.querySelector(`[data-tabcol="${src.col}"]`);
          if (colEl) {
            colEl.querySelectorAll('.kld-card').forEach((el) => {
              if (Number(el.dataset.idx) >= src.idx) el.classList.add('dimmed');
            });
          }
        }
      }

      if (dragState.dragging && dragState.ghostEl && lead) {
        dragState.ghostEl.style.left = `${e.clientX - dragState.offsetX}px`;
        dragState.ghostEl.style.top = `${e.clientY - dragState.offsetY}px`;

        viewport.querySelectorAll('.drop-target, .drop-target-empty').forEach((el) => {
          el.classList.remove('drop-target', 'drop-target-empty');
        });

        const isSingle = src.zone !== 'tableau' || src.idx === tableau[src.col].length - 1;
        const target = findDropTargetAt(e.clientX, e.clientY, lead, isSingle);
        if (target) {
          if (target.zone === 'foundation') {
            target.el.classList.add('drop-target');
          } else {
            target.el.classList.add(tableau[target.col].length === 0 ? 'drop-target-empty' : 'drop-target');
          }
        }
      }
    }

    function onWindowPointerUp(e) {
      window.removeEventListener('pointermove', onWindowPointerMove);
      window.removeEventListener('pointerup', onWindowPointerUp);
      if (!dragState) return;

      const ds = dragState;
      dragState = null;
      if (ds.ghostEl) ds.ghostEl.remove();

      const src = ds.source;
      const lead = src.zone === 'waste'
        ? waste[waste.length - 1]
        : src.zone === 'foundation'
          ? foundations[src.col][foundations[src.col].length - 1]
          : tableau[src.col][src.idx];

      if (ds.dragging && lead) {
        const isSingle = src.zone !== 'tableau' || src.idx === tableau[src.col].length - 1;
        const target = findDropTargetAt(e.clientX, e.clientY, lead, isSingle);
        if (target && moveCards(src, target)) return;
        triggerInvalidShake(src);
        return;
      }

      smartTapCard(src, false);
    }

    if (muteBtn) {
      muteBtn.onclick = () => {
        muteBtn.blur();
        muted = !muted;
        muteBtn.textContent = muted ? '🔇' : '🔊';
        persistSave();
      };
    }

    if (homeBtn) {
      homeBtn.onclick = () => {
        homeBtn.blur();
        stopTimer();
        if (autoTimer) { clearTimeout(autoTimer); autoTimer = 0; }
        if (victoryAnimId) { cancelAnimationFrame(victoryAnimId); victoryAnimId = 0; }
        screen = 'start';
        render();
      };
    }

    if (restartBtn) {
      restartBtn.onclick = () => {
        restartBtn.blur();
        getAudio();
        playSfx('flip');
        dealStageBoard();
      };
    }

    function handleKey(k) {
      if (screen !== 'play') return;
      const key = String(k || '').toLowerCase();
      if (key === 'z' || key === 'u') doUndo();
      else if (key === 'h') handleHintRequest();
      else if (key === ' ' || key === 'd') drawFromStock();
    }

    // Start directly on the clean Solitaire Start Screen
    render();

    return {
      handleKey,
      destroy: () => {
        stopTimer();
        if (autoTimer) clearTimeout(autoTimer);
        if (victoryAnimId) cancelAnimationFrame(victoryAnimId);
        if (resizeObs) resizeObs.disconnect();
        window.removeEventListener('resize', onWindowResize);
        window.removeEventListener('pointermove', onWindowPointerMove);
        window.removeEventListener('pointerup', onWindowPointerUp);
        if (audioCtx && typeof audioCtx.close === 'function') {
          audioCtx.close().catch(() => {});
          audioCtx = null;
        }
      },
      _debug: {
        getState: () => ({
          screen,
          coins,
          stage,
          score,
          bestScore,
          hintsUsedThisStage,
          hintModalOpen,
          hintMove,
          themeKey,
          unlockedThemes: unlockedThemes.slice(),
          isWon,
          shopThemeCount: SHOP_THEME_KEYS.length,
          shopCosts: SHOP_THEME_KEYS.map((k) => TABLE_THEMES[k].cost),
          tableauCounts: tableau.map((c) => c.length)
        }),
        stackColumnForCompressionTest: (colIdx = 0) => {
          // 5 face-down + 13 face-up cards (18 total stacked!) to test compression & no viewport shift
          const col = [];
          for (let i = 0; i < 5; i++) col.push({ suit: 'Clubs', rank: i, faceUp: false });
          for (let r = 12; r >= 0; r--) col.push({ suit: r % 2 === 0 ? 'Spades' : 'Hearts', rank: r, faceUp: true });
          tableau[colIdx] = col;
          render();
        },
        forceWinStage: () => {
          foundations = SUITS.map((s) => RANKS.map((_, r) => ({ suit: s, rank: r, faceUp: true })));
          tableau = Array.from({ length: 7 }, () => []);
          stock = [];
          waste = [];
          checkWin();
        },
        giveCoins: (n) => {
          coins += n;
          persistSave();
          render();
        }
      }
    };
  }

  window.KlondikeSolitaireGame = {
    create: createKlondikeSolitaireGame
  };
})();
