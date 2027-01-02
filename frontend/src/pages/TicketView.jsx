import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import BrandedLoader from '../components/BrandedLoader';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';

function tierLabel(tier) {
  return tier === 'meet_greet'
    ? 'Meet & Greet'
    : String(tier || '').charAt(0).toUpperCase() + String(tier || '').slice(1);
}

export default function TicketView() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [qrMap, setQrMap] = useState({});
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .get(`/bookings/${id}`)
      .then((res) => {
        if (active) setBooking(res.data.booking);
      })
      .catch((err) => {
        if (active)
          setError(err.response?.data?.message || 'Could not load ticket');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id]);

  // Generate QR for each issued ticket
  useEffect(() => {
    if (!booking) return;
    const tickets = booking.issuedTickets || [];
    const codes = tickets.map((t) => t.code);
    if (codes.length === 0) {
      setQrMap({});
      return;
    }
    const verifyBase = `${window.location.origin}/verify/`;
    Promise.all(
      codes.map((code) =>
        QRCode.toDataURL(verifyBase + code, {
          width: 320,
          margin: 1,
          color: { dark: '#0b1430', light: '#ffffff' },
        })
      )
    )
      .then((urls) => {
        const map = {};
        codes.forEach((code, i) => {
          map[code] = urls[i];
        });
        setQrMap(map);
      })
      .catch(() => {});
  }, [booking]);

  const formattedDate = useMemo(() => {
    if (!booking?.event?.date) return '';
    return new Date(booking.event.date).toLocaleString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }, [booking]);

  const downloadPdf = async () => {
    if (!booking || booking.status !== 'confirmed') return;
    setDownloading(true);
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageW = doc.internal.pageSize.getWidth();
      const pageH = doc.internal.pageSize.getHeight();
      const issued = booking.issuedTickets || [];

      if (issued.length === 0) {
        alert('No issued tickets found. Refresh and try again.');
        return;
      }

      const ev = booking.event || {};
      const artistName = ev.artist?.name || ev.title || 'Live Event';
      const eventTitle = ev.title || artistName;
      const venueName = ev.venue?.name || '';
      const venueCity = ev.venue?.city || '';
      const venueAddress = ev.venue?.address || '';
      const customerName = booking.user?.name || 'Guest';
      const bookingRef = String(booking._id);

      issued.forEach((ticket, idx) => {
        if (idx > 0) doc.addPage();

        // ---------- Header bar ----------
        doc.setFillColor(11, 20, 48);
        doc.rect(0, 0, pageW, 96, 'F');

        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(26);
        doc.text('TICKETNOVA', 40, 48);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(180, 200, 220);
        doc.text('E-TICKET / BOOKING CONFIRMATION', 40, 68);

        // Status pill (green)
        const status = String(booking.status || '').toUpperCase();
        doc.setFillColor(34, 197, 94);
        doc.roundedRect(pageW - 145, 34, 105, 26, 12, 12, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(status, pageW - 92, 51, { align: 'center' });

        // ---------- Artist name (big) ----------
        doc.setTextColor(100, 116, 139);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text('ARTIST', 40, 140);

        doc.setTextColor(11, 20, 48);
        doc.setFontSize(32);
        doc.setFont('helvetica', 'bold');
        const artistLines = doc.splitTextToSize(artistName, pageW - 80);
        doc.text(artistLines, 40, 178);
        let y = 178 + artistLines.length * 34;

        // Event title
        doc.setTextColor(100, 116, 139);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'normal');
        const titleLines = doc.splitTextToSize(eventTitle, pageW - 80);
        doc.text(titleLines, 40, y);
        y += titleLines.length * 18 + 18;

        // ---------- Date & venue block ----------
        doc.setDrawColor(226, 232, 240);
        doc.setLineWidth(1);
        doc.line(40, y, pageW - 40, y);
        y += 22;

        // Left column: Date
        doc.setTextColor(100, 116, 139);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text('DATE & TIME', 40, y);
        doc.setTextColor(11, 20, 48);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        const dateLines = doc.splitTextToSize(formattedDate || '—', (pageW - 80) / 2 - 20);
        doc.text(dateLines, 40, y + 18);

        // Right column: Venue
        doc.setTextColor(100, 116, 139);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text('VENUE', pageW / 2 + 10, y);
        doc.setTextColor(11, 20, 48);
        doc.setFontSize(12);
        doc.setFont('helvetica', 'normal');
        const venueText = `${venueName}\n${venueAddress ? venueAddress + ', ' : ''}${venueCity}`;
        const venueLines = doc.splitTextToSize(venueText, (pageW - 80) / 2 - 20);
        doc.text(venueLines, pageW / 2 + 10, y + 18);

        y += 90;

        // ---------- Ticket info block ----------
        doc.setDrawColor(226, 232, 240);
        doc.line(40, y, pageW - 40, y);
        y += 22;

        doc.setTextColor(100, 116, 139);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text('TICKET CATEGORY', 40, y);
        doc.text('TICKET NUMBER', pageW / 2 + 10, y);
        doc.text('PRICE', pageW - 40, y, { align: 'right' });

        doc.setTextColor(11, 20, 48);
        doc.setFontSize(14);
        doc.setFont('helvetica', 'bold');
        doc.text(tierLabel(ticket.tier), 40, y + 20);
        doc.text(
          `${idx + 1} of ${issued.length}`,
          pageW / 2 + 10,
          y + 20
        );
        doc.text(
          `$${Number(ticket.price || 0).toLocaleString()}`,
          pageW - 40,
          y + 20,
          { align: 'right' }
        );

        y += 50;

        // ---------- QR code block ----------
        const qrData = qrMap[ticket.code];
        const qrSize = 200;
        const qrX = (pageW - qrSize) / 2;
        const qrY = y;

        doc.setFillColor(248, 250, 252);
        doc.roundedRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 80, 10, 10, 'F');

        if (qrData) {
          doc.addImage(qrData, 'PNG', qrX, qrY, qrSize, qrSize);
        }

        doc.setTextColor(11, 20, 48);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.text('SCAN TO VERIFY TICKET', pageW / 2, qrY + qrSize + 20, {
          align: 'center',
        });

        doc.setFont('courier', 'bold');
        doc.setFontSize(11);
        doc.setTextColor(100, 116, 139);
        doc.text(ticket.code, pageW / 2, qrY + qrSize + 38, {
          align: 'center',
        });

        y = qrY + qrSize + 70;

        // ---------- Booking info ----------
        doc.setDrawColor(226, 232, 240);
        doc.line(40, y, pageW - 40, y);
        y += 20;

        doc.setTextColor(100, 116, 139);
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.text('BOOKING REFERENCE', 40, y);
        doc.text('CUSTOMER', pageW / 2 + 10, y);

        doc.setTextColor(11, 20, 48);
        doc.setFont('courier', 'normal');
        doc.setFontSize(10);
        const bookingRefShort = bookingRef.length > 28 ? bookingRef.slice(0, 28) + '…' : bookingRef;
        doc.text(bookingRefShort, 40, y + 16);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(12);
        doc.text(customerName, pageW / 2 + 10, y + 16);

        y += 46;

        // ---------- Footer ----------
        doc.setFillColor(11, 20, 48);
        doc.rect(0, pageH - 72, pageW, 72, 'F');

        doc.setTextColor(180, 200, 220);
        doc.setFontSize(9);
        doc.text(
          'ADMIT ONE  •  Present this ticket at entry. Valid for one-time check-in only.',
          40,
          pageH - 44
        );
        doc.text(
          'TicketNova — https://www.ticketnova.website',
          40,
          pageH - 26
        );
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text(
          `TICKET ${idx + 1} / ${issued.length}`,
          pageW - 40,
          pageH - 44,
          { align: 'right' }
        );
      });

      doc.save(`TicketNova-${bookingRef.slice(-6)}-${issued.length}tkt.pdf`);
    } finally {
      setDownloading(false);
    }
  };

  if (loading) {
    return (
      <div className="container" style={{ padding: '60px 20px' }}>
        <BrandedLoader text="Loading your ticket..." />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="container">
        <p className="error-text">{error || 'Ticket not found'}</p>
        <Link to="/my-bookings" className="btn" style={{ marginTop: '12px' }}>
          Back to My Bookings
        </Link>
      </div>
    );
  }

  const ev = booking.event || {};
  const artistName = ev.artist?.name || ev.title || 'Live Event';
  const eventTitle = ev.title || artistName;
  const issued = booking.issuedTickets || [];
  const isConfirmed = booking.status === 'confirmed';
  const ticketCount = booking.items?.reduce(
    (s, it) => s + (Number(it.quantity) || 0),
    0
  );

  return (
    <div className="container ticket-view-container">
      <Link to="/my-bookings" className="back-link">
        ← Back to My Bookings
      </Link>

      {/* Event banner */}
      <div className="ticket-event-header">
        <div className="ticket-event-header-left">
          <span className={`status-badge status-${booking.status}`}>
            {String(booking.status || '').toUpperCase()}
          </span>
          <h1>{artistName}</h1>
          <p className="ticket-event-subtitle">{eventTitle}</p>
        </div>
        <div className="ticket-event-header-right">
          <div className="ticket-event-date">
            <span className="info-label">DATE &amp; TIME</span>
            <strong>{formattedDate}</strong>
          </div>
          <div className="ticket-event-venue">
            <span className="info-label">VENUE</span>
            <strong>{ev.venue?.name}</strong>
            <p className="muted-text">
              {ev.venue?.address ? `${ev.venue.address}, ` : ''}
              {ev.venue?.city}
            </p>
          </div>
        </div>
      </div>

      {!isConfirmed && (
        <div className="ticket-pending-notice">
          <strong>Booking status: {String(booking.status).toUpperCase()}</strong>
          <p>
            Your ticket becomes valid after our support team verifies payment.
            You will be able to view the QR code and download the PDF once the
            booking is <strong>CONFIRMED</strong>.
          </p>
        </div>
      )}

      {/* Issued ticket stubs */}
      {isConfirmed && issued.length > 0 && (
        <>
          <div className="ticket-stubs-row">
            {issued.map((ticket, idx) => {
              const verifyUrl = `${window.location.origin}/verify/${ticket.code}`;
              return (
                <div key={ticket.code} className="ticket-stub">
                  <div className="ticket-stub-main">
                    <div className="ticket-stub-top">
                      <span className="ticket-stub-number">
                        TICKET {idx + 1} / {issued.length}
                      </span>
                      <span className="ticket-stub-tier">
                        {tierLabel(ticket.tier)}
                      </span>
                    </div>
                    <h3 className="ticket-stub-artist">{artistName}</h3>
                    <p className="ticket-stub-event">{eventTitle}</p>
                    <p className="ticket-stub-date">📅 {formattedDate}</p>
                    <p className="ticket-stub-venue">
                      📍 {ev.venue?.name}, {ev.venue?.city}
                    </p>
                    <div className="ticket-stub-meta">
                      <div>
                        <span className="info-label">BOOKING REF</span>
                        <code>{String(booking._id).slice(-12).toUpperCase()}</code>
                      </div>
                      <div>
                        <span className="info-label">TICKET ID</span>
                        <code>{ticket.code}</code>
                      </div>
                      <div>
                        <span className="info-label">PRICE</span>
                        <strong>
                          ${Number(ticket.price || 0).toLocaleString()}
                        </strong>
                      </div>
                      <div>
                        <span className="info-label">CUSTOMER</span>
                        <strong>{booking.user?.name || 'Guest'}</strong>
                      </div>
                    </div>
                    {ticket.checkedIn && (
                      <p className="ticket-checked-in">
                        ⚠ Already used — checked in{' '}
                        {new Date(ticket.checkedInAt).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <div className="ticket-stub-perf" />

                  <div className="ticket-stub-qr">
                    {qrMap[ticket.code] ? (
                      <img
                        src={qrMap[ticket.code]}
                        alt="Ticket QR code"
                        className="ticket-qr-img"
                      />
                    ) : (
                      <div className="ticket-qr-placeholder">
                        Generating QR...
                      </div>
                    )}
                    <small>Scan to verify</small>
                    <code className="ticket-qr-code">{ticket.code}</code>
                    <a
                      href={verifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ticket-verify-link"
                    >
                      Open verification page →
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="ticket-actions-row">
            <button
              type="button"
              className="btn"
              onClick={downloadPdf}
              disabled={downloading}
            >
              {downloading
                ? 'Generating PDF...'
                : `⬇ Download PDF Tickets (${issued.length})`}
            </button>
            <Link to="/my-bookings" className="btn-outline">
              Back to My Bookings
            </Link>
          </div>

          <p className="ticket-total-line">
            <strong>Total paid:</strong> $
            {Number(booking.totalAmount || 0).toLocaleString()} ({ticketCount}{' '}
            {ticketCount === 1 ? 'ticket' : 'tickets'})
          </p>
        </>
      )}

      {isConfirmed && issued.length === 0 && (
        <div className="ticket-pending-notice">
          <strong>Preparing your tickets...</strong>
          <p>Refresh in a moment — your ticket stubs are being generated.</p>
        </div>
      )}
    </div>
  );
}