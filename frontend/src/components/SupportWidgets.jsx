import { useEffect } from 'react';
import {
  TELEGRAM_LINK,
  TELEGRAM_HANDLE,
  loadTawkOnce,
  openLiveChat,
} from '../config/support';

export default function SupportWidgets() {
  useEffect(() => {
    // 1. Ensure Tawk_API exists and attach onLoad BEFORE loading the script
    window.Tawk_API = window.Tawk_API || {};

    const previousOnLoad = window.Tawk_API.onLoad;
    window.Tawk_API.onLoad = function () {
      if (typeof previousOnLoad === 'function') {
        try {
          previousOnLoad();
        } catch (e) {
          // ignore
        }
      }

      // Hide the default Tawk.to floating launcher
      if (typeof window.Tawk_API.hideWidget === 'function') {
        window.Tawk_API.hideWidget();
      }
    };

    // 2. Load the script only once
    loadTawkOnce();

    // 3. Extra hide attempts in case the script finishes loading later
    const hideDefault = () => {
      if (
        window.Tawk_API &&
        typeof window.Tawk_API.hideWidget === 'function'
      ) {
        window.Tawk_API.hideWidget();
      }
    };

    const timers = [
      setTimeout(hideDefault, 1200),
      setTimeout(hideDefault, 3000),
      setTimeout(hideDefault, 6000),
    ];

    return () => timers.forEach((t) => clearTimeout(t));
  }, []);

  return (
    <>
      {/* Bottom-left: Live Support (Tawk.to) */}
      <button
        type="button"
        className="support-fab support-fab-left"
        onClick={openLiveChat}
        aria-label="Chat with Live Support"
        title="Live Support"
      >
        <svg
          width="19"
          height="19"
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

      {/* Bottom-right: Telegram Support (existing link preserved) */}
      <a
        href={TELEGRAM_LINK}
        target="_blank"
        rel="noopener noreferrer"
        className="support-fab support-fab-right"
        aria-label={`Telegram support ${TELEGRAM_HANDLE}`}
        title={`Telegram: ${TELEGRAM_HANDLE}`}
      >
        <svg
          width="19"
          height="19"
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
    </>
  );
}