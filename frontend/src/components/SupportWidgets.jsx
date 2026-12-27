import { TELEGRAM_LINK, TELEGRAM_HANDLE } from '../config/support';

export default function SupportWidgets() {
  return (
    <a
      href={TELEGRAM_LINK}
      target="_blank"
      rel="noopener noreferrer"
      className="support-fab support-fab-left"
      aria-label={`Telegram support ${TELEGRAM_HANDLE}`}
      title={`Telegram: ${TELEGRAM_HANDLE}`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path
          d="M21.5 3.5L2.8 10.7c-1.1.4-1.1 1.5-.1 1.9l4.8 1.5 1.8 5.5c.3.8 1.2.9 1.8.3l2.7-2.5 4.7 3.5c.7.5 1.6.2 1.8-.7l3.1-15.2c.2-1-.6-1.7-1.9-1.5z"
          fill="currentColor"
        />
      </svg>
      <span className="support-fab-label">Telegram</span>
    </a>
  );
}