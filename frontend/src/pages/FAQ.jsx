import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import Seo from '../components/Seo';

const DEFAULT_FAQ = [
  {
    question: 'How do I book tickets on TicketNova?',
    answer:
      "Search or browse for the event you're interested in, pick a ticket tier, choose your quantity, and click Select Tickets. On the next page, enter your email address and confirm your reservation. Your booking is saved with a unique Booking ID in PENDING status until payment is verified.",
  },
  {
    question: 'How does payment work?',
    answer:
      'TicketNova does not charge your card online at checkout. After your booking is created, our support team helps you complete payment through the channel of your choice (Live Chat, Telegram, or Email). Once payment is verified, your booking status changes to CONFIRMED and your tickets are delivered to your email.',
  },
  {
    question: 'When will I receive my tickets?',
    answer:
      'Tickets are sent to the email address you provided at checkout after your payment has been verified. You can also view your booking status anytime under My Bookings in your account.',
  },
  {
    question: 'Can I cancel my booking?',
    answer:
      'Pending bookings can be cancelled at any time from your My Bookings page. Once a booking is CONFIRMED, please contact support to discuss cancellation under our refund policy.',
  },
  {
    question: 'What is the difference between Standard, Premium, VIP and Meet & Greet?',
    answer:
      'Standard tickets offer general seating with full event access. Premium tickets are closer to the stage with faster entry. VIP tickets include front-section seating and lounge access. Meet & Greet packages are official upgrades, offered only for events where the artist has authorised them, and typically include a photo opportunity.',
  },
  {
    question: 'Are there extra fees on top of the ticket price?',
    answer:
      'TicketNova prices are shown in USD and already include applicable service fees — you will not be charged extra fees at payment. The total on your booking summary is the total you will pay.',
  },
  {
    question: "I didn't receive my confirmation — what should I do?",
    answer:
      'Check your spam or promotions folder first. If you still don\'t see anything, contact support via Live Chat or Telegram with your Booking ID and the email you used at checkout.',
  },
  {
    question: 'How do I contact support?',
    answer:
      'You can reach us through Live Chat (bottom of any page), Telegram (@globalmanagementbookings), or email at support@ticketnova.website. We respond during business hours.',
  },
];

export default function FAQ() {
  const [faq, setFaq] = useState(DEFAULT_FAQ);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/settings/public')
      .then((res) => {
        const list = res.data?.faq || [];
        if (Array.isArray(list) && list.length > 0) {
          setFaq(list);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="trust-page">
      <Seo
        title="FAQ | TicketNova"
        description="Find answers to common questions about booking, payment, delivery, and support on TicketNova."
      />

      <section className="trust-hero">
        <div className="trust-hero-content">
          <span className="badge">FAQ</span>
          <h1>Frequently Asked Questions</h1>
          <p>
            Quick answers to the questions we hear most. If yours isn't
            covered here, our support team is one click away.
          </p>
        </div>
      </section>

      <div className="container trust-content">
        {loading ? (
          <p className="muted-text">Loading FAQs...</p>
        ) : (
          <div className="faq-list">
            {faq.map((item, idx) => (
              <details key={idx} className="faq-item">
                <summary>{item.question}</summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        )}

        <div className="trust-actions">
          <Link to="/contact" className="btn">
            Still need help? Contact us
          </Link>
        </div>
      </div>
    </div>
  );
}