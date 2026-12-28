import { useLanguage } from '../context/LanguageContext';
import {
  TELEGRAM_LINK,
  TELEGRAM_HANDLE,
  openLiveChat,
} from '../config/support';

export default function Footer() {
  const { t } = useLanguage();

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <div className="logo">
            TICKET<span>NOVA</span>
          </div>
          <p style={{ marginTop: '8px' }}>{t('footerDesc')}</p>
        </div>

        <div className="footer-support-col">
          <h4>{t('supportTitleShort')}</h4>

          <div className="footer-support-actions">
            <button
              type="button"
              className="footer-support-btn"
              onClick={openLiveChat}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2z"
                  fill="currentColor"
                />
              </svg>
              Chat with Live Support
            </button>

            <a
              href={TELEGRAM_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="footer-support-btn"
              aria-label={`Telegram support ${TELEGRAM_HANDLE}`}
              title="Telegram Support"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M21.5 3.5L2.8 10.7c-1.1.4-1.1 1.5-.1 1.9l4.8 1.5 1.8 5.5c.3.8 1.2.9 1.8.3l2.7-2.5 4.7 3.5c.7.5 1.6.2 1.8-.7l3.1-15.2c.2-1-.6-1.7-1.9-1.5z"
                  fill="currentColor"
                />
              </svg>
              Telegram Support
            </a>
          </div>
        </div>

        <div>
          <h4>{t('quickLinks')}</h4>
          <p>{t('home')}</p>
          <p>{t('events')}</p>
          <p>{t('myBookings')}</p>
        </div>
      </div>

      <p className="footer-copy">
        © {new Date().getFullYear()} TicketNova. {t('rights')}{' '}
        {t('resaleNotice')}
      </p>
    </footer>
  );
}