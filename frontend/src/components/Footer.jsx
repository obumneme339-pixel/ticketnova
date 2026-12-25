export default function Footer() {
  return (
    <footer className="footer">
      <div className="footer-inner">
        <div>
          <div className="logo">
            TICKET<span>NOVA</span>
          </div>
          <p style={{ color: '#94a3b8', fontSize: '13px', marginTop: '8px' }}>
            Concerts, comedy, sports, theatre, and festivals — all in one place.
          </p>
        </div>

        <div>
          <h4>Support</h4>
          <p>Email: support@ticketnova.com</p>
          <p>WhatsApp: +1 (800) 555-0199</p>
        </div>

        <div>
          <h4>Quick Links</h4>
          <p>Home</p>
          <p>Events</p>
          <p>My Bookings</p>
        </div>
      </div>

      <p className="footer-copy">
        © {new Date().getFullYear()} TicketNova. All rights reserved. All resale
        ticket prices may be above or below face value.
      </p>
    </footer>
  );
}