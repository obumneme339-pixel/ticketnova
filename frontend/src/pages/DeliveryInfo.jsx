import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { SUPPORT_EMAIL, openLiveChat } from '../config/support';

export default function DeliveryInfo() {
  return (
    <div className="trust-page">
      <Seo
        title="Ticket Delivery Information | TicketNova"
        description="How and when TicketNova delivers your tickets after payment verification."
      />

      <section className="trust-hero">
        <div className="trust-hero-content">
          <span className="badge">Delivery</span>
          <h1>Ticket Delivery Information</h1>
          <p>
            Everything you need to know about how your tickets are delivered.
          </p>
        </div>
      </section>

      <div className="container trust-content">
        <div className="trust-grid">
          <div className="trust-card">
            <h3>📩 When Your Tickets Are Sent</h3>
            <p>
              Your tickets are released to you as soon as your payment has
              been verified by our support team. This typically happens shortly
              after payment confirmation.
            </p>
          </div>

          <div className="trust-card">
            <h3>📍 Where They Are Sent</h3>
            <p>
              Tickets are delivered to the email address you entered at
              checkout. Please double-check that spelling — mis-typed addresses
              delay delivery.
            </p>
          </div>

          <div className="trust-card">
            <h3>📂 Always Available in Your Account</h3>
            <p>
              You can also view your booking status, Booking ID, and delivery
              state anytime at <Link to="/my-bookings">My Bookings</Link>.
            </p>
          </div>

          <div className="trust-card">
            <h3>🕐 Missing Delivery?</h3>
            <p>
              Check spam and promotions folders first. If you still can't find
              it, message support with your Booking ID and the email you used
              at checkout.
            </p>
          </div>
        </div>

        <div className="trust-helper-box">
          <h3>What to do next</h3>
          <ul>
            <li>Keep your Booking ID in a safe place</li>
            <li>Make sure your email can receive messages from TicketNova</li>
            <li>
              For help anytime, contact{' '}
              <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> or use
              Live Chat
            </li>
          </ul>
        </div>

        <div className="trust-actions">
          <button type="button" className="btn" onClick={openLiveChat}>
            Open Live Chat
          </button>
          <Link to="/my-bookings" className="btn-outline">
            Go to My Bookings →
          </Link>
        </div>
      </div>
    </div>
  );
}