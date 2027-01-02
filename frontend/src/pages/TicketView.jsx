import { useEffect, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';
import BrandedLoader from '../components/BrandedLoader';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';

function tierLabel(tier) {
  const map = {
    standard: 'Standard',
    premium: 'Premium',
    vip: 'VIP',
    meet_greet: 'Meet & Greet',
  };
  return map[tier] || String(tier || '').charAt(0).toUpperCase() + String(tier || '').slice(1);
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
          width: 360,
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

  // Fall back to snapshot if event populate failed
  const ev = useMemo(() => {
    if (booking?.event && booking.event.title) return booking.event;
    const snap = booking?.eventSnapshot || {};
    if (snap.artistName || snap.eventTitle) {
      return {
        title: snap.eventTitle || snap.artistName,
        date: snap.date,
        venue: {
          name: snap.venueName,
          city: snap.venueCity,
          address: snap.venueAddress,
        },
        artist: snap.artistName ? { name: snap.artistName } : null,
        category: snap.categoryName ? { name: snap.categoryName } : null,
      };
    }
    return {};
  }, [booking]);

  const formattedDate = useMemo(() => {
    if (!ev.date) return '';
    return new Date(ev.date).toLocaleString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }, [ev.date]);

  const downloadPdf = async () => {
    if (!booking || booking.status !== 'confirmed') return;
    setDownloading(true);
    try {
      const issued = booking.issuedTickets || [];
      if (issued.length === 0) {
        alert('No issued tickets found. Refresh and try again.');
        return;
      }

      const artistName = ev.artist?.name || ev.title || 'Live Event';
      const eventTitle = ev.title || artistName;
      const venueName = ev.venue?.name || '';
      const venueCity = ev.venue?.city || '';
      const venueAddress = ev.venue?.address || '';
      const customerName = booking.user?.name || 'Guest';
      const bookingRef = String(booking._id);

      const dateStr = ev.date
        ? new Date(ev.date).toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          })
        : '';

      const timeStr = ev.date
        ? new Date(ev.date).toLocaleTimeString('en-US', {
            hour: 'numeric',
            minute: '2-digit',
          })
        : '';

      const doc = new jsPDF({ unit: 'pt', format: 'a4', orientation: 'landscape' });
      const pageW = doc.internal.pageSize.getWidth(); // 842
      const pageH = doc.internal.pageSize.getHeight(); // 595

      const ticketW = 760;
      const ticketH = 320;
      const stubW = 200;
      const mainW = ticketW - stubW;
      const ticketX = (pageW - ticketW) / 2;
      const ticketY = (pageH - ticketH) / 2;

      issued.forEach((ticket, idx) => {
        if (idx > 0) doc.addPage();

        // ===== MAIN TICKET SECTION =====
        // Background
        doc.setFillColor(11, 20, 48);
        doc.rect(ticketX, ticketY, mainW, ticketH, 'F');

        // Purple top accent bar
        doc.setFillColor(124, 58, 237);
        doc.rect(ticketX, ticketY, mainW, 6, 'F');

        // Decorative purple glow (subtle)
        doc.setFillColor(18, 28, 66);
        doc.circle(ticketX + mainW - 80, ticketY + ticketH - 60, 90, 'F');

        // Branding top-left
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(14);
        doc.text('TICKET', ticketX + 24, ticketY + 36);
        doc.setTextColor(147, 197, 253);
        doc.text('NOVA', ticketX + 24 + 48, ticketY + 36);

        // Category pill top-right
        const tierTxt = tierLabel(ticket.tier).toUpperCase();
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        const tierW = doc.getTextWidth(tierTxt) + 22;
        doc.setFillColor(124, 58, 237);
        doc.roundedRect(
          ticketX + mainW - tierW - 20,
          ticketY + 22,
          tierW,
          22,
          11,
          11,
          'F'
        );
        doc.setTextColor(255, 255, 255);
        doc.text(
          tierTxt,
          ticketX + mainW - 20 - tierW / 2,
          ticketY + 37,
          { align: 'center' }
        );

        // Artist name (large)
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(38);
        const artistLines = doc.splitTextToSize(
          String(artistName).toUpperCase(),
          mainW - 48
        );
        let y = ticketY + 96;
        doc.text(artistLines, ticketX + 24, y);
        y += artistLines.length * 42;

        // Event title
        doc.setFontSize(15);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(200, 210, 230);
        doc.text(eventTitle, ticketX + 24, y);
        y += 24;

        // Divider
        doc.setDrawColor(60, 80, 120);
        doc.setLineWidth(0.6);
        doc.line(ticketX + 24, y, ticketX + mainW - 24, y);
        y += 18;

        // Two columns: Date | Venue
        const colW = (mainW - 48) / 2;

        doc.setTextColor(147, 197, 253);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.text('DATE & TIME', ticketX + 24, y);
        doc.text('VENUE', ticketX + 24 + colW + 14, y);

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        doc.text(dateStr || '—', ticketX + 24, y + 18);
        doc.text(timeStr, ticketX + 24, y + 34);

        const venueText = `${venueName}${venueCity ? ', ' + venueCity : ''}`;
        const venueLines = doc.splitTextToSize(
          venueText || '—',
          colW - 14
        );
        doc.text(venueLines, ticketX + 24 + colW + 14, y + 18);
        if (venueAddress) {
          doc.setTextColor(180, 195, 215);
          doc.setFontSize(9);
          doc.text(venueAddress, ticketX + 24 + colW + 14, y + 34);
        }

        y += 60;

        // Bottom row: Attendee | Booking Ref | Price
        doc.setTextColor(147, 197, 253);
        doc.setFontSize(8);
        doc.setFont('helvetica', 'bold');
        doc.text('ATTENDEE', ticketX + 24, y);
        doc.text('BOOKING REF', ticketX + 24 + colW + 14, y);
        doc.text('PRICE', ticketX + mainW - 24, y, { align: 'right' });

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        doc.text(customerName, ticketX + 24, y + 18);

        doc.setFont('courier', 'bold');
        doc.setFontSize(9);
        doc.text(
          bookingRef.slice(-12).toUpperCase(),
          ticketX + 24 + colW + 14,
          y + 18
        );

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(13);
        doc.setTextColor(251, 191, 36);
        doc.text(
          `$${Number(ticket.price || 0).toLocaleString()}`,
          ticketX + mainW - 24,
          y + 18,
          { align: 'right' }
        );

        // ===== PERFORATION & NOTCHES =====
        const stubX = ticketX + mainW;

        // Fill perforation with a slightly lighter strip
        doc.setFillColor(15, 25, 55);
        doc.rect(stubX, ticketY, stubW, ticketH, 'F');

        // Purple accent bar on stub
        doc.setFillColor(124, 58, 237);
        doc.rect(stubX, ticketY, stubW, 6, 'F');

        // Dashed perforation line
        doc.setDrawColor(120, 140, 180);
        doc.setLineWidth(1);
        doc.setLineDashPattern([5, 5], 0);
        doc.line(stubX, ticketY + 6, stubX, ticketY + ticketH);
        doc.setLineDashPattern([], 0);

        // Semicircular notches at top & bottom
        doc.setFillColor(255, 255, 255);
        doc.circle(stubX, ticketY, 9, 'F');
        doc.circle(stubX, ticketY + ticketH, 9, 'F');
        // Cover the white notches with ticket colour so they look like cut-outs
        // We use the page background colour instead - but since page is white
        // we keep the white notches to look like the ticket was torn.

        // ===== STUB CONTENT =====
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(10);
        doc.text('TICKET', stubX + 16, ticketY + 34);
        doc.setTextColor(147, 197, 253);
        doc.text('NOVA', stubX + 16 + 34, ticketY + 34);

        doc.setTextColor(147, 197, 253);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.text('TICKET NUMBER', stubX + 16, ticketY + 54);

        doc.setTextColor(255, 255, 255);
        doc.setFont('courier', 'bold');
        doc.setFontSize(11);
        doc.text(ticket.code, stubX + 16, ticketY + 70);

        // QR code
        const qrData = qrMap[ticket.code];
        const qrSize = 120;
        const qrX = stubX + (stubW - qrSize) / 2;
        const qrY = ticketY + 88;

        doc.setFillColor(255, 255, 255);
        doc.roundedRect(qrX - 6, qrY - 6, qrSize + 12, qrSize + 12, 8, 8, 'F');
        if (qrData) {
          doc.addImage(qrData, 'PNG', qrX, qrY, qrSize, qrSize);
        }

        // Category & price in stub
        doc.setTextColor(147, 197, 253);
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.text('CATEGORY', stubX + 16, ticketY + 232);
        doc.text('PRICE', stubX + stubW - 16, ticketY + 232, { align: 'right' });

        doc.setTextColor(255, 255, 255);
        doc.setFontSize(11);
        doc.text(tierLabel(ticket.tier), stubX + 16, ticketY + 248);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(251, 191, 36);
        doc.text(
          `$${Number(ticket.price || 0).toLocaleString()}`,
          stubX + stubW - 16,
          ticketY + 248,
          { align: 'right' }
        );

        // ADMIT ONE pill
        doc.setFillColor(124, 58, 237);
        doc.roundedRect(stubX + 16, ticketY + ticketH - 44, stubW - 32, 26, 5, 5, 'F');
        doc.setTextColor(255, 255, 255);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(11);
        doc.text('ADMIT ONE', stubX + stubW / 2, ticketY + ticketH - 27, {
          align: 'center',
        });

        // ===== FOOTER LINE (outside ticket) =====
        doc.setTextColor(100, 120, 160);
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8);
        doc.text(
          `Ticket ${idx + 1} of ${issued.length}  •  TicketNova  •  ticketnova.website  •  Valid for one-time entry`,
          pageW / 2,
          ticketY + ticketH + 22,
          { align: 'center' }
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
            <strong>{formattedDate || '—'}</strong>
          </div>
          <div className="ticket-event-venue">
            <span className="info-label">VENUE</span>
            <strong>{ev.venue?.name || '—'}</strong>
            <p className="muted-text">
              {ev.venue?.address ? `${ev.venue.address}, ` : ''}
              {ev.venue?.city || ''}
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
                    <p className="ticket-stub-date">📅 {formattedDate || '—'}</p>
                    <p className="ticket-stub-venue">
                      📍 {ev.venue?.name || '—'}
                      {ev.venue?.city ? `, ${ev.venue.city}` : ''}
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