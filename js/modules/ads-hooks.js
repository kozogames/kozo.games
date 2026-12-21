/**
 * ArcadeNexus - Rewarded & Interstitial Ad SDK Hook Layer (Hook-Only)
 * Ready to connect to Google AdSense H5 Games, AdinPlay, PokiSDK, or CrazyGames SDK.
 * Contains no simulated/fake ad UI; triggers registered provider hooks safely.
 */

const ArcadeAds = (function () {
  let provider = null;
  const hookLog = [];

  function recordEvent(kind, detail) {
    hookLog.push({ kind, ...detail, timestamp: Date.now() });
    if (hookLog.length > 50) hookLog.shift();
    if (typeof window !== 'undefined' && typeof window.CustomEvent === 'function') {
      window.dispatchEvent(new CustomEvent('arcade:ad-hook', { detail: { kind, ...detail } }));
    }
  }

  return {
    /**
     * Attach an external ad SDK adapter:
     * {
     *   name: 'AdSenseH5',
     *   isReady: () => boolean,
     *   showRewarded: ({ gameId, placement, rewardType, onReward, onCancel, onError }) => void,
     *   showInterstitial: ({ gameId, placement, onClose }) => void
     * }
     */
    registerProvider(adapter) {
      if (!adapter || typeof adapter.showRewarded !== 'function') {
        throw new Error('ArcadeAds provider must implement showRewarded(options).');
      }
      provider = adapter;
      recordEvent('provider_registered', { name: adapter.name || 'CustomSDK' });
    },

    getProviderName() {
      return provider ? (provider.name || 'CustomSDK') : null;
    },

    isRewardedReady() {
      if (!provider) return false;
      if (typeof provider.isReady === 'function') {
        try { return !!provider.isReady('rewarded'); } catch (_) { return false; }
      }
      return true;
    },

    showRewarded(options = {}) {
      const {
        gameId = 'unknown',
        placement = 'generic',
        rewardType = 'extra_life',
        amount = 1,
        onReward,
        onCancel,
        onUnavailable
      } = options;

      recordEvent('rewarded_requested', { gameId, placement, rewardType, amount });

      if (!this.isRewardedReady()) {
        if (typeof onUnavailable === 'function') {
          onUnavailable({ reason: 'no_provider', gameId, placement });
        }
        return false;
      }

      try {
        provider.showRewarded({
          gameId,
          placement,
          rewardType,
          amount,
          onReward: (meta) => {
            recordEvent('rewarded_granted', { gameId, placement, rewardType, amount });
            if (typeof onReward === 'function') onReward(meta || { rewardType, amount });
          },
          onCancel: () => {
            recordEvent('rewarded_cancelled', { gameId, placement });
            if (typeof onCancel === 'function') onCancel();
          },
          onError: () => {
            if (typeof onUnavailable === 'function') onUnavailable({ reason: 'sdk_error', gameId, placement });
          }
        });
        return true;
      } catch (_) {
        if (typeof onUnavailable === 'function') onUnavailable({ reason: 'exception', gameId, placement });
        return false;
      }
    },

    showInterstitial(options = {}) {
      const { gameId = 'unknown', placement = 'stage_end', onClose } = options;
      recordEvent('interstitial_requested', { gameId, placement });

      if (!provider || typeof provider.showInterstitial !== 'function') {
        if (typeof onClose === 'function') onClose();
        return false;
      }

      try {
        provider.showInterstitial({
          gameId,
          placement,
          onClose: () => {
            if (typeof onClose === 'function') onClose();
          }
        });
        return true;
      } catch (_) {
        if (typeof onClose === 'function') onClose();
        return false;
      }
    },

    getHookLog() {
      return hookLog.slice();
    }
  };
})();

if (typeof window !== 'undefined') {
  window.ArcadeAds = ArcadeAds;
}
