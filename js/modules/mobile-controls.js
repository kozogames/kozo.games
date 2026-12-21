/**
 * KOZO Games - Unified Mobile Controls, Pointer Input & Viewport Manager
 * Provides a zero-clutter Floating Virtual Joystick (coarse touch devices only)
 * powered by Pointer Events, plus unified resize/orientationchange/visualViewport handling.
 */

const MobileControls = (function () {
  'use strict';

  const STYLE_ID = 'kozo-mobile-controls-styles';

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .kozo-float-joy-layer {
        position: absolute;
        inset: 0;
        pointer-events: none;
        overflow: hidden;
        z-index: 65;
      }
      .kozo-float-joy-base {
        position: absolute;
        width: 96px;
        height: 96px;
        margin-left: -48px;
        margin-top: -48px;
        border-radius: 50%;
        border: 2.5px solid rgba(255, 255, 255, 0.72);
        background: radial-gradient(circle, rgba(255, 247, 237, 0.18) 0%, rgba(15, 23, 42, 0.34) 100%);
        box-shadow: 0 6px 24px rgba(0, 0, 0, 0.35), inset 0 0 14px rgba(249, 115, 22, 0.25);
        backdrop-filter: blur(3px);
        opacity: 0;
        transform: scale(0.82);
        transition: opacity 0.12s ease, transform 0.12s ease;
        will-change: left, top, opacity, transform;
      }
      .kozo-float-joy-base.active {
        opacity: 1;
        transform: scale(1);
      }
      .kozo-float-joy-knob {
        position: absolute;
        left: 50%;
        top: 50%;
        width: 44px;
        height: 44px;
        margin-left: -22px;
        margin-top: -22px;
        border-radius: 50%;
        background: linear-gradient(145deg, #ffffff 0%, #fdba74 35%, #f97316 100%);
        border: 2px solid #ffffff;
        box-shadow: 0 4px 14px rgba(234, 88, 12, 0.55);
        transform: translate3d(0px, 0px, 0px);
        will-change: transform;
      }
    `;
    document.head.appendChild(style);
  }

  function isTouchDevice() {
    if (typeof window === 'undefined') return false;
    try {
      if (window.matchMedia && window.matchMedia('(hover: none) and (pointer: coarse)').matches) {
        return true;
      }
    } catch (_) {}
    return ('ontouchstart' in window) || ((navigator.maxTouchPoints || 0) > 0 && window.innerWidth <= 1024);
  }

  function isCoarseEnvironment() {
    if (typeof window === 'undefined') return false;
    try {
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) {
        return true;
      }
    } catch (_) {}
    return isTouchDevice();
  }

  /**
   * Unified listener for window resize, screen orientationchange, and visualViewport resize.
   * Fires immediately without resetting or restarting games.
   */
  function onViewportChange(callback) {
    if (typeof window === 'undefined' || typeof callback !== 'function') return () => {};
    let rafId = 0;
    let timerId = 0;
    const schedule = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => callback());
      if (timerId) clearTimeout(timerId);
      timerId = setTimeout(() => callback(), 80);
    };
    window.addEventListener('resize', schedule);
    window.addEventListener('orientationchange', schedule);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', schedule);
    }
    return function cleanup() {
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId) clearTimeout(timerId);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('orientationchange', schedule);
      if (window.visualViewport) {
        window.visualViewport.removeEventListener('resize', schedule);
      }
    };
  }

  /**
   * Attaches a Floating Virtual Joystick to `targetEl` using unified Pointer Events.
   * Shows ONLY on coarse/touch pointers (`pointerType === 'touch'` or `pointer: coarse`),
   * appearing at the touch-down coordinates and vanishing cleanly on finger lift.
   */
  function attachJoystick(targetEl, options = {}) {
    injectStyles();
    if (!targetEl) {
      return {
        getVector: () => ({ x: 0, y: 0, angle: 0, strength: 0, active: false }),
        isActive: () => false,
        reset: () => {},
        destroy: () => {}
      };
    }

    const overlayHost = options.overlayHost || targetEl.parentElement || document.body;
    const maxRadius = options.maxRadius || 42;
    const deadzone = options.deadzone !== undefined ? options.deadzone : 0.12;
    const showVisualOnDesktop = Boolean(options.forceShow);
    const shouldStart = typeof options.filter === 'function' ? options.filter : null;

    let layer = null;
    let baseEl = null;
    let knobEl = null;

    function ensureOverlay() {
      if (layer && layer.isConnected) return;
      layer = document.createElement('div');
      layer.className = 'kozo-float-joy-layer';
      baseEl = document.createElement('div');
      baseEl.className = 'kozo-float-joy-base';
      knobEl = document.createElement('div');
      knobEl.className = 'kozo-float-joy-knob';
      baseEl.appendChild(knobEl);
      layer.appendChild(baseEl);
      overlayHost.appendChild(layer);
    }

    const state = {
      active: false,
      pointerId: null,
      visualVisible: false,
      startX: 0,
      startY: 0,
      curX: 0,
      curY: 0,
      x: 0,
      y: 0,
      angle: 0,
      strength: 0
    };

    function syncVisual() {
      if (!baseEl || !knobEl) return;
      if (!state.active || !state.visualVisible) {
        baseEl.classList.remove('active');
        knobEl.style.transform = 'translate3d(0px, 0px, 0px)';
        return;
      }
      const hostRect = overlayHost.getBoundingClientRect();
      const relX = state.startX - hostRect.left;
      const relY = state.startY - hostRect.top;
      baseEl.style.left = `${relX}px`;
      baseEl.style.top = `${relY}px`;
      baseEl.classList.add('active');

      const dx = state.curX - state.startX;
      const dy = state.curY - state.startY;
      const dist = Math.hypot(dx, dy);
      const clamped = Math.min(maxRadius, dist);
      const kx = dist > 0 ? (dx / dist) * clamped : 0;
      const ky = dist > 0 ? (dy / dist) * clamped : 0;
      knobEl.style.transform = `translate3d(${kx.toFixed(1)}px, ${ky.toFixed(1)}px, 0px)`;
    }

    function updateVectorFromDelta(dx, dy) {
      const dist = Math.hypot(dx, dy);
      const rawNorm = Math.min(1, dist / maxRadius);
      if (rawNorm <= deadzone || dist < 1) {
        state.x = 0;
        state.y = 0;
        state.strength = 0;
        return;
      }
      const adj = (rawNorm - deadzone) / (1 - deadzone);
      state.x = (dx / dist) * adj;
      state.y = (dy / dist) * adj;
      state.strength = adj;
      state.angle = Math.atan2(dy, dx);
    }

    function onPointerDown(e) {
      if (shouldStart && !shouldStart(e)) return;
      const isTouchLike = e.pointerType === 'touch' || (e.pointerType !== 'mouse' && isCoarseEnvironment());
      if (!isTouchLike && !options.allowMouse) return;

      ensureOverlay();
      try { targetEl.setPointerCapture(e.pointerId); } catch (_) {}

      state.active = true;
      state.pointerId = e.pointerId;
      state.visualVisible = showVisualOnDesktop || isTouchLike || isCoarseEnvironment();
      state.startX = e.clientX;
      state.startY = e.clientY;
      state.curX = e.clientX;
      state.curY = e.clientY;
      state.x = 0;
      state.y = 0;
      state.strength = 0;
      syncVisual();

      if (typeof options.onStart === 'function') {
        options.onStart({ ...state }, e);
      }
    }

    function onPointerMove(e) {
      if (!state.active || e.pointerId !== state.pointerId) return;
      state.curX = e.clientX;
      state.curY = e.clientY;
      updateVectorFromDelta(state.curX - state.startX, state.curY - state.startY);
      syncVisual();

      if (typeof options.onMove === 'function') {
        options.onMove({ ...state }, e);
      }
    }

    function reset(e) {
      if (!state.active) return;
      if (state.pointerId !== null) {
        try { targetEl.releasePointerCapture(state.pointerId); } catch (_) {}
      }
      state.active = false;
      state.pointerId = null;
      state.visualVisible = false;
      state.x = 0;
      state.y = 0;
      state.strength = 0;
      syncVisual();

      if (typeof options.onEnd === 'function') {
        options.onEnd({ ...state }, e);
      }
    }

    function onPointerUpOrCancel(e) {
      if (e && state.pointerId !== null && e.pointerId !== state.pointerId) return;
      reset(e);
    }

    targetEl.addEventListener('pointerdown', onPointerDown);
    targetEl.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUpOrCancel);
    window.addEventListener('pointercancel', onPointerUpOrCancel);
    window.addEventListener('blur', reset);

    return {
      getVector: () => ({
        x: state.x,
        y: state.y,
        angle: state.angle,
        strength: state.strength,
        active: state.active
      }),
      isActive: () => state.active,
      reset,
      destroy: () => {
        reset();
        targetEl.removeEventListener('pointerdown', onPointerDown);
        targetEl.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUpOrCancel);
        window.removeEventListener('pointercancel', onPointerUpOrCancel);
        window.removeEventListener('blur', reset);
        if (layer && layer.parentNode) layer.parentNode.removeChild(layer);
        layer = baseEl = knobEl = null;
      }
    };
  }

  return {
    isTouchDevice,
    isCoarseEnvironment,
    onViewportChange,
    attachJoystick
  };
})();

if (typeof window !== 'undefined') {
  window.MobileControls = MobileControls;
}
