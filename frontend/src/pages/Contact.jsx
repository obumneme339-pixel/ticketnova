import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import {
  SUPPORT_EMAIL,
  TELEGRAM_LINK,
  openLiveChat,
} from '../config/support';

export default function Contact() {
  return (
    <div className="trust-page">
      <Seo
        title="Contact TicketNova Support"
        description="Get in touch with TicketNova support via live chat, Telegram, or email."
      />

      <section className="trust-hero">
        <div className="trust-hero-content">
          <span className="badge">Contact Us</span>
          <h1>We're Here to Help</h1>
          <p>
            Our support team can assist with bookings, payment, ticket
            delivery, cancellations, and general questions.
          </p>
        </div>
      </section>

      <div className="container trust-content">
        <div className="trust-grid">
          <div className="trust-card">
            <h3>💬 Live Chat</h3>
            <p>
              Fastest way to reach us. Chat is available during our support
              hours and open in your browser — no signup required.
            </p>
            <button
              type="button"
              className="btn"
              style={{ marginTop: '12px' }}
              onClick={openLiveChat}
            >
              Open Live Chat
            </button>
          </div>

          <div className="trust-card">
            <h3>📨 Telegram Support</h3>
            <p>
              Message us on Telegram with your Booking ID and the email you
              used at checkout. We'll guide you through payment and delivery.
            </p>
            <a
              href={TELEGRAM_LINK}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-outline"
              style={{ marginTop: '12px', display: 'inline-block' }}
            >
              Open Telegram Support →
            </a>
          </div>

          <div className="trust-card">
            <h3>✉️ Email</h3>
            <p>
              Send us an email with your Booking ID and any questions. We
              reply from the same address on business days.
            </p>
            <a
              href={`mailto:${SUPPORT_EMAIL}`}
              className="btn-outline"
              style={{ marginTop: '12px', display: 'inline-block' }}
            >
              {SUPPORT_EMAIL}
            </a>
          </div>

          <div className="trust-card">
            <h3>❓ Common Questions</h3>
            <p>
              Many booking and payment questions are answered in our FAQ. It's
              the quickest way to get clarity on how TicketNova works.
            </p>
            <Link
              to="/faq"
              className="btn-outline"
              style={{ marginTop: '12px', display: 'inline-block' }}
            >
              Read the FAQ →
            </Link>
          </div>
        </div>

        <div className="trust-helper-box">
          <h3>Before you contact support</h3>
          <p>
            To help us resolve your question faster, please include:
          </p>
          <ul>
            <li>Your <strong>Booking ID</strong> (visible in <Link to="/my-bookings">My Bookings</Link>)</li>
            <li>The <strong>email address</strong> you entered at checkout</li>
            <li>The <strong>event name</strong> and date you were booking</li>
          </ul>
        </div>
      </div>
    </div>
  );
}