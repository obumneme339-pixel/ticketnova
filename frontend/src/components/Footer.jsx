import { useLanguage } from '../context/LanguageContext';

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

        <div>
          <h4>{t('supportTitleShort')}</h4>
          <p>Email: support@ticketnova.com</p>
          <p>WhatsApp: +1 (800) 555-0199</p>
        </div>

        <div>
          <h4>{t('quickLinks')}</h4>
          <p>{t('home')}</p>
          <p>{t('events')}</p>
          <p>{t('myBookings')}</p>
        </div>
      </div>

      <p className="footer-copy">
        © {new Date().getFullYear()} TicketNova. {t('rights')} {t('resaleNotice')}
      </p>
    </footer>
  );
}