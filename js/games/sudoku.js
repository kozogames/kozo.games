/* ==========================================================================
   Classic Sudoku — Pure 9×9 Logic Puzzle
   Features:
   - Unique-solution 9×9 Sudoku generator across Easy, Medium & Hard difficulties
   - Clean classic paper board with 3×3 thick borders, peer & same-digit highlights
   - Pencil Marks / Notes mode (auto-clears peer notes on placement)
   - On-screen 1–9 keypad + full keyboard (Arrows, 1–9, Backspace, N, Z, H)
   - Undo stack, Smart Hint, Mistakes tracker (0/3), Timer (MM:SS) & Best records
   - Crisp Web Audio API tactile tap, error buzz, & win chime + Mute toggle
   ========================================================================== */

(function () {
  'use strict';

  const DIFFICULTIES = {
    easy:   { key: 'easy',   label: 'Easy',   removeCount: 36, mult: 1 },
    medium: { key: 'medium', label: 'Medium', removeCount: 45, mult: 1.5 },
    hard:   { key: 'hard',   label: 'Hard',   removeCount: 52, mult: 2.2 }
  };

  function formatTime(sec) {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  // Generate a complete valid 9×9 Sudoku grid via randomized backtracking
  function generateSolvedGrid() {
    const grid = Array.from({ length: 9 }, () => Array(9).fill(0));
    const rowMask = Array(9).fill(0);
    const colMask = Array(9).fill(0);
    const boxMask = Array(9).fill(0);

    function fill(pos) {
      if (pos === 81) return true;
      const r = Math.floor(pos / 9);
      const c = pos % 9;
      const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      const digits = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9]);

      for (const d of digits) {
        const bit = 1 << d;
        if ((rowMask[r] & bit) || (colMask[c] & bit) || (boxMask[b] & bit)) continue;
        grid[r][c] = d;
        rowMask[r] |= bit;
        colMask[c] |= bit;
        boxMask[b] |= bit;
        if (fill(pos + 1)) return true;
        grid[r][c] = 0;
        rowMask[r] &= ~bit;
        colMask[c] &= ~bit;
        boxMask[b] &= ~bit;
      }
      return false;
    }

    fill(0);
    return grid;
  }

  // Fast solver counting up to `limit` solutions (verifies unique puzzle solution)
  function countSolutions(puzzle, limit = 2) {
    const g = puzzle.map((row) => row.slice());
    const rowMask = Array(9).fill(0);
    const colMask = Array(9).fill(0);
    const boxMask = Array(9).fill(0);
    const empties = [];

    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        const v = g[r][c];
        if (v > 0) {
          const bit = 1 << v;
          const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
          rowMask[r] |= bit;
          colMask[c] |= bit;
          boxMask[b] |= bit;
        } else {
          empties.push([r, c]);
        }
      }
    }

    let solutions = 0;

    function search(idx) {
      if (solutions >= limit) return;
      if (idx === empties.length) {
        solutions += 1;
        return;
      }
      // MRV heuristic: pick cell with fewest valid candidates ahead
      let bestIdx = idx;
      let bestCount = 10;
      for (let k = idx; k < empties.length; k++) {
        const [r, c] = empties[k];
        const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
        const used = rowMask[r] | colMask[c] | boxMask[b];
        let avail = 0;
        for (let d = 1; d <= 9; d++) if (!(used & (1 << d))) avail++;
        if (avail < bestCount) {
          bestCount = avail;
          bestIdx = k;
          if (avail <= 1) break;
        }
      }
      if (bestCount === 0) return;
      [empties[idx], empties[bestIdx]] = [empties[bestIdx], empties[idx]];

      const [r, c] = empties[idx];
      const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
      const used = rowMask[r] | colMask[c] | boxMask[b];

      for (let d = 1; d <= 9; d++) {
        const bit = 1 << d;
        if (used & bit) continue;
        rowMask[r] |= bit;
        colMask[c] |= bit;
        boxMask[b] |= bit;
        search(idx + 1);
        rowMask[r] &= ~bit;
        colMask[c] &= ~bit;
        boxMask[b] &= ~bit;
        if (solutions >= limit) break;
      }
      [empties[idx], empties[bestIdx]] = [empties[bestIdx], empties[idx]];
    }

    search(0);
    return solutions;
  }

  function generateSudokuPuzzle(diffKey) {
    const diff = DIFFICULTIES[diffKey] || DIFFICULTIES.easy;
    const solution = generateSolvedGrid();
    const puzzle = solution.map((r) => r.slice());

    const positions = shuffle(Array.from({ length: 81 }, (_, i) => i));
    let removed = 0;

    for (let i = 0; i < positions.length && removed < diff.removeCount; i++) {
      const pos = positions[i];
      const r = Math.floor(pos / 9);
      const c = pos % 9;
      const backup = puzzle[r][c];
      puzzle[r][c] = 0;

      // Enforce unique solution
      if (countSolutions(puzzle, 2) !== 1) {
        puzzle[r][c] = backup;
      } else {
        removed++;
      }
    }

    return { puzzle, solution };
  }

  function createSudokuGame(container) {
    const gameId = 'minesweeper'; // Preserves catalog slot #11 cleanly
    const STORAGE_KEY = 'arcadenexus_sudoku_save';
    const STYLE_ID = 'classic-sudoku-styles';

    let bestScore = window.StorageModule ? window.StorageModule.getHighScore(gameId) : 0;
    let bestTimes = {};
    let muted = false;
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (typeof saved.bestScore === 'number') bestScore = Math.max(bestScore, saved.bestScore);
      if (saved.bestTimes && typeof saved.bestTimes === 'object') bestTimes = saved.bestTimes;
      if (typeof saved.muted === 'boolean') muted = saved.muted;
    } catch (_) {}

    function persistSave() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ bestScore, bestTimes, muted }));
      } catch (_) {}
    }

    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = `
        .sdk-wrap {
          width: 100%;
          max-width: 640px;
          height: 100%;
          max-height: 100%;
          margin: 0 auto;
          padding: 4px;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 8px;
          user-select: none;
          position: relative;
          overflow-y: auto;
        }
        .sdk-top-controls {
          width: 100%;
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 6px;
        }
        .sdk-pills {
          display: flex;
          gap: 5px;
        }
        .sdk-pill {
          border: 1px solid rgba(148, 163, 184, 0.35);
          background: rgba(15, 23, 42, 0.75);
          color: #cbd5e1;
          font-size: 11px;
          font-weight: 700;
          padding: 5px 11px;
          border-radius: 999px;
          cursor: pointer;
        }
        .sdk-pill.active {
          background: #2563eb;
          color: #ffffff;
          border-color: #60a5fa;
        }
        .sdk-tools {
          display: flex;
          gap: 5px;
        }
        .sdk-tool-btn {
          border: 1px solid rgba(148, 163, 184, 0.35);
          background: rgba(15, 23, 42, 0.75);
          color: #f1f5f9;
          font-size: 11px;
          font-weight: 700;
          padding: 5px 10px;
          border-radius: 8px;
          cursor: pointer;
        }
        .sdk-tool-btn.active {
          background: #f59e0b;
          color: #1e293b;
          border-color: #fde047;
        }
        .sdk-tool-btn:disabled {
          opacity: 0.4;
          cursor: not-allowed;
        }

        /* Classic Crisp 9×9 Paper Board */
        .sdk-board {
          display: grid;
          grid-template-columns: repeat(9, minmax(0, 1fr));
          width: min(100%, 540px, 56dvh);
          max-width: 100%;
          aspect-ratio: 1 / 1;
          background: #ffffff;
          border: 3px solid #1e293b;
          border-radius: 8px;
          overflow: hidden;
          box-shadow: 0 12px 28px rgba(0, 0, 0, 0.42);
        }
        .sdk-cell {
          position: relative;
          border: none;
          border-right: 1px solid #cbd5e1;
          border-bottom: 1px solid #cbd5e1;
          background: #ffffff;
          padding: 0;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          font-family: system-ui, -apple-system, sans-serif;
          font-size: clamp(14px, 3.2vmin, 26px);
          font-weight: 700;
          color: #2563eb;
          transition: background-color 0.1s ease;
        }
        .sdk-cell.box-right { border-right: 2.5px solid #1e293b; }
        .sdk-cell.box-bottom { border-bottom: 2.5px solid #1e293b; }
        .sdk-cell.no-right { border-right: none; }
        .sdk-cell.no-bottom { border-bottom: none; }

        .sdk-cell.given {
          color: #0f172a;
          font-weight: 800;
          background: #f8fafc;
        }
        .sdk-cell.peer {
          background: #eff6ff;
        }
        .sdk-cell.same-num {
          background: #fef08a;
        }
        .sdk-cell.selected {
          background: #bfdbfe;
          box-shadow: inset 0 0 0 2px #2563eb;
        }
        .sdk-cell.error {
          background: #fee2e2 !important;
          color: #dc2626 !important;
        }
        .sdk-cell.hinted {
          animation: sdkHintFlash 0.6s ease;
        }
        @keyframes sdkHintFlash {
          0%, 100% { background: #ffffff; }
          50% { background: #bbf7d0; }
        }

        /* 3×3 Pencil Notes Grid */
        .sdk-notes {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          grid-template-rows: repeat(3, 1fr);
          width: 100%;
          height: 100%;
          padding: 2px;
          pointer-events: none;
        }
        .sdk-note-n {
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 9px;
          font-weight: 700;
          color: #64748b;
          line-height: 1;
        }

        /* Number Keypad */
        .sdk-keypad {
          width: min(100%, 540px, 56dvh);
          max-width: 100%;
          display: grid;
          grid-template-columns: repeat(10, minmax(0, 1fr));
          gap: 5px;
        }
        .sdk-num-btn {
          height: 40px;
          border-radius: 8px;
          border: 1px solid rgba(148, 163, 184, 0.35);
          background: #ffffff;
          color: #0f172a;
          font-size: 16px;
          font-weight: 800;
          cursor: pointer;
          box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
          transition: transform 0.1s ease, background 0.12s ease;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          line-height: 1;
        }
        .sdk-num-btn:hover:not(:disabled) {
          background: #eff6ff;
          transform: translateY(-1px);
        }
        .sdk-num-btn.completed {
          opacity: 0.34;
        }
        .sdk-num-btn.erase {
          background: #fee2e2;
          color: #b91c1c;
          font-size: 14px;
        }

        .sdk-modal {
          position: absolute;
          inset: 0;
          background: rgba(15, 23, 42, 0.86);
          backdrop-filter: blur(4px);
          border-radius: 10px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 10px;
          text-align: center;
          padding: 20px;
          color: #f8fafc;
          z-index: 15;
        }
        .sdk-modal-btn {
          border: none;
          border-radius: 9px;
          padding: 9px 20px;
          font-size: 14px;
          font-weight: 800;
          cursor: pointer;
          background: #2563eb;
          color: #ffffff;
        }
      `;
      document.head.appendChild(style);
    }

    // Web Audio Synthesizer
    let audioCtx = null;
    function getAudio() {
      if (muted) return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!audioCtx) audioCtx = new AudioCtx();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    }

    function playSfx(type) {
      if (muted) return;
      const ac = getAudio();
      if (!ac) return;
      const now = ac.currentTime;

      if (type === 'tap') {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(340, now + 0.04);
        g.gain.setValueAtTime(0.06, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
        osc.connect(g).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === 'note') {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(760, now);
        g.gain.setValueAtTime(0.035, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
        osc.connect(g).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.035);
      } else if (type === 'error') {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(95, now + 0.14);
        g.gain.setValueAtTime(0.075, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.15);
        osc.connect(g).connect(ac.destination);
        osc.start(now);
        osc.stop(now + 0.16);
      } else if (type === 'win') {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          const t = now + idx * 0.075;
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t);
          g.gain.setValueAtTime(0.09, t);
          g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
          osc.connect(g).connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.29);
        });
      }
    }

    container.innerHTML = `
      <div class="active-game-container">
        <div class="game-hud-bar">
          <div class="hud-item"><span class="hud-label">GAME</span><span class="hud-val title-val">🔢 Classic Sudoku</span></div>
          <div class="hud-item"><span class="hud-label">LEVEL</span><span class="hud-val text-cyan" id="sdk-diff-lbl">Easy</span></div>
          <div class="hud-item"><span class="hud-label">MISTAKES</span><span class="hud-val" id="sdk-mistakes">0 / 3</span></div>
          <div class="hud-item"><span class="hud-label">TIME</span><span class="hud-val text-amber" id="sdk-time">00:00</span></div>
          <div class="hud-item"><span class="hud-label">BEST</span><span class="hud-val" id="sdk-best">${bestScore}</span></div>
          <div class="hud-item" style="display:flex;gap:8px;align-items:center;">
            <button class="hud-restart-btn" id="sdk-mute" title="Toggle Sound">${muted ? '🔇' : '🔊'}</button>
            <button class="hud-restart-btn" id="sdk-restart" title="New Puzzle">↻ New Game</button>
          </div>
        </div>
        <div class="game-stage-viewport" id="sdk-viewport" style="position:relative;"></div>
      </div>
    `;

    const viewport = container.querySelector('#sdk-viewport');
    const diffLblEl = container.querySelector('#sdk-diff-lbl');
    const mistakesEl = container.querySelector('#sdk-mistakes');
    const timeEl = container.querySelector('#sdk-time');
    const bestEl = container.querySelector('#sdk-best');
    const muteBtn = container.querySelector('#sdk-mute');
    const restartBtn = container.querySelector('#sdk-restart');

    let difficulty = 'easy';
    let given = [];
    let board = [];
    let solution = [];
    let notes = []; // 9×9 array of Set
    let selected = { r: -1, c: -1 };
    let notesMode = false;
    let mistakes = 0;
    const MAX_MISTAKES = 3;
    let elapsedSec = 0;
    let timerId = 0;
    let undoStack = [];
    let hintCellKey = '';
    let status = 'playing'; // 'playing' | 'won' | 'lost'
    let finalScore = 0;

    function stopTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = 0;
      }
    }

    function startTimer() {
      stopTimer();
      elapsedSec = 0;
      if (timeEl) timeEl.textContent = '00:00';
      timerId = setInterval(() => {
        if (status !== 'playing') return;
        elapsedSec += 1;
        if (timeEl) timeEl.textContent = formatTime(elapsedSec);
      }, 1000);
    }

    function startNewPuzzle(diffKey = difficulty) {
      difficulty = DIFFICULTIES[diffKey] ? diffKey : 'easy';
      const gen = generateSudokuPuzzle(difficulty);
      solution = gen.solution;
      given = gen.puzzle.map((row) => row.map((v) => v > 0));
      board = gen.puzzle.map((row) => row.slice());
      notes = Array.from({ length: 9 }, () => Array.from({ length: 9 }, () => new Set()));
      selected = { r: -1, c: -1 };
      notesMode = false;
      mistakes = 0;
      undoStack = [];
      hintCellKey = '';
      status = 'playing';
      finalScore = 0;

      startTimer();
      render();
    }

    function pushUndo() {
      undoStack.push({
        board: board.map((row) => row.slice()),
        notes: notes.map((row) => row.map((s) => new Set(s)))
      });
      if (undoStack.length > 80) undoStack.shift();
    }

    function doUndo() {
      getAudio();
      if (undoStack.length === 0 || status !== 'playing') return;
      const prev = undoStack.pop();
      board = prev.board;
      notes = prev.notes;
      playSfx('note');
      render();
    }

    function clearPeerNotes(r, c, digit) {
      const br = Math.floor(r / 3) * 3;
      const bc = Math.floor(c / 3) * 3;
      for (let i = 0; i < 9; i++) {
        notes[r][i].delete(digit);
        notes[i][c].delete(digit);
      }
      for (let dr = 0; dr < 3; dr++) {
        for (let dc = 0; dc < 3; dc++) {
          notes[br + dr][bc + dc].delete(digit);
        }
      }
    }

    function isSolved() {
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (board[r][c] !== solution[r][c]) return false;
        }
      }
      return true;
    }

    function applyDigit(digit) {
      getAudio();
      if (status !== 'playing') return;
      const { r, c } = selected;
      if (r < 0 || c < 0 || given[r][c]) return;

      if (digit === 0) {
        if (board[r][c] === 0 && notes[r][c].size === 0) return;
        pushUndo();
        board[r][c] = 0;
        notes[r][c].clear();
        playSfx('note');
        render();
        return;
      }

      if (notesMode) {
        if (board[r][c] !== 0) return;
        pushUndo();
        if (notes[r][c].has(digit)) notes[r][c].delete(digit);
        else notes[r][c].add(digit);
        playSfx('note');
        render();
        return;
      }

      if (board[r][c] === digit) return;
      pushUndo();
      board[r][c] = digit;
      notes[r][c].clear();

      if (digit !== solution[r][c]) {
        mistakes += 1;
        playSfx('error');
        if (mistakes >= MAX_MISTAKES) {
          status = 'lost';
          stopTimer();
          if (window.StorageModule && typeof window.StorageModule.recordLoss === 'function') {
            window.StorageModule.recordLoss(gameId, { score: 0, hearts: 0 });
          }
        }
      } else {
        clearPeerNotes(r, c, digit);
        playSfx('tap');
        if (isSolved()) {
          status = 'won';
          stopTimer();
          const mult = (DIFFICULTIES[difficulty] || DIFFICULTIES.easy).mult;
          finalScore = Math.max(100, Math.round((1000 * mult) - elapsedSec * 1.5 - mistakes * 120));
          if (finalScore > bestScore) {
            bestScore = finalScore;
          }
          if (!bestTimes[difficulty] || elapsedSec < bestTimes[difficulty]) {
            bestTimes[difficulty] = elapsedSec;
          }
          persistSave();
          if (window.StorageModule && typeof window.StorageModule.recordWin === 'function') {
            window.StorageModule.recordWin(gameId, {
              score: finalScore,
              stage: difficulty === 'hard' ? 3 : difficulty === 'medium' ? 2 : 1,
              coinsEarned: 25
            });
          }
          playSfx('win');
        }
      }
      render();
    }

    function useHint() {
      getAudio();
      if (status !== 'playing') return;
      let target = null;
      if (selected.r >= 0 && selected.c >= 0 && board[selected.r][selected.c] !== solution[selected.r][selected.c]) {
        target = { r: selected.r, c: selected.c };
      } else {
        const candidates = [];
        for (let r = 0; r < 9; r++) {
          for (let c = 0; c < 9; c++) {
            if (board[r][c] !== solution[r][c]) candidates.push({ r, c });
          }
        }
        if (candidates.length > 0) {
          target = candidates[Math.floor(Math.random() * candidates.length)];
        }
      }
      if (!target) return;

      pushUndo();
      selected = target;
      const val = solution[target.r][target.c];
      board[target.r][target.c] = val;
      notes[target.r][target.c].clear();
      clearPeerNotes(target.r, target.c, val);
      hintCellKey = `${target.r}:${target.c}`;
      playSfx('tap');

      if (isSolved()) {
        status = 'won';
        stopTimer();
        const mult = (DIFFICULTIES[difficulty] || DIFFICULTIES.easy).mult;
        finalScore = Math.max(100, Math.round((900 * mult) - elapsedSec * 1.5 - mistakes * 120));
        if (finalScore > bestScore) {
          bestScore = finalScore;
          if (window.StorageModule && typeof window.StorageModule.saveHighScore === 'function') {
            window.StorageModule.saveHighScore(gameId, bestScore);
          }
        }
        persistSave();
        playSfx('win');
      }
      render();
    }

    function countCorrectDigit(d) {
      let n = 0;
      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          if (board[r][c] === d && board[r][c] === solution[r][c]) n++;
        }
      }
      return n;
    }

    function syncHud() {
      if (diffLblEl) diffLblEl.textContent = (DIFFICULTIES[difficulty] || DIFFICULTIES.easy).label;
      if (mistakesEl) {
        mistakesEl.textContent = `${mistakes} / ${MAX_MISTAKES}`;
        mistakesEl.style.color = mistakes >= 2 ? '#ef4444' : '';
      }
      if (bestEl) bestEl.textContent = String(bestScore);
    }

    function render() {
      syncHud();
      const selVal = (selected.r >= 0 && selected.c >= 0) ? board[selected.r][selected.c] : 0;
      const selBoxR = selected.r >= 0 ? Math.floor(selected.r / 3) : -1;
      const selBoxC = selected.c >= 0 ? Math.floor(selected.c / 3) : -1;

      viewport.innerHTML = `
        <div class="sdk-wrap">
          <div class="sdk-top-controls">
            <div class="sdk-pills">
              ${Object.keys(DIFFICULTIES).map((dk) => `
                <button type="button" class="sdk-pill ${difficulty === dk ? 'active' : ''}" data-diff="${dk}">
                  ${DIFFICULTIES[dk].label}
                </button>
              `).join('')}
            </div>
            <div class="sdk-tools">
              <button type="button" class="sdk-tool-btn ${notesMode ? 'active' : ''}" id="sdk-notes">✏️ Notes</button>
              <button type="button" class="sdk-tool-btn" id="sdk-undo" ${undoStack.length === 0 || status !== 'playing' ? 'disabled' : ''}>↩ Undo</button>
              <button type="button" class="sdk-tool-btn" id="sdk-hint" ${status !== 'playing' ? 'disabled' : ''}>💡 Hint</button>
            </div>
          </div>

          <div class="sdk-board" id="sdk-board"></div>

          <div class="sdk-keypad" id="sdk-keypad">
            ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `
              <button type="button" class="sdk-num-btn ${countCorrectDigit(d) >= 9 ? 'completed' : ''}" data-num="${d}">${d}</button>
            `).join('')}
            <button type="button" class="sdk-num-btn erase" data-num="0" title="Erase">⌫</button>
          </div>

          ${status !== 'playing' ? `
            <div class="sdk-modal">
              <div style="font-size:36px;">${status === 'won' ? '🏆🔢' : '💥'}</div>
              <h3 style="margin:0;font-size:22px;color:${status === 'won' ? '#fde047' : '#f87171'};">
                ${status === 'won' ? 'SUDOKU SOLVED!' : 'TOO MANY MISTAKES'}
              </h3>
              <p style="margin:0;font-size:13px;color:#cbd5e1;">
                ${status === 'won'
                  ? `Score: <strong>${finalScore}</strong> &nbsp;•&nbsp; Time: <strong>${formatTime(elapsedSec)}</strong>`
                  : `You reached 3 mistakes on ${DIFFICULTIES[difficulty].label} mode.`}
              </p>
              <button type="button" class="sdk-modal-btn" id="sdk-play-again">↻ Play Again</button>
            </div>
          ` : ''}
        </div>
      `;

      const boardEl = viewport.querySelector('#sdk-board');

      for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'sdk-cell';

          if (c === 2 || c === 5) btn.classList.add('box-right');
          if (r === 2 || r === 5) btn.classList.add('box-bottom');
          if (c === 8) btn.classList.add('no-right');
          if (r === 8) btn.classList.add('no-bottom');

          const val = board[r][c];
          const isGiven = given[r][c];
          const isSelected = r === selected.r && c === selected.c;
          const isPeer = selected.r >= 0 && (
            r === selected.r ||
            c === selected.c ||
            (Math.floor(r / 3) === selBoxR && Math.floor(c / 3) === selBoxC)
          );
          const isSame = selVal > 0 && val === selVal;
          const isWrong = val > 0 && !isGiven && val !== solution[r][c];

          if (isGiven) btn.classList.add('given');
          if (isPeer) btn.classList.add('peer');
          if (isSame) btn.classList.add('same-num');
          if (isSelected) btn.classList.add('selected');
          if (isWrong) btn.classList.add('error');
          if (hintCellKey === `${r}:${c}`) btn.classList.add('hinted');

          if (val > 0) {
            btn.textContent = String(val);
          } else if (notes[r][c].size > 0) {
            const notesDiv = document.createElement('div');
            notesDiv.className = 'sdk-notes';
            for (let n = 1; n <= 9; n++) {
              const span = document.createElement('span');
              span.className = 'sdk-note-n';
              span.textContent = notes[r][c].has(n) ? String(n) : '';
              notesDiv.appendChild(span);
            }
            btn.appendChild(notesDiv);
          }

          btn.onclick = () => {
            hintCellKey = '';
            selected = { r, c };
            render();
          };
          boardEl.appendChild(btn);
        }
      }

      // Bind difficulty pills, tools & keypad
      viewport.querySelectorAll('[data-diff]').forEach((b) => {
        b.onclick = () => { b.blur(); getAudio(); startNewPuzzle(b.dataset.diff); };
      });
      viewport.querySelector('#sdk-notes').onclick = (e) => {
        e.currentTarget.blur();
        notesMode = !notesMode;
        playSfx('note');
        render();
      };
      viewport.querySelector('#sdk-undo').onclick = (e) => { e.currentTarget.blur(); doUndo(); };
      viewport.querySelector('#sdk-hint').onclick = (e) => { e.currentTarget.blur(); useHint(); };
      viewport.querySelectorAll('[data-num]').forEach((b) => {
        b.onclick = () => { b.blur(); applyDigit(Number(b.dataset.num)); };
      });

      const playAgain = viewport.querySelector('#sdk-play-again');
      if (playAgain) playAgain.onclick = () => startNewPuzzle(difficulty);
    }

    function handleKey(k) {
      const key = String(k || '').toLowerCase();
      if (key >= '1' && key <= '9') {
        applyDigit(Number(key));
      } else if (key === 'backspace' || key === 'delete' || key === '0') {
        applyDigit(0);
      } else if (key === 'arrowup') {
        selected = { r: selected.r < 0 ? 4 : (selected.r + 8) % 9, c: selected.c < 0 ? 4 : selected.c };
        render();
      } else if (key === 'arrowdown') {
        selected = { r: selected.r < 0 ? 4 : (selected.r + 1) % 9, c: selected.c < 0 ? 4 : selected.c };
        render();
      } else if (key === 'arrowleft') {
        selected = { r: selected.r < 0 ? 4 : selected.r, c: selected.c < 0 ? 4 : (selected.c + 8) % 9 };
        render();
      } else if (key === 'arrowright') {
        selected = { r: selected.r < 0 ? 4 : selected.r, c: selected.c < 0 ? 4 : (selected.c + 1) % 9 };
        render();
      } else if (key === 'n') {
        notesMode = !notesMode;
        render();
      } else if (key === 'z' || key === 'u') {
        doUndo();
      } else if (key === 'h') {
        useHint();
      }
    }

    if (muteBtn) {
      muteBtn.onclick = () => {
        muteBtn.blur();
        muted = !muted;
        muteBtn.textContent = muted ? '🔇' : '🔊';
        persistSave();
      };
    }

    if (restartBtn) {
      restartBtn.onclick = () => {
        restartBtn.blur();
        getAudio();
        startNewPuzzle(difficulty);
      };
    }

    startNewPuzzle('easy');

    return {
      handleKey,
      destroy: () => {
        stopTimer();
        if (audioCtx && typeof audioCtx.close === 'function') {
          audioCtx.close().catch(() => {});
          audioCtx = null;
        }
      }
    };
  }

  window.SudokuGame = {
    create: createSudokuGame
  };
})();
