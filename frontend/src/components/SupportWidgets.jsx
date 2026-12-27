import { useEffect, useState } from 'react';
import { TELEGRAM_LINK } from '../config/support';

export default function SupportWidgets() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('open-ticketnova-support', handler);
    return () => window.removeEventListener('open-ticketnova-support', handler);
  }, []);

  return (
    <div className="support-widget-root">
      {open && (
        <div className="support-toggle-panel">
          <div className="support-panel-header">
            <strong>TicketNova Support</strong>
            <button
              type="button"
              className="support-close-btn"
              onClick={() => setOpen(false)}
              aria-label="Close support"
            >
              ✕
            </button>
          </div>
          <p>
            Need help completing payment or have a question about your booking?
            Message us on Telegram with your Booking ID.
          </p>
          <a
            href={TELEGRAM_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="support-telegram-action"
          >
            Open Telegram Support
          </a>
        </div>
      )}

      <button
        type="button"
        className="support-toggle-bubble"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open support"
        title="Support"
      >
        {open ? (
          <span className="support-close-x">✕</span>
        ) : (
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M21.5 3.5L2.8 10.7c-1.1.4-1.1 1.5-.1 1.9l4.8 1.5 1.8 5.5c.3.8 1.2.9 1.8.3l2.7-2.5 4.7 3.5c.7.5 1.6.2 1.8-.7l3.1-15.2c.2-1-.6-1.7-1.9-1.5z"
              fill="currentColor"
            />
          </svg>
        )}
      </button>
    </div>
  );
}