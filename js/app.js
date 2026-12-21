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
