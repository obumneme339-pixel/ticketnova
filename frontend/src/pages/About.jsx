import { Link } from 'react-router-dom';
import Seo from '../components/Seo';

export default function About() {
  return (
    <div className="trust-page">
      <Seo
        title="About TicketNova | Live Entertainment Marketplace"
        description="TicketNova is a marketplace for concerts, comedy shows, sports, theatre, festivals, and live entertainment."
      />

      <section className="trust-hero">
        <div className="trust-hero-content">
          <span className="badge">About Us</span>
          <h1>Your Marketplace for Live Entertainment</h1>
          <p>
            TicketNova connects fans with live events across concerts, comedy
            shows, sports, theatre, festivals, and other live experiences.
          </p>
        </div>
      </section>

      <div className="container trust-content">
        <div className="trust-grid">
          <div className="trust-card">
            <h3>🎯 Our Mission</h3>
            <p>
              Make it simple and transparent for fans to discover live events
              and reserve tickets online — with clear pricing, real event
              information, and a support team that responds when you need help.
            </p>
          </div>

          <div className="trust-card">
            <h3>🎟 What We Offer</h3>
            <p>
              Browse upcoming shows by category or search for a specific
              artist, venue, or city. Each event shows real dates, venues, and
              the available ticket tiers — Standard, Premium, VIP, and Meet &amp;
              Greet packages where officially available.
            </p>
          </div>

          <div className="trust-card">
            <h3>🔒 How Booking Works</h3>
            <p>
              When you reserve tickets, your booking is saved as{' '}
              <strong>PENDING</strong> with a unique Booking ID. No payment is
              taken online — our support team verifies payment through the
              channel of your choice. Once payment is confirmed, your tickets
              are released to the email you provided at checkout.
            </p>
          </div>

          <div className="trust-card">
            <h3>💬 Support That Responds</h3>
            <p>
              Reach our team through live chat or Telegram. Share your Booking
              ID and we'll guide you through payment, delivery, or any
              booking question.
            </p>
          </div>
        </div>

        <div className="trust-actions">
          <Link to="/events" className="btn">
            Browse Events
          </Link>
          <Link to="/contact" className="btn-outline">
            Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
}