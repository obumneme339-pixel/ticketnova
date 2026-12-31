import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import Seo from '../components/Seo';

export default function VerifyTicket() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get(`/bookings/verify/${id}`)
      .then((res) => setData(res.data))
      .catch(() => setData({ valid: false, status: 'error' }))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="container" style={{ padding: '60px 20px', maxWidth: 620 }}>
      <Seo
        title="Verify Ticket | TicketNova"
        description="Verify a TicketNova ticket."
      />

      {loading ? (
        <p className="muted-text">Verifying ticket...</p>
      ) : !data || !data.valid ? (
        <div className="trust-card" style={{ borderColor: '#ef4444' }}>
          <h2 style={{ color: '#f87171' }}>Ticket Not Valid</h2>
          <p>
            This ticket could not be verified. Status:{' '}
            <strong>{String(data?.status || 'unknown').toUpperCase()}</strong>
          </p>
        </div>
      ) : (
        <div className="trust-card" style={{ borderColor: '#22c55e' }}>
          <h2 style={{ color: '#4ade80' }}>✅ Valid Ticket</h2>
          <p>
            <strong>{data.event?.title}</strong>
          </p>
          {data.event?.artist && <p>{data.event.artist}</p>}
          {data.event?.date && (
            <p>
              📅{' '}
              {new Date(data.event.date).toLocaleString('en-US', {
                weekday: 'long',
                month: 'long',
                day: 'numeric',
                year: 'numeric',
                hour: 'numeric',
                minute: '2-digit',
              })}
            </p>
          )}
          <p>
            📍 {data.event?.venue?.name}, {data.event?.venue?.city}
          </p>
          <p style={{ fontSize: '12px', color: '#94a3b8', marginTop: '10px' }}>
            Booking ID: {data.bookingId}
          </p>
        </div>
      )}
    </div>
  );
}