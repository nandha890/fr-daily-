export type DeviceCategory = 'phone' | 'tablet' | 'laptop' | 'desktop';
export type ViewportOrientation = 'portrait' | 'landscape';

export interface DetectedDeviceViewport {
  device: DeviceCategory;
  orientation: ViewportOrientation;
  width: number;
  height: number;
  isTouch: boolean;
}

export function detectDeviceViewport(): DetectedDeviceViewport {
  if (typeof window === 'undefined') {
    return {
      device: 'laptop',
      orientation: 'landscape',
      width: 1280,
      height: 800,
      isTouch: false,
    };
  }

  const width = Math.round(window.visualViewport?.width || window.innerWidth || document.documentElement.clientWidth || 1280);
  const height = Math.round(window.visualViewport?.height || window.innerHeight || document.documentElement.clientHeight || 800);

  let device: DeviceCategory = 'desktop';
  if (width < 640) {
    device = 'phone';
  } else if (width < 1024) {
    device = 'tablet';
  } else if (width < 1440) {
    device = 'laptop';
  } else {
    device = 'desktop';
  }

  const orientation: ViewportOrientation = width >= height ? 'landscape' : 'portrait';
  const isTouch =
    typeof window.matchMedia === 'function'
      ? window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window
      : false;

  return { device, orientation, width, height, isTouch };
}

export function applyDeviceViewportAttributes(): DetectedDeviceViewport {
  const info = detectDeviceViewport();
  if (typeof document !== 'undefined') {
    const root = document.documentElement;
    root.dataset.device = info.device;
    root.dataset.orientation = info.orientation;
    root.dataset.touch = info.isTouch ? 'true' : 'false';
    root.style.setProperty('--app-vw', `${info.width}px`);
    root.style.setProperty('--app-vh', `${info.height}px`);
  }
  return info;
}

export function initResponsiveViewportDetector(): () => void {
  applyDeviceViewportAttributes();
  if (typeof window === 'undefined') return () => {};

  let rafId = 0;
  const scheduleUpdate = () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    rafId = window.requestAnimationFrame(() => {
      applyDeviceViewportAttributes();
    });
  };

  window.addEventListener('resize', scheduleUpdate, { passive: true });
  window.addEventListener('orientationchange', scheduleUpdate, { passive: true });
  window.visualViewport?.addEventListener('resize', scheduleUpdate, { passive: true });

  return () => {
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('resize', scheduleUpdate);
    window.removeEventListener('orientationchange', scheduleUpdate);
    window.visualViewport?.removeEventListener('resize', scheduleUpdate);
  };
}

