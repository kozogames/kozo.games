/**
 * KOZO Games (كوزو جيمز) — Shared Legal & Contact Page Behavior
 * Syncs portal theme, handles bilingual AR/EN view filter, and powers Contact Us form.
 */
(function () {
  'use strict';

  function initThemeSync() {
    let saved = 'orange-sunrise';
    try {
      saved = localStorage.getItem('arcadenexus_theme') || 'orange-sunrise';
    } catch (_) {}
    document.documentElement.setAttribute('data-theme', saved);

    const sel = document.getElementById('theme-switcher-select');
    if (sel) {
      sel.value = saved;
      sel.addEventListener('change', (e) => {
        const nextTheme = e.target.value;
        document.documentElement.setAttribute('data-theme', nextTheme);
        try { localStorage.setItem('arcadenexus_theme', nextTheme); } catch (_) {}
      });
    }
  }

  function initLangToggle() {
    const grid = document.getElementById('legal-bilingual-grid');
    const btns = document.querySelectorAll('.legal-lang-btn[data-legal-lang]');
    if (!grid || !btns.length) return;

    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.legalLang;
        btns.forEach((b) => b.classList.toggle('active', b === btn));
        grid.classList.remove('lang-only-ar', 'lang-only-en');
        if (mode === 'ar') grid.classList.add('lang-only-ar');
        else if (mode === 'en') grid.classList.add('lang-only-en');
      });
    });
  }

  function initContactForm() {
    const form = document.getElementById('kozo-contact-form');
    if (!form) return;
    const statusBox = document.getElementById('contact-status-box');
    const mailtoFallback = document.getElementById('contact-mailto-link');

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = (document.getElementById('cf-name')?.value || '').trim();
      const email = (document.getElementById('cf-email')?.value || '').trim();
      const subject = (document.getElementById('cf-subject')?.value || '').trim();
      const message = (document.getElementById('cf-message')?.value || '').trim();

      if (!name || !email || !subject || !message) return;

      const encodedSub = encodeURIComponent(`[KOZO Games] ${subject}`);
      const encodedBody = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
      const mailHref = `mailto:KOZO.GAMES.4@gmail.com?subject=${encodedSub}&body=${encodedBody}`;

      if (mailtoFallback) {
        mailtoFallback.setAttribute('href', mailHref);
      }
      if (statusBox) {
        statusBox.classList.add('visible');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initThemeSync();
    initLangToggle();
    initContactForm();
  });
})();
