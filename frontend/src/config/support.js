// ================= TELEGRAM =================
export const TELEGRAM_LINK = 'https://t.me/globalmanagementbookings';
export const TELEGRAM_HANDLE = '@globalmanagementbookings';

// ================= TAWK.TO =================
export const TAWK_PROPERTY_ID = '6b326ff73ec5754440a8c0a6';
export const TAWK_WIDGET_ID = 'default';
export const TAWK_EMBED_URL = `https://embed.tawk.to/${TAWK_PROPERTY_ID}/${TAWK_WIDGET_ID}`;

let tawkScriptLoaded = false;

/**
 * Loads the Tawk.to script only once per browser session.
 * Safe to call from React multiple times.
 */
export function loadTawkOnce() {
  if (typeof window === 'undefined') return;
  if (!TAWK_PROPERTY_ID || !TAWK_WIDGET_ID) return;
  if (tawkScriptLoaded || document.getElementById('tawk-script')) return;

  tawkScriptLoaded = true;

  window.Tawk_API = window.Tawk_API || {};
  window.Tawk_LoadStart = new Date();

  const s1 = document.createElement('script');
  s1.id = 'tawk-script';
  s1.async = true;
  s1.src = TAWK_EMBED_URL;
  s1.charset = 'UTF-8';
  s1.setAttribute('crossorigin', '*');
  document.head.appendChild(s1);
}

/**
 * Opens the Tawk.to chat window.
 * Retries briefly if Tawk is still loading; falls back to Telegram
 * only if Tawk never becomes available.
 */
export function openLiveChat() {
  const tryMaximize = () => {
    if (window.Tawk_API && typeof window.Tawk_API.maximize === 'function') {
      window.Tawk_API.maximize();
      return true;
    }
    return false;
  };

  if (tryMaximize()) return;

  loadTawkOnce();
  setTimeout(tryMaximize, 400);
  setTimeout(tryMaximize, 1200);
  setTimeout(() => {
    if (
      !window.Tawk_API ||
      typeof window.Tawk_API.maximize !== 'function'
    ) {
      window.open(TELEGRAM_LINK, '_blank', 'noopener,noreferrer');
    }
  }, 2500);
}

export function tawkIsReady() {
  return !!(window.Tawk_API && typeof window.Tawk_API.maximize === 'function');
}