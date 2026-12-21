/**
 * KOZO Games (كوزو جيمز) — Lightweight Bilingual Cookie Consent Banner
 * Detects visitor language automatically (Arabic / English), supports manual toggle,
 * stores acceptance cleanly in localStorage, and stays out of the way of gameplay controls.
 */

const KozoConsent = (function () {
  'use strict';

  const CONSENT_KEY = 'kozo_cookie_consent_v1';

  const COPY = {
    ar: {
      dir: 'rtl',
      title: 'ملفات تعريف الارتباط والخصوصية',
      body: 'يستخدم موقع KOZO Games ملفات تعريف الارتباط (Cookies) لتحسين تجربتك وحفظ تقدم اللعب وعرض إعلانات الأطراف الثالثة مثل Google AdSense.',
      privacyLabel: 'سياسة الخصوصية',
      acceptLabel: 'موافق',
      switchLabel: 'English'
    },
    en: {
      dir: 'ltr',
      title: 'Cookies & Ad Privacy',
      body: 'KOZO Games uses cookies to enhance performance, save local game progress, and display personalized third-party ads such as Google AdSense.',
      privacyLabel: 'Privacy Policy',
      acceptLabel: 'Accept',
      switchLabel: 'العربية'
    }
  };

  function detectLang() {
    try {
      const savedLang = localStorage.getItem('kozo_ui_lang');
      if (savedLang === 'ar' || savedLang === 'en') return savedLang;
    } catch (_) {}
    const docLang = (document.documentElement.lang || '').toLowerCase();
    if (docLang.startsWith('ar')) return 'ar';
    const navLang = (navigator.language || navigator.userLanguage || 'en').toLowerCase();
    return navLang.startsWith('ar') ? 'ar' : 'en';
  }

  function hasAccepted() {
    try {
      const raw = localStorage.getItem(CONSENT_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return !!(parsed && parsed.accepted === true);
    } catch (_) {
      return false;
    }
  }

  function saveConsent() {
    try {
      localStorage.setItem(CONSENT_KEY, JSON.stringify({
        accepted: true,
        timestamp: Date.now()
      }));
    } catch (_) {}
  }

  function removeBanner() {
    const existing = document.getElementById('kozo-cookie-banner');
    if (existing) existing.remove();
  }

  function renderBanner(lang) {
    removeBanner();
    const t = COPY[lang] || COPY.en;
    const banner = document.createElement('aside');
    banner.id = 'kozo-cookie-banner';
    banner.className = 'kozo-cookie-banner';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-label', t.title);
    banner.setAttribute('dir', t.dir);

    // Compute clean relative link to privacy.html from root
    const privacyHref = 'privacy.html';

    banner.innerHTML = `
      <div class="kozo-cookie-inner">
        <div class="kozo-cookie-text">
          <strong class="kozo-cookie-title">🍪 ${t.title}</strong>
          <p class="kozo-cookie-msg">${t.body}</p>
        </div>
        <div class="kozo-cookie-actions">
          <button type="button" class="kozo-cookie-lang" id="kozo-cookie-lang-toggle" title="Switch language">${t.switchLabel}</button>
          <a class="kozo-cookie-link" href="${privacyHref}">${t.privacyLabel}</a>
          <button type="button" class="kozo-cookie-accept" id="kozo-cookie-accept">${t.acceptLabel}</button>
        </div>
      </div>
    `;

    document.body.appendChild(banner);

    const modalEl = document.getElementById('game-modal');
    if (modalEl && modalEl.classList.contains('active')) {
      banner.classList.add('is-hidden-by-modal');
    }

    const acceptBtn = banner.querySelector('#kozo-cookie-accept');
    if (acceptBtn) {
      acceptBtn.onclick = () => {
        saveConsent();
        removeBanner();
      };
    }

    const toggleBtn = banner.querySelector('#kozo-cookie-lang-toggle');
    if (toggleBtn) {
      toggleBtn.onclick = () => {
        const nextLang = lang === 'ar' ? 'en' : 'ar';
        try { localStorage.setItem('kozo_ui_lang', nextLang); } catch (_) {}
        renderBanner(nextLang);
      };
    }
  }

  function observeModalState() {
    const modalEl = document.getElementById('game-modal');
    if (!modalEl || typeof MutationObserver !== 'function') return;
    const obs = new MutationObserver(() => {
      const banner = document.getElementById('kozo-cookie-banner');
      if (!banner) return;
      banner.classList.toggle('is-hidden-by-modal', modalEl.classList.contains('active'));
    });
    obs.observe(modalEl, { attributes: true, attributeFilter: ['class'] });
  }

  function init() {
    if (!hasAccepted()) {
      renderBanner(detectLang());
    }
    observeModalState();
  }

  function reset() {
    try { localStorage.removeItem(CONSENT_KEY); } catch (_) {}
    renderBanner(detectLang());
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  return { init, reset, hasAccepted };
})();

if (typeof window !== 'undefined') {
  window.KozoConsent = KozoConsent;
}
