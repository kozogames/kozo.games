/**
 * ArcadeNexus - Unified Win/Loss, Per-Game Coins/Hearts & Ad-Hook Retention Helper
 * Shared across all 20 games so every title persists wins, losses, coins, hearts, & stages cleanly.
 */

const ArcadeRetention = (function () {
  function getProgress(gameId) {
    if (window.StorageModule && typeof window.StorageModule.getGameProgress === 'function') {
      return window.StorageModule.getGameProgress(gameId);
    }
    return { coins: 0, hearts: 3, maxHearts: 3, wins: 0, losses: 0, streak: 0, bestStreak: 0, stage: 1, highScore: 0 };
  }

  function notifyAdUnavailable(statusEl) {
    const msg = 'بانتظار ربط مزوّد الإعلانات (Ad SDK Hook Ready)';
    if (statusEl) {
      statusEl.textContent = msg;
      statusEl.style.display = 'block';
    }
    if (window.UIModule && typeof window.UIModule.showToast === 'function') {
      window.UIModule.showToast(msg);
    }
  }

  function showOutcomeModal(opts = {}) {
    const {
      viewport,
      gameId,
      type = 'loss', // 'win' | 'loss'
      title,
      score = 0,
      stage = 1,
      coinsEarned = 0,
      reviveCost = 100,
      reviveLabel = '❤️ إكمال بروح إضافية',
      adReviveLabel = '🎬 شاهد إعلان للإكمال مجاناً',
      onRestart,
      onContinue,
      onNextStage,
      onDoubleCoins
    } = opts;

    if (!viewport) return null;

    // Remove existing overlay if any
    const prev = viewport.querySelector('.game-over-overlay');
    if (prev) prev.remove();

    let prog = getProgress(gameId);
    let isNewHigh = false;
    if (window.StorageModule) {
      isNewHigh = score > prog.highScore;
      prog = type === 'win'
        ? window.StorageModule.recordWin(gameId, { score, stage, coinsEarned })
        : window.StorageModule.recordLoss(gameId, { score, stage, coinsEarned });
    }

    const canCoinRevive = type === 'loss' && typeof onContinue === 'function' && prog.coins >= reviveCost;
    const heading = title || (type === 'win' ? 'STAGE CLEARED!' : 'GAME OVER');

    const overlay = document.createElement('div');
    overlay.className = 'game-over-overlay';
    overlay.innerHTML = `
      <div class="game-over-card" style="max-width:330px;">
        <h2 class="game-over-title" style="${type === 'win' ? 'color:#fde047;' : ''}">${heading}</h2>
        <div class="game-over-score-row">
          <div class="go-stat">
            <span class="stat-lbl">${type === 'win' ? 'Score' : 'Final Score'}</span>
            <span class="stat-num">${score}</span>
          </div>
          <div class="go-stat">
            <span class="stat-lbl">Coins</span>
            <span class="stat-num" style="color:#fbbf24;">🪙 ${prog.coins}${coinsEarned > 0 ? ` (+${coinsEarned})` : ''}</span>
          </div>
          <div class="go-stat">
            <span class="stat-lbl">Record (W/L)</span>
            <span class="stat-num" style="font-size:15px;">${prog.wins}W / ${prog.losses}L</span>
          </div>
          ${isNewHigh ? '<div class="new-record-tag">★ NEW HIGH SCORE! ★</div>' : ''}
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;width:100%;">
          ${type === 'loss' && typeof onContinue === 'function' ? `
            <button type="button" class="stage-btn-primary restart-btn" id="ret-coin-revive" ${canCoinRevive ? '' : 'disabled'} style="${canCoinRevive ? 'background:linear-gradient(135deg,#f59e0b,#d97706);color:#0f172a;' : 'opacity:0.45;cursor:not-allowed;'}">
              ${reviveLabel} (${reviveCost} 🪙)
            </button>
            <button type="button" class="stage-btn-secondary restart-btn" id="ret-ad-revive" style="border-color:rgba(56,189,248,0.55);color:#38bdf8;">
              ${adReviveLabel}
            </button>
          ` : ''}

          ${type === 'win' && coinsEarned > 0 ? `
            <button type="button" class="stage-btn-secondary restart-btn" id="ret-ad-double" style="border-color:rgba(251,191,36,0.55);color:#fde047;">
              🎁 مضاعفة العملات بالإعلان (+${coinsEarned} 🪙)
            </button>
          ` : ''}

          ${typeof onNextStage === 'function' ? `
            <button type="button" class="stage-btn-primary restart-btn" id="ret-next-stage">
              Next Stage →
            </button>
          ` : ''}

          <button type="button" class="${typeof onNextStage === 'function' ? 'stage-btn-secondary' : 'stage-btn-primary'} restart-btn" id="ret-restart">
            ↻ ${type === 'loss' ? 'Play Again (Start Over)' : 'Replay'}
          </button>
        </div>
        <div id="ret-ad-status" style="display:none;font-size:11px;color:#94a3b8;margin-top:8px;"></div>
      </div>
    `;

    viewport.appendChild(overlay);

    const statusEl = overlay.querySelector('#ret-ad-status');

    const coinReviveBtn = overlay.querySelector('#ret-coin-revive');
    if (coinReviveBtn && typeof onContinue === 'function') {
      coinReviveBtn.onclick = () => {
        if (!window.StorageModule) return;
        const spent = window.StorageModule.spendGameCoins(gameId, reviveCost);
        if (!spent.ok) return;
        overlay.remove();
        onContinue({ via: 'coins', progress: spent.progress });
      };
    }

    const adReviveBtn = overlay.querySelector('#ret-ad-revive');
    if (adReviveBtn && typeof onContinue === 'function') {
      adReviveBtn.onclick = () => {
        if (!window.ArcadeAds) return notifyAdUnavailable(statusEl);
        window.ArcadeAds.showRewarded({
          gameId,
          placement: 'gameover_revive',
          rewardType: 'extra_life',
          amount: 1,
          onReward: () => {
            overlay.remove();
            onContinue({ via: 'ad' });
          },
          onUnavailable: () => notifyAdUnavailable(statusEl)
        });
      };
    }

    const adDoubleBtn = overlay.querySelector('#ret-ad-double');
    if (adDoubleBtn) {
      adDoubleBtn.onclick = () => {
        if (!window.ArcadeAds) return notifyAdUnavailable(statusEl);
        window.ArcadeAds.showRewarded({
          gameId,
          placement: 'win_double_coins',
          rewardType: 'double_coins',
          amount: coinsEarned,
          onReward: () => {
            if (window.StorageModule) window.StorageModule.addGameCoins(gameId, coinsEarned);
            if (typeof onDoubleCoins === 'function') onDoubleCoins(coinsEarned);
            adDoubleBtn.disabled = true;
            adDoubleBtn.textContent = `✓ تم مضاعفة +${coinsEarned} 🪙`;
          },
          onUnavailable: () => notifyAdUnavailable(statusEl)
        });
      };
    }

    const nextBtn = overlay.querySelector('#ret-next-stage');
    if (nextBtn && typeof onNextStage === 'function') {
      nextBtn.onclick = () => {
        overlay.remove();
        onNextStage();
      };
    }

    const restartBtn = overlay.querySelector('#ret-restart');
    if (restartBtn && typeof onRestart === 'function') {
      restartBtn.onclick = () => {
        overlay.remove();
        onRestart();
      };
    }

    return overlay;
  }

  return {
    getProgress,
    notifyAdUnavailable,
    showOutcomeModal
  };
})();

if (typeof window !== 'undefined') {
  window.ArcadeRetention = ArcadeRetention;
}
