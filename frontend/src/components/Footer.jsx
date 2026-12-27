import { useLanguage } from '../context/LanguageContext';

export default function Footer() {
  const { t } = useLanguage();

  const openSupport = () => {
    window.dispatchEvent(new CustomEvent('open-ticketnova-support'));
  };

  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <div className="logo">
            TICKET<span>NOVA</span>
          </div>
          <p style={{ marginTop: '8px' }}>{t('footerDesc')}</p>
        </div>

        <div>
          <h4>{t('supportTitleShort')}</h4>
          <button type="button" className="footer-support-btn" onClick={openSupport}>
            Contact Support
          </button>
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