import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { SUPPORT_EMAIL, TELEGRAM_LINK, openLiveChat } from '../config/support';

export default function RefundPolicy() {
  return (
    <div className="trust-page">
      <Seo
        title="Refund & Cancellation Policy | TicketNova"
        description="Learn how cancellations and refunds work on TicketNova."
      />

      <section className="trust-hero">
        <div className="trust-hero-content">
          <span className="badge">Policy</span>
          <h1>Refund &amp; Cancellation Policy</h1>
          <p>
            Last updated:{' '}
            {new Date().toLocaleDateString('en-US', {
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </div>
      </section>

      <div className="container trust-content">
        <div className="legal-content">
          <h2>1. Pending Bookings</h2>
          <p>
            Any booking in <strong>PENDING</strong> status can be cancelled at
            any time from your <Link to="/my-bookings">My Bookings</Link> page,
            free of charge. No payment is taken until a booking is verified, so
            there is nothing to refund at this stage.
          </p>

          <h2>2. Confirmed Bookings</h2>
          <p>
            Once a booking is <strong>CONFIRMED</strong>, cancellations are
            subject to availability and the rules of the specific event. To
            request a cancellation, contact support with your Booking ID.
          </p>

          <h2>3. Event Postponed or Cancelled</h2>
          <p>
            If the organiser postpones or cancels an event, our support team
            will contact you at the email address you provided at checkout.
            You'll be offered the option to transfer your booking to a new date
            or receive a refund for the ticket value paid.
          </p>

          <h2>4. How Refunds Are Processed</h2>
          <p>
            Approved refunds are returned to the original payment channel.
            Refunds are handled by our support team once the request is
            reviewed — you'll receive a confirmation message when it is
            processed.
          </p>

          <h2>5. What Is Not Refundable</h2>
          <p>
            Service fees on confirmed bookings, and bookings marked as
            Meet &amp; Greet or other official VIP packages, may not be
            refundable once the payment has been confirmed. Please confirm
            before you finalise a booking.
          </p>

          <h2>6. Contacting Support</h2>
          <p>
            To start a cancellation or refund request, contact us through Live
            Chat,{' '}
            <a href={TELEGRAM_LINK} target="_blank" rel="noopener noreferrer">
              Telegram
            </a>
            , or email <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.
            Please have your Booking ID ready.
          </p>
        </div>

        <div className="trust-actions">
          <button type="button" className="btn" onClick={openLiveChat}>
            Open Live Chat
          </button>
          <a
            href={TELEGRAM_LINK}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-outline"
          >
            Telegram Support →
          </a>
        </div>
      </div>
    </div>
  );
}