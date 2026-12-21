/**
 * ArcadeNexus - Main Application Entry Point
 * Orchestrates modules, manages device detection, theme toggling, and initial setup
 */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Detect device & capability
  detectDeviceCapabilities();

  // 2. Initialize Theme
  initTheme();

  // 3. Initialize Modules
  if (window.ModalModule) {
    window.ModalModule.init();
  }

  if (window.UIModule) {
    window.UIModule.init();
  }

  // 4. Initialize Mobile Bottom Nav
  initMobileBottomNav();

  // 5. Initialize PWA Install Button & Service Worker
  initPWAInstall();

  console.log('🎮 kozo Initialized Successfully. 21 games catalog loaded.');
});

function detectDeviceCapabilities() {
  const isTouchDevice = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
  const deviceBadge = document.getElementById('device-status-badge');
  const screenWidth = window.innerWidth;

  let deviceType = 'Desktop';
  if (screenWidth < 768) {
    deviceType = 'Mobile';
  } else if (screenWidth < 1024) {
    deviceType = 'Tablet';
  } else if (screenWidth < 1366) {
    deviceType = 'Laptop';
  }

  if (deviceBadge) {
    deviceBadge.textContent = `${deviceType} (${isTouchDevice ? 'Touch' : 'Pointer'})`;
  }

  // Attach touch-class to body if applicable
  if (isTouchDevice) {
    document.body.classList.add('has-touch');
  }

  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    let currentType = 'Desktop';
    if (w < 768) currentType = 'Mobile';
    else if (w < 1024) currentType = 'Tablet';
    else if (w < 1366) currentType = 'Laptop';
    if (deviceBadge) {
      deviceBadge.textContent = `${currentType} (${isTouchDevice ? 'Touch' : 'Pointer'})`;
    }
  });
}

function initTheme() {
  const savedTheme = window.StorageModule ? window.StorageModule.getTheme() : 'orange-sunrise';
  document.documentElement.setAttribute('data-theme', savedTheme);

  const themeSelect = document.getElementById('theme-switcher-select');
  if (themeSelect) {
    themeSelect.value = savedTheme;
    themeSelect.addEventListener('change', (e) => {
      const newTheme = e.target.value;
      document.documentElement.setAttribute('data-theme', newTheme);
      if (window.StorageModule) {
        window.StorageModule.setTheme(newTheme);
      }
      if (window.UIModule) {
        window.UIModule.showToast(`Theme updated to ${e.target.options[e.target.selectedIndex].text}`);
      }
    });
  }
}

function initMobileBottomNav() {
  const navItems = document.querySelectorAll('.mobile-nav-item');
  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const action = item.dataset.action;
      navItems.forEach(i => i.classList.remove('active'));
      item.classList.add('active');

      if (action === 'home') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else if (action === 'games') {
        const section = document.getElementById('games-section');
        if (section) section.scrollIntoView({ behavior: 'smooth' });
      } else if (action === 'favorites') {
        const favChip = document.querySelector('[data-category="favorites"]');
        if (favChip) favChip.click();
        const section = document.getElementById('games-section');
        if (section) section.scrollIntoView({ behavior: 'smooth' });
      } else if (action === 'search') {
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
          searchInput.focus();
          searchInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    });
  });
}

function initPWAInstall() {
  const installBtn = document.getElementById('nav-install-btn');
  if (!installBtn) return;

  if ('serviceWorker' in navigator && window.location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  const isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
                       window.navigator.standalone === true;
  if (isStandalone) {
    installBtn.hidden = true;
    return;
  }

  let deferredPrompt = null;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBtn.hidden = false;
  });

  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    installBtn.hidden = true;
    if (window.UIModule && typeof window.UIModule.showToast === 'function') {
      window.UIModule.showToast('تم تثبيت KOZO Games على جهازك بنجاح!');
    }
  });

  function showManualInstallGuide() {
    const existing = document.getElementById('kozo-install-guide-modal');
    if (existing) existing.remove();

    const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const stepsHtml = isIOS
      ? `<p style="margin:0 0 8px;line-height:1.65;">لتثبيت <strong>KOZO Games</strong> على شاشة الآيفون أو الآيباد:</p>
         <ol style="margin:0;padding-right:18px;line-height:1.85;text-align:right;">
           <li>اضغط على زر <strong>المشاركة (Share ⎋)</strong> أسفل Safari.</li>
           <li>اختر <strong>إضافة إلى الصفحة الرئيسية (Add to Home Screen)</strong>.</li>
           <li>اضغط <strong>إضافة (Add)</strong> بالأعلى.</li>
         </ol>`
      : `<p style="margin:0 0 8px;line-height:1.65;">لتثبيت <strong>KOZO Games</strong> كأيقونة على شاشتك الرئيسية:</p>
         <ol style="margin:0;padding-right:18px;line-height:1.85;text-align:right;">
           <li>افتح قائمة المتصفح (<strong>⋮</strong> أو <strong>⋯</strong>) بالأعلى.</li>
           <li>اختر <strong>تثبيت التطبيق (Install App)</strong> أو <strong>الإضافة إلى الشاشة الرئيسية</strong>.</li>
         </ol>`;

    const backdrop = document.createElement('div');
    backdrop.id = 'kozo-install-guide-modal';
    backdrop.style.cssText = 'position:fixed;inset:0;z-index:2000;background:rgba(15,23,42,0.72);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;padding:16px;';
    backdrop.innerHTML = `
      <div dir="rtl" style="width:min(92vw,390px);background:#ffffff;color:#1e293b;border-radius:18px;overflow:hidden;border:2px solid rgba(249,115,22,0.35);box-shadow:0 20px 44px rgba(0,0,0,0.3);font-family:inherit;">
        <img src="assets/icons/kozo-banner.png" alt="KOZO Games" style="width:100%;height:auto;aspect-ratio:1376/768;object-fit:cover;display:block;">
        <div style="padding:16px 18px 18px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
            <div style="display:flex;align-items:center;gap:10px;">
              <img src="assets/icons/icon-192.png" alt="KOZO Icon" style="width:36px;height:36px;border-radius:9px;box-shadow:0 2px 8px rgba(0,0,0,0.18);">
              <h3 style="margin:0;font-size:1.05rem;font-weight:900;color:#ea580c;">تثبيت KOZO Games</h3>
            </div>
            <button type="button" id="kozo-install-guide-close" style="width:32px;height:32px;border-radius:8px;border:1px solid #cbd5e1;background:#f8fafc;color:#334155;font-weight:800;cursor:pointer;">✕</button>
          </div>
          <div style="font-size:0.9rem;color:#334155;">${stepsHtml}</div>
        </div>
      </div>
    `;
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop || ev.target.id === 'kozo-install-guide-close') {
        backdrop.remove();
      }
    });
    document.body.appendChild(backdrop);
  }

  installBtn.addEventListener('click', async () => {
    if (deferredPrompt) {
      try {
        await deferredPrompt.prompt();
        const choice = await deferredPrompt.userChoice;
        if (choice && choice.outcome === 'accepted') {
          installBtn.hidden = true;
        }
        deferredPrompt = null;
        return;
      } catch (_) {
        deferredPrompt = null;
      }
    }
    showManualInstallGuide();
  });
}
