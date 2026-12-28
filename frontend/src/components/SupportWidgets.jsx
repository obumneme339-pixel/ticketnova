import { useEffect } from 'react';
import {
  TELEGRAM_LINK,
  TELEGRAM_HANDLE,
  loadTawkOnce,
  openLiveChat,
} from '../config/support';

// Selectors for Tawk.to's default floating bubble
const TAWK_BUBBLE_SELECTORS = [
  '#tawk-bubble-container',
  '#tawk-bubble-iframe',
  '.tawk-min-container',
  'iframe#tawk-bubble-iframe',
  'div[id^="tawk-bubble"]',
  'div[class*="tawk-min-container"]',
  '#tawk-chat-bubble',
];

function hideTawkBubbleNow() {
  // 1. Official API
  if (window.Tawk_API && typeof window.Tawk_API.hideWidget === 'function') {
    try {
      window.Tawk_API.hideWidget();
    } catch (e) {
      // ignore
    }
  }

  // 2. Hard CSS hide on any bubble elements already in the DOM
  TAWK_BUBBLE_SELECTORS.forEach((sel) => {
    document.querySelectorAll(sel).forEach((el) => {
      try {
        el.style.setProperty('display', 'none', 'important');
        el.style.setProperty('visibility', 'hidden', 'important');
        el.style.setProperty('opacity', '0', 'important');
        el.style.setProperty('pointer-events', 'none', 'important');
      } catch (e) {
        // ignore
      }
    });
  });
}

export default function SupportWidgets() {
  useEffect(() => {
    window.Tawk_API = window.Tawk_API || {};

    // Chain onLoad so we hide the default widget the moment Tawk finishes loading
    const prevOnLoad = window.Tawk_API.onLoad;
    window.Tawk_API.onLoad = function () {
      if (typeof prevOnLoad === 'function') {
        try {
          prevOnLoad();
        } catch (e) {
          // ignore
        }
      }
      hideTawkBubbleNow();
    };

    // Also hide when chat is minimized / closed so bubble never shows
    window.Tawk_API.onChatMinimized = function () {
      hideTawkBubbleNow();
    };
    window.Tawk_API.onChatHidden = function () {
      hideTawkBubbleNow();
    };

    // Load Tawk script once
    loadTawkOnce();

    // Immediate attempt
    hideTawkBubbleNow();

    // MutationObserver — whenever Tawk injects its bubble, hide it instantly
    const observer = new MutationObserver(() => {
      hideTawkBubbleNow();
    });
    observer.observe(document.body, { childList: true, subtree: true });

    // Periodic checks for the first 25 seconds (covers slow network)
    const interval = setInterval(hideTawkBubbleNow, 300);
    const stopTimer = setTimeout(() => clearInterval(interval), 25000);

    return () => {
      observer.disconnect();
      clearInterval(interval);
      clearTimeout(stopTimer);
    };
  }, []);

  return (
    <>
      {/* Bottom-left: Live Support (Tawk.to) */}
      <div className="support-fab-stack support-fab-stack-left">
        <button
          type="button"
          className="support-fab support-fab-live"
          onClick={openLiveChat}
          aria-label="Chat with Live Support"
          title="Live Support"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2z"
              fill="currentColor"
            />
          </svg>
          <span className="support-fab-label">Live Support</span>
        </button>
      </div>

      {/* Bottom-right: Telegram Support */}
      <div className="support-fab-stack support-fab-stack-right">
        <a
          href={TELEGRAM_LINK}
          target="_blank"
          rel="noopener noreferrer"
          className="support-fab support-fab-telegram"
          aria-label={`Telegram support ${TELEGRAM_HANDLE}`}
          title={`Telegram: ${TELEGRAM_HANDLE}`}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M21.5 3.5L2.8 10.7c-1.1.4-1.1 1.5-.1 1.9l4.8 1.5 1.8 5.5c.3.8 1.2.9 1.8.3l2.7-2.5 4.7 3.5c.7.5 1.6.2 1.8-.7l3.1-15.2c.2-1-.6-1.7-1.9-1.5z"
              fill="currentColor"
            />
          </svg>
          <span className="support-fab-label">Telegram</span>
        </a>
      </div>
    </>
  );
}