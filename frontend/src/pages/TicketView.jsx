import { useEffect, useState } from 'react';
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
  const [qrDataUrl, setQrDataUrl] = useState('');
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
        if (active) setError(err.response?.data?.message || 'Could not load ticket');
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
    const verifyUrl = `${window.location.origin}/verify/${booking._id}`;
    QRCode.toDataURL(verifyUrl, {
      width: 300,
      margin: 1,
      color: { dark: '#0b1430', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => {});
  }, [booking]);

  const downloadPdf = async () => {
    if (!booking || booking.status !== 'confirmed') return;
    setDownloading(true);
    try {
      const doc = new jsPDF({ unit: 'pt', format: 'a4' });
      const pageWidth = doc.internal.pageSize.getWidth();
      doc.setFillColor(11, 20, 48);
      doc.rect(0, 0, pageWidth, 96, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(22);
      doc.text('TICKETNOVA', 40, 52);
      doc.setFontSize(11);
      doc.text('E-Ticket / Booking Confirmation', 40, 72);

      doc.setTextColor(15, 23, 42);
      const eventTitle = booking.event?.title || 'Event';
      const titleLines = doc.splitTextToSize(eventTitle, pageWidth - 80);
      doc.setFontSize(18);
      doc.text(titleLines, 40, 130);

      let y = 130 + titleLines.length * 22 + 8;
      doc.setFontSize(11);

      const dateStr = booking.event?.date
        ? new Date(booking.event.date).toLocaleString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })
        : '';

      const rows = [
        `Booking ID: ${booking._id}`,
        `Status: ${String(booking.status || '').toUpperCase()}`,
        `Artist: ${booking.event?.artist?.name || ''}`,
        `Date: ${dateStr}`,
        `Venue: ${booking.event?.venue?.name || ''}, ${booking.event?.venue?.city || ''}`,
        `Delivery Email: ${booking.contactEmail || ''}`,
      ];

      rows.forEach((r) => {
        const lines = doc.splitTextToSize(r, pageWidth - 80);
        doc.text(lines, 40, y);
        y += lines.length * 16 + 4;
      });

      y += 8;
      doc.setFontSize(13);
      doc.text('Tickets', 40, y);
      y += 18;
      doc.setFontSize(11);

      (booking.items || []).forEach((it) => {
        doc.text(
          `${it.quantity} × ${tierLabel(it.tier)} — $${Number(
            it.price || 0
          ).toLocaleString()} each`,
          40,
          y
        );
        y += 16;
      });

      y += 10;
      doc.setFontSize(14);
      doc.text(
        `Total: $${Number(booking.totalAmount || 0).toLocaleString()} USD`,
        40,
        y
      );

      if (qrDataUrl) {
        doc.addImage(qrDataUrl, 'PNG', pageWidth - 200, y + 20, 150, 150);
        doc.setFontSize(9);
        doc.text('Scan to verify ticket', pageWidth - 200, y + 182);
      }

      doc.setFontSize(9);
      doc.setTextColor(100, 116, 139);
      doc.text('TicketNova — https://www.ticketnova.website', 40, 800);

      doc.save(`TicketNova-Ticket-${String(booking._id).slice(-6)}.pdf`);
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

  const formattedDate = booking.event?.date
    ? new Date(booking.event.date).toLocaleString('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        hour: 'numeric',
        minute: '2-digit',
      })
    : '';

  return (
    <div className="container">
      <Link to="/my-bookings" className="back-link">
        ← Back to My Bookings
      </Link>

      <div className="ticket-view-card">
        <div>
          <span className={`status-badge status-${booking.status}`}>
            {String(booking.status || '').toUpperCase()}
          </span>

          <h1 style={{ fontSize: '24px', margin: '10px 0 4px' }}>
            {booking.event?.title || 'Event'}
          </h1>
          {booking.event?.artist?.name && (
            <p style={{ color: '#c4b5fd', fontWeight: 700 }}>
              {booking.event.artist.name}
            </p>
          )}

          <p className="muted-text" style={{ marginTop: '8px' }}>
            📅 {formattedDate}
          </p>
          <p className="muted-text">
            📍 {booking.event?.venue?.name}, {booking.event?.venue?.city}
          </p>

          <div className="ticket-view-section">
            <span className="info-label">BOOKING ID</span>
            <code style={{ color: '#93c5fd', fontWeight: 800 }}>
              {booking._id}
            </code>
          </div>

          <div className="ticket-view-section">
            <span className="info-label">TICKETS</span>
            {(booking.items || []).map((it, idx) => (
              <p key={idx} style={{ fontSize: '14px', color: '#e2e8f0' }}>
                {it.quantity} × {tierLabel(it.tier)} — $
                {Number(it.price || 0).toLocaleString()} each
              </p>
            ))}
          </div>

          <div className="ticket-view-section">
            <span className="info-label">TOTAL</span>
            <strong style={{ color: '#fbbf24', fontSize: '20px' }}>
              ${Number(booking.totalAmount || 0).toLocaleString()}
            </strong>
          </div>

          <div className="ticket-view-section">
            <span className="info-label">DELIVERY EMAIL</span>
            <strong>{booking.contactEmail || '—'}</strong>
          </div>

          {booking.status === 'confirmed' ? (
            <button
              type="button"
              className="btn"
              onClick={downloadPdf}
              disabled={downloading}
              style={{ marginTop: '16px' }}
            >
              {downloading ? 'Generating PDF...' : 'Download PDF Ticket'}
            </button>
          ) : (
            <p className="pending-warning" style={{ marginTop: '14px' }}>
              This booking is {booking.status}. Your downloadable ticket is
              available after the booking is confirmed.
            </p>
          )}
        </div>

        <div className="ticket-qr-col">
          {booking.status === 'confirmed' && qrDataUrl ? (
            <>
              <img
                src={qrDataUrl}
                alt="Ticket QR code"
                className="ticket-qr-img"
              />
              <small style={{ color: '#94a3b8', textAlign: 'center' }}>
                Scan to verify this ticket
              </small>
            </>
          ) : (
            <div className="ticket-qr-placeholder">
              QR code available after confirmation
            </div>
          )}
        </div>
      </div>
    </div>
  );
}