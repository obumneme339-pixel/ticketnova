import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import Seo from '../components/Seo';

const DEFAULT_TERMS = [
  {
    heading: '1. Acceptance of Terms',
    body: 'By accessing or using TicketNova (the "Site"), you agree to these Terms & Conditions. If you do not agree, please do not use the Site.',
  },
  {
    heading: '2. Use of the Site',
    body: 'TicketNova is an online marketplace that helps customers discover live events and reserve tickets. You must be at least 18 years old to make a booking.',
  },
  {
    heading: '3. Account Responsibilities',
    body: 'You are responsible for maintaining the confidentiality of your account credentials and for all activity that occurs under your account. Notify us immediately if you suspect unauthorised access.',
  },
  {
    heading: '4. Booking Process',
    body: 'When you place a reservation, it is saved with PENDING status and a unique Booking ID. A booking is only CONFIRMED after payment has been verified by our support team. TicketNova does not store or process card details online; payment is completed through a separate agreed channel.',
  },
  {
    heading: '5. Pricing and Fees',
    body: 'All prices are displayed in US Dollars (USD). Ticket prices shown on the Site include applicable service fees. The total shown on your booking summary is the total you will pay.',
  },
  {
    heading: '6. Ticket Delivery',
    body: 'After payment is verified, your tickets are delivered to the email address provided at checkout. You can also view your booking status and Booking ID under My Bookings.',
  },
  {
    heading: '7. Cancellations and Refunds',
    body: 'Pending bookings can be cancelled at any time through My Bookings. Confirmed bookings fall under our Refund Policy. Please review the Refund Policy page for details.',
  },
  {
    heading: '8. Acceptable Use',
    body: 'You agree not to misuse the Site, attempt to access administrative areas without authorisation, or use it for fraudulent purposes.',
  },
  {
    heading: '9. Limitation of Liability',
    body: 'TicketNova is not the organiser of events listed on the Site. We act as an intermediary between you and the event provider. In case of event postponements or cancellations, our team will contact you regarding available options.',
  },
  {
    heading: '10. Changes to These Terms',
    body: 'We may update these Terms at any time. Continued use of the Site after changes constitutes acceptance of the revised Terms.',
  },
  {
    heading: '11. Contact',
    body: 'For questions about these Terms, please contact our support team via Live Chat, Telegram, or email at support@ticketnova.website.',
  },
];

export default function Terms() {
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/settings/public')
      .then((res) => setContent(res.data?.terms || ''))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="trust-page">
      <Seo
        title="Terms & Conditions | TicketNova"
        description="Read the Terms & Conditions that govern your use of TicketNova."
      />

      <section className="trust-hero">
        <div className="trust-hero-content">
          <span className="badge">Legal</span>
          <h1>Terms &amp; Conditions</h1>
          <p>Last updated: {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</p>
        </div>
      </section>

      <div className="container trust-content">
        <div className="legal-content">
          {loading ? (
            <p className="muted-text">Loading...</p>
          ) : content && content.trim().length > 0 ? (
            content.split('\n').map((line, i) =>
              line.trim() ? <p key={i}>{line}</p> : null
            )
          ) : (
            DEFAULT_TERMS.map((s, i) => (
              <div key={i}>
                <h2>{s.heading}</h2>
                <p>{s.body}</p>
              </div>
            ))
          )}
        </div>

        <div className="trust-helper-box">
          <p>
            <strong>Note:</strong> This is a general template provided for
            convenience. For your specific business setup, have a qualified
            legal advisor review before publishing.
          </p>
        </div>

        <div className="trust-actions">
          <Link to="/privacy" className="btn-outline">Privacy Policy</Link>
          <Link to="/refund-policy" className="btn-outline">Refund Policy</Link>
          <Link to="/contact" className="btn">Contact Support</Link>
        </div>
      </div>
    </div>
  );
}